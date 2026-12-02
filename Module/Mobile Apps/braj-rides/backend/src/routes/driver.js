const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const cfg = require('../config');
const { requireRole } = require('../auth');
const dispatch = require('../dispatch');
const notify = require('../notify');

router.use(requireRole('driver'));
router.use(require('./chat')('driver'));

router.get('/me', async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.phone, u.lang, d.vehicle_type, d.vehicle_no, d.kyc_status, d.kyc_note, d.online,
            d.rating_avg, d.rating_count, d.wallet_paise, d.commission_due_paise
       FROM users u LEFT JOIN drivers d ON d.user_id=u.id WHERE u.id=$1`, [req.auth.uid]);
  res.json(rows[0]);
});

router.patch('/me', async (req, res) => {
  const p = z.object({ lang: z.enum(['en', 'hi', 'gu', 'bn', 'mr', 'pa']).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('UPDATE users SET lang=COALESCE($2,lang) WHERE id=$1', [req.auth.uid, p.data.lang]);
  res.json({ ok: true });
});

// Account deletion (required by Google Play). Blocked while money is owed either way, so nobody loses earnings by accident.
router.delete('/me', async (req, res) => {
  const active = await db.query(`SELECT 1 FROM rides WHERE driver_id=$1 AND status IN ('accepted','arrived','started') LIMIT 1`, [req.auth.uid]);
  if (active.rows[0]) return res.status(409).json({ error: 'Finish your current ride first' });
  const d = (await db.query('SELECT commission_due_paise, wallet_paise FROM drivers WHERE user_id=$1', [req.auth.uid])).rows[0];
  if (d && +d.commission_due_paise > 0) return res.status(409).json({ error: 'Clear your pending commission first' });
  if (d && +d.wallet_paise > 0) return res.status(409).json({ error: 'Your pending payout must be settled first' });
  await db.query(`UPDATE drivers SET online=FALSE, busy=FALSE, aadhaar_last4=NULL, dl_no=NULL, rc_no=NULL, photo_url=NULL, location=NULL WHERE user_id=$1`, [req.auth.uid]);
  await db.query(`UPDATE users SET name=NULL, phone='deleted-' || id, blocked=TRUE WHERE id=$1`, [req.auth.uid]);
  res.json({ ok: true });
});

// Registration + KYC. Photo URLs come from your file storage (S3 / Cloudinary / Firebase Storage).
router.post('/register', async (req, res) => {
  const p = z.object({
    name: z.string().min(2).max(60),
    vehicleType: z.enum(['bike', 'erickshaw', 'auto', 'cab']),
    vehicleNo: z.string().min(4).max(15),
    seats: z.number().int().min(1).max(8).default(1),
    aadhaarLast4: z.string().regex(/^\d{4}$/),
    dlNo: z.string().min(6).max(25),
    rcNo: z.string().min(4).max(25),
    photoUrl: z.string().url().optional(),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Please check all fields' });
  const d = p.data;
  await db.query('UPDATE users SET name=$2 WHERE id=$1', [req.auth.uid, d.name]);
  await db.query(
    `INSERT INTO drivers (user_id, vehicle_type, vehicle_no, seats, aadhaar_last4, dl_no, rc_no, photo_url, kyc_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending')
     ON CONFLICT (user_id) DO UPDATE SET vehicle_type=$2, vehicle_no=$3, seats=$4, aadhaar_last4=$5, dl_no=$6, rc_no=$7,
       photo_url=COALESCE($8, drivers.photo_url), kyc_status='pending', kyc_note=NULL`,
    [req.auth.uid, d.vehicleType, d.vehicleNo.toUpperCase(), d.seats, d.aadhaarLast4, d.dlNo, d.rcNo, d.photoUrl || null]);
  res.json({ ok: true, kyc_status: 'pending' });
});

router.post('/online', async (req, res) => {
  const p = z.object({ online: z.boolean(), lat: z.number().optional(), lng: z.number().optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const me = (await db.query('SELECT kyc_status, commission_due_paise FROM drivers WHERE user_id=$1', [req.auth.uid])).rows[0];
  if (!me) return res.status(400).json({ error: 'Complete registration first' });
  if (p.data.online && me.kyc_status !== 'approved') return res.status(403).json({ error: 'Your documents are not approved yet' });
  // Cash-commission guard: stop taking rides if dues pile up beyond Rs 500
  if (p.data.online && me.commission_due_paise > 50000) return res.status(403).json({ error: 'Pay your pending commission to go online' });
  await db.query(
    `UPDATE drivers SET online=$2, location = COALESCE(ST_MakePoint($3,$4)::geography, location),
        location_at = CASE WHEN $3::float8 IS NULL THEN location_at ELSE now() END WHERE user_id=$1`,
    [req.auth.uid, p.data.online, p.data.lng ?? null, p.data.lat ?? null]);
  res.json({ ok: true });
});

router.post('/location', async (req, res) => {
  const p = z.object({ lat: z.number(), lng: z.number() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const { rows } = await db.query(
    `UPDATE drivers SET location=ST_MakePoint($2,$3)::geography, location_at=now() WHERE user_id=$1 RETURNING busy`,
    [req.auth.uid, p.data.lng, p.data.lat]);
  // Stream position to the rider if on a ride
  const ride = (await db.query(`SELECT id, rider_id FROM rides WHERE driver_id=$1 AND status IN ('accepted','arrived','started')`, [req.auth.uid])).rows[0];
  if (ride) req.app.get('io').to(`rider:${ride.rider_id}`).emit('driver:location', { rideId: ride.id, lat: p.data.lat, lng: p.data.lng });
  res.json({ ok: true });
});

router.post('/offers/:id/accept', async (req, res) => {
  const ride = await dispatch.accept(+req.params.id, req.auth.uid);
  if (!ride) return res.status(409).json({ error: 'Ride is no longer available' });
  const full = await dispatch.loadRide(ride.id);
  const rider = (await db.query('SELECT phone FROM users WHERE id=$1', [ride.rider_id])).rows[0];
  const me = (await db.query(`SELECT u.name, d.vehicle_no FROM users u JOIN drivers d ON d.user_id=u.id WHERE u.id=$1`, [req.auth.uid])).rows[0];
  req.app.get('io').to(`rider:${ride.rider_id}`).emit('ride:update', { id: ride.id, status: 'accepted' });
  notify.whatsapp(rider.phone, `Driver ${me.name} (${me.vehicle_no}) is coming. Your trip code is ${ride.otp}.`);
  res.json({ id: ride.id, otp_required: true, fare_paise: ride.fare_paise, pay_method: ride.pay_method,
    pickup: { lat: full.pickup_lat, lng: full.pickup_lng, name: full.pickup_name },
    drop: { lat: full.drop_lat, lng: full.drop_lng, name: full.drop_name } });
});

router.post('/offers/:id/decline', async (req, res) => {
  await dispatch.decline(+req.params.id, req.auth.uid);
  res.json({ ok: true });
});

async function transition(req, res, from, to, extra = '') {
  const { rows } = await db.query(
    `UPDATE rides SET status='${to}' ${extra} WHERE id=$1 AND driver_id=$2 AND status = ANY($3) RETURNING rider_id`,
    [req.params.id, req.auth.uid, from]);
  if (!rows[0]) return null;
  req.app.get('io').to(`rider:${rows[0].rider_id}`).emit('ride:update', { id: +req.params.id, status: to });
  return rows[0];
}

router.post('/rides/:id/arrived', async (req, res) => {
  const r = await transition(req, res, ['accepted'], 'arrived');
  if (!r) return res.status(409).json({ error: 'invalid state' });
  res.json({ ok: true });
});

// Rider tells the driver a 4-digit code; this is the safety check before the trip starts.
router.post('/rides/:id/start', async (req, res) => {
  const p = z.object({ otp: z.string().length(4) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Enter the 4-digit code' });
  const ride = (await db.query('SELECT otp FROM rides WHERE id=$1 AND driver_id=$2', [req.params.id, req.auth.uid])).rows[0];
  if (!ride || ride.otp !== p.data.otp) return res.status(400).json({ error: 'Wrong code' });
  const r = await transition(req, res, ['accepted', 'arrived'], 'started', ', started_at=now()');
  if (!r) return res.status(409).json({ error: 'invalid state' });
  res.json({ ok: true });
});

router.post('/rides/:id/complete', async (req, res) => {
  const r = await transition(req, res, ['started'], 'completed', ', completed_at=now()');
  if (!r) return res.status(409).json({ error: 'invalid state' });
  const ride = (await db.query('SELECT fare_paise, pay_method FROM rides WHERE id=$1', [req.params.id])).rows[0];
  const commission = Math.round((ride.fare_paise * cfg.commissionPct) / 100);
  await db.query('UPDATE rides SET commission_paise=$2, paid=TRUE WHERE id=$1', [req.params.id, commission]);
  if (ride.pay_method === 'cash') {
    // Driver collected the full fare in cash and owes the platform its commission.
    await db.query('UPDATE drivers SET busy=FALSE, commission_due_paise = commission_due_paise + $2 WHERE user_id=$1', [req.auth.uid, commission]);
  } else {
    // Platform collected by UPI and owes the driver fare minus commission.
    await db.query('UPDATE drivers SET busy=FALSE, wallet_paise = wallet_paise + $2 WHERE user_id=$1', [req.auth.uid, ride.fare_paise - commission]);
  }
  res.json({ ok: true, fare_paise: ride.fare_paise, commission_paise: commission, collect_cash: ride.pay_method === 'cash' });
});

router.post('/rides/:id/cancel', async (req, res) => {
  const { rows } = await db.query(
    `UPDATE rides SET status='searching', driver_id=NULL, accepted_at=NULL
      WHERE id=$1 AND driver_id=$2 AND status IN ('accepted','arrived') RETURNING id, rider_id`, [req.params.id, req.auth.uid]);
  if (!rows[0]) return res.status(409).json({ error: 'invalid state' });
  await db.query('UPDATE drivers SET busy=FALSE, accept_rate = GREATEST(0.1, accept_rate*0.8) WHERE user_id=$1', [req.auth.uid]);
  req.app.get('io').to(`rider:${rows[0].rider_id}`).emit('ride:update', { id: rows[0].id, status: 'searching' });
  dispatch.offerNext(rows[0].id).catch(console.error); // auto-reassign to the next driver
  res.json({ ok: true });
});

router.get('/rides/active', async (req, res) => {
  const { rows } = await db.query(
    `SELECT r.id, r.status, r.fare_paise, r.pay_method, r.pickup_name, r.drop_name,
            ST_Y(r.pickup::geometry) AS pickup_lat, ST_X(r.pickup::geometry) AS pickup_lng,
            ST_Y(r.drop_point::geometry) AS drop_lat, ST_X(r.drop_point::geometry) AS drop_lng,
            u.name AS rider_name, u.phone AS rider_phone
       FROM rides r JOIN users u ON u.id=r.rider_id
      WHERE r.driver_id=$1 AND r.status IN ('accepted','arrived','started') LIMIT 1`, [req.auth.uid]);
  res.json(rows[0] || null);
});

router.get('/earnings', async (req, res) => {
  const t = await db.query(
    `SELECT
       COALESCE(sum(fare_paise - commission_paise) FILTER (WHERE completed_at >= date_trunc('day', now())),0)::bigint AS today_paise,
       COALESCE(sum(fare_paise - commission_paise) FILTER (WHERE completed_at >= date_trunc('week', now())),0)::bigint AS week_paise,
       count(*) FILTER (WHERE completed_at >= date_trunc('day', now()))::int AS rides_today
       FROM rides WHERE driver_id=$1 AND status='completed'`, [req.auth.uid]);
  const d = (await db.query('SELECT wallet_paise, commission_due_paise FROM drivers WHERE user_id=$1', [req.auth.uid])).rows[0];
  const payouts = (await db.query('SELECT amount_paise, status, period_end FROM payouts WHERE driver_id=$1 ORDER BY id DESC LIMIT 10', [req.auth.uid])).rows;
  res.json({ ...t.rows[0], ...d, payouts });
});

module.exports = router;
