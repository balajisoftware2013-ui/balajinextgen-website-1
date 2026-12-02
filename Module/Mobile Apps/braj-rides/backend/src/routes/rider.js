const router = require('express').Router();
const { z } = require('zod');
const crypto = require('crypto');
const db = require('../db');
const cfg = require('../config');
const { requireRole } = require('../auth');
const { quote } = require('../fare');
const dispatch = require('../dispatch');
const notify = require('../notify');

router.use(requireRole('rider'));
router.use(require('./chat')('rider'));

const pt = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), name: z.string().max(120).optional() });
const quoteSchema = z.object({ pickup: pt, drop: pt, packageId: z.number().int().optional() });

router.get('/me', async (req, res) => {
  const { rows } = await db.query('SELECT id, phone, name, lang FROM users WHERE id=$1', [req.auth.uid]);
  res.json(rows[0]);
});
router.patch('/me', async (req, res) => {
  const p = z.object({ name: z.string().max(60).optional(), lang: z.enum(['en', 'hi', 'gu', 'bn', 'mr', 'pa']).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('UPDATE users SET name=COALESCE($2,name), lang=COALESCE($3,lang) WHERE id=$1', [req.auth.uid, p.data.name, p.data.lang]);
  res.json({ ok: true });
});

// Account deletion (required by Google Play). Personal details are wiped; ride records stay, anonymised, for accounts and disputes.
router.delete('/me', async (req, res) => {
  const active = await db.query(`SELECT 1 FROM rides WHERE rider_id=$1 AND status IN ('searching','accepted','arrived','started') LIMIT 1`, [req.auth.uid]);
  if (active.rows[0]) return res.status(409).json({ error: 'Finish your current ride first' });
  await db.query(`UPDATE users SET name=NULL, phone='deleted-' || id, blocked=TRUE WHERE id=$1`, [req.auth.uid]);
  res.json({ ok: true });
});

router.get('/catalog', async (_req, res) => {
  const [pk, sv, ff] = await Promise.all([
    db.query('SELECT id, name, name_hi, vehicle_type, hours, fare_paise FROM packages WHERE active ORDER BY fare_paise'),
    db.query('SELECT id, name, name_hi, description FROM services WHERE active'),
    db.query(`SELECT from_name, to_name, vehicle_type, fare_paise,
                     ST_Y(from_point::geometry) AS from_lat, ST_X(from_point::geometry) AS from_lng,
                     ST_Y(to_point::geometry) AS to_lat, ST_X(to_point::geometry) AS to_lng
                FROM fixed_fares WHERE active`),
  ]);
  res.json({ packages: pk.rows, services: sv.rows, fixed_fares: ff.rows });
});

// Fare for every vehicle type at once, so the app can show all options.
router.post('/quote', async (req, res) => {
  const p = quoteSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const out = {};
  for (const v of ['bike', 'erickshaw', 'auto', 'cab']) {
    try {
      const q = await quote({ pickup: p.data.pickup, drop: p.data.drop, vehicleType: v, packageId: p.data.packageId });
      const near = await db.query(
        `SELECT count(*)::int AS n, COALESCE(round(min(ST_Distance(location, ST_MakePoint($1,$2)::geography))),0)::int AS closest
           FROM drivers WHERE online AND NOT busy AND kyc_status='approved' AND vehicle_type=$3
            AND location_at > now() - interval '2 minutes' AND ST_DWithin(location, ST_MakePoint($1,$2)::geography, $4)`,
        [p.data.pickup.lng, p.data.pickup.lat, v, cfg.searchRadiusM]);
      out[v] = { ...q, drivers_nearby: near.rows[0].n, closest_m: near.rows[0].closest };
    } catch (e) { /* vehicle not priced */ }
  }
  res.json(out);
});

router.post('/rides', async (req, res) => {
  const p = quoteSchema.extend({
    vehicleType: z.enum(['bike', 'erickshaw', 'auto', 'cab']),
    payMethod: z.enum(['cash', 'upi']).default('cash'),
    scheduledFor: z.string().datetime().optional(),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const d = p.data;

  const active = await db.query(`SELECT id FROM rides WHERE rider_id=$1 AND status IN ('searching','accepted','arrived','started')`, [req.auth.uid]);
  if (active.rows[0]) return res.status(409).json({ error: 'You already have a ride in progress', rideId: active.rows[0].id });

  const q = await quote({ pickup: d.pickup, drop: d.drop, vehicleType: d.vehicleType, packageId: d.packageId });
  const otp = String(crypto.randomInt(1000, 9999));
  const scheduled = d.scheduledFor && new Date(d.scheduledFor) > new Date(Date.now() + 15 * 60000);
  const { rows } = await db.query(
    `INSERT INTO rides (rider_id, vehicle_type, package_id, status, pickup, pickup_name, drop_point, drop_name,
        distance_m, est_min, fare_paise, fare_kind, surge_mult, pay_method, otp, scheduled_for)
     VALUES ($1,$2,$3,$4, ST_MakePoint($5,$6)::geography,$7, ST_MakePoint($8,$9)::geography,$10, $11,$12,$13,$14,$15,$16,$17,$18)
     RETURNING id`,
    [req.auth.uid, d.vehicleType, d.packageId || null, scheduled ? 'scheduled' : 'searching',
     d.pickup.lng, d.pickup.lat, d.pickup.name || null, d.drop.lng, d.drop.lat, d.drop.name || null,
     q.distance_m, q.est_min, q.fare_paise, q.fare_kind, q.surge_mult, d.payMethod, otp,
     scheduled ? d.scheduledFor : null]);
  const id = rows[0].id;
  if (!scheduled) dispatch.offerNext(id).catch(console.error);
  res.json({ id, status: scheduled ? 'scheduled' : 'searching', fare_paise: q.fare_paise, otp });
});

router.get('/rides/active', async (req, res) => {
  const { rows } = await db.query(
    `SELECT id FROM rides WHERE rider_id=$1 AND status IN ('searching','accepted','arrived','started','scheduled') ORDER BY id DESC LIMIT 1`, [req.auth.uid]);
  res.json(rows[0] || null);
});

router.get('/rides/:id', async (req, res) => {
  const { rows } = await db.query(
    `SELECT r.id, r.status, r.vehicle_type, r.fare_paise, r.fare_kind, r.pay_method, r.otp, r.pickup_name, r.drop_name,
            ST_Y(r.pickup::geometry) AS pickup_lat, ST_X(r.pickup::geometry) AS pickup_lng,
            ST_Y(r.drop_point::geometry) AS drop_lat, ST_X(r.drop_point::geometry) AS drop_lng,
            u.name AS driver_name, u.phone AS driver_phone, d.vehicle_no, d.rating_avg, d.photo_url,
            ST_Y(d.location::geometry) AS driver_lat, ST_X(d.location::geometry) AS driver_lng
       FROM rides r LEFT JOIN drivers d ON d.user_id=r.driver_id LEFT JOIN users u ON u.id=r.driver_id
      WHERE r.id=$1 AND r.rider_id=$2`, [req.params.id, req.auth.uid]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
});

router.post('/rides/:id/cancel', async (req, res) => {
  const { rows } = await db.query(
    `UPDATE rides SET status='cancelled', cancel_by='rider'
      WHERE id=$1 AND rider_id=$2 AND status IN ('scheduled','searching','accepted','arrived') RETURNING driver_id`,
    [req.params.id, req.auth.uid]);
  if (!rows[0]) return res.status(409).json({ error: 'Ride cannot be cancelled now' });
  dispatch.cancelTimer(+req.params.id);
  if (rows[0].driver_id) {
    await db.query('UPDATE drivers SET busy=FALSE WHERE user_id=$1', [rows[0].driver_id]);
    req.app.get('io').to(`driver:${rows[0].driver_id}`).emit('ride:update', { id: +req.params.id, status: 'cancelled' });
  }
  res.json({ ok: true });
});

router.post('/rides/:id/rate', async (req, res) => {
  const p = z.object({ stars: z.number().int().min(1).max(5), comment: z.string().max(300).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const r = (await db.query(`SELECT driver_id FROM rides WHERE id=$1 AND rider_id=$2 AND status='completed'`, [req.params.id, req.auth.uid])).rows[0];
  if (!r) return res.status(404).json({ error: 'not found' });
  const ins = await db.query('INSERT INTO ratings (ride_id, stars, comment) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING ride_id',
    [req.params.id, p.data.stars, p.data.comment || null]);
  if (ins.rows[0]) {
    const u = (await db.query(
      `UPDATE drivers SET rating_count = rating_count + 1,
          rating_avg = round(((rating_avg * rating_count) + $2) / (rating_count + 1), 2)
        WHERE user_id=$1 RETURNING rating_avg, rating_count`, [r.driver_id, p.data.stars])).rows[0];
    // Auto-block: 10+ ratings and average below 3.5. Admin can unblock from the panel.
    if (u.rating_count >= 10 && +u.rating_avg < 3.5) {
      await db.query('UPDATE users SET blocked=TRUE WHERE id=$1', [r.driver_id]);
      await db.query('UPDATE drivers SET online=FALSE WHERE user_id=$1', [r.driver_id]);
    }
  }
  res.json({ ok: true });
});

router.post('/rides/:id/sos', async (req, res) => {
  const p = z.object({ lat: z.number().optional(), lng: z.number().optional() }).safeParse(req.body);
  const ride = (await db.query('SELECT id FROM rides WHERE id=$1 AND rider_id=$2', [req.params.id, req.auth.uid])).rows[0];
  if (!ride) return res.status(404).json({ error: 'not found' });
  const loc = p.success && p.data.lat != null ? `POINT(${p.data.lng} ${p.data.lat})` : null;
  await db.query('INSERT INTO sos_events (ride_id, user_id, location) VALUES ($1,$2,$3::geography)', [ride.id, req.auth.uid, loc]);
  req.app.get('io').to('admins').emit('admin:sos', { rideId: ride.id });
  res.json({ ok: true });
});

router.post('/rides/:id/complaint', async (req, res) => {
  const p = z.object({ kind: z.string().max(30).default('other'), body: z.string().min(3).max(500) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('INSERT INTO complaints (ride_id, user_id, kind, body) VALUES ($1,$2,$3,$4)', [req.params.id, req.auth.uid, p.data.kind, p.data.body]);
  res.json({ ok: true });
});

router.get('/history', async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, status, vehicle_type, fare_paise, pickup_name, drop_name, created_at FROM rides WHERE rider_id=$1 ORDER BY id DESC LIMIT 50`, [req.auth.uid]);
  res.json(rows);
});

module.exports = router;
