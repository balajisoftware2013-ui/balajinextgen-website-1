const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const { requireRole } = require('../auth');
const notify = require('../notify');

router.use(requireRole('admin'));

router.get('/stats', async (_req, res) => {
  const { rows } = await db.query(`
    SELECT
      (SELECT count(*) FROM drivers WHERE online)::int AS drivers_online,
      (SELECT count(*) FROM drivers WHERE kyc_status='pending')::int AS kyc_pending,
      (SELECT count(*) FROM rides WHERE status IN ('searching','accepted','arrived','started'))::int AS rides_live,
      (SELECT count(*) FROM rides WHERE created_at >= date_trunc('day', now()))::int AS rides_today,
      (SELECT count(*) FROM rides WHERE status='completed' AND completed_at >= date_trunc('day', now()))::int AS completed_today,
      (SELECT COALESCE(sum(commission_paise),0) FROM rides WHERE status='completed' AND completed_at >= date_trunc('day', now()))::bigint AS commission_today,
      (SELECT count(*) FROM rides WHERE status='no_driver' AND created_at >= date_trunc('day', now()))::int AS missed_today,
      (SELECT count(*) FROM complaints WHERE status='open')::int AS complaints_open,
      (SELECT count(*) FROM sos_events WHERE NOT handled)::int AS sos_open`);
  res.json(rows[0]);
});

router.get('/rides', async (req, res) => {
  const status = req.query.status;
  const { rows } = await db.query(
    `SELECT r.id, r.status, r.vehicle_type, r.fare_paise, r.fare_kind, r.pay_method, r.pickup_name, r.drop_name, r.created_at,
            ru.phone AS rider_phone, du.name AS driver_name, d.vehicle_no
       FROM rides r JOIN users ru ON ru.id=r.rider_id LEFT JOIN users du ON du.id=r.driver_id LEFT JOIN drivers d ON d.user_id=r.driver_id
      WHERE ($1::text IS NULL OR r.status=$1) ORDER BY r.id DESC LIMIT 200`, [status || null]);
  res.json(rows);
});

router.get('/drivers', async (req, res) => {
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.phone, u.blocked, d.vehicle_type, d.vehicle_no, d.kyc_status, d.kyc_note, d.aadhaar_last4, d.dl_no, d.rc_no,
            d.photo_url, d.online, d.rating_avg, d.rating_count, d.wallet_paise, d.commission_due_paise
       FROM drivers d JOIN users u ON u.id=d.user_id
      WHERE ($1::text IS NULL OR d.kyc_status=$1) ORDER BY (d.kyc_status='pending') DESC, u.id DESC LIMIT 300`, [req.query.kyc || null]);
  res.json(rows);
});

router.post('/drivers/:id/kyc', async (req, res) => {
  const p = z.object({ status: z.enum(['approved', 'rejected']), note: z.string().max(200).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('UPDATE drivers SET kyc_status=$2, kyc_note=$3 WHERE user_id=$1', [req.params.id, p.data.status, p.data.note || null]);
  const u = (await db.query('SELECT phone FROM users WHERE id=$1', [req.params.id])).rows[0];
  notify.whatsapp(u.phone, p.data.status === 'approved'
    ? 'Your Braj Rides documents are approved. You can go online now.'
    : `Your documents need changes: ${p.data.note || 'please re-upload clear photos'}`);
  res.json({ ok: true });
});

router.post('/users/:id/block', async (req, res) => {
  const p = z.object({ blocked: z.boolean() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('UPDATE users SET blocked=$2 WHERE id=$1', [req.params.id, p.data.blocked]);
  if (p.data.blocked) await db.query('UPDATE drivers SET online=FALSE WHERE user_id=$1', [req.params.id]);
  res.json({ ok: true });
});

// Fares ---------------------------------------------------------------
router.get('/fares', async (_req, res) => {
  const [rules, fixed, surge, pk] = await Promise.all([
    db.query('SELECT * FROM fare_rules ORDER BY vehicle_type'),
    db.query(`SELECT id, from_name, to_name, vehicle_type, fare_paise, active,
                ST_Y(from_point::geometry) AS from_lat, ST_X(from_point::geometry) AS from_lng,
                ST_Y(to_point::geometry) AS to_lat, ST_X(to_point::geometry) AS to_lng FROM fixed_fares ORDER BY id`),
    db.query('SELECT * FROM surge_rules ORDER BY starts_at DESC'),
    db.query('SELECT * FROM packages ORDER BY id'),
  ]);
  res.json({ rules: rules.rows, fixed: fixed.rows, surge: surge.rows, packages: pk.rows });
});

router.put('/fare-rules/:vehicle', async (req, res) => {
  const p = z.object({ base_paise: z.number().int().min(0), per_km_paise: z.number().int().min(0),
    per_min_paise: z.number().int().min(0), min_fare_paise: z.number().int().min(0) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const d = p.data;
  await db.query('UPDATE fare_rules SET base_paise=$2, per_km_paise=$3, per_min_paise=$4, min_fare_paise=$5 WHERE vehicle_type=$1',
    [req.params.vehicle, d.base_paise, d.per_km_paise, d.per_min_paise, d.min_fare_paise]);
  res.json({ ok: true });
});

router.post('/fixed-fares', async (req, res) => {
  const p = z.object({ from_name: z.string(), to_name: z.string(), vehicle_type: z.enum(['bike', 'erickshaw', 'auto', 'cab']),
    fare_paise: z.number().int().positive(), from_lat: z.number(), from_lng: z.number(), to_lat: z.number(), to_lng: z.number() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const d = p.data;
  await db.query(`INSERT INTO fixed_fares (from_name,to_name,vehicle_type,fare_paise,from_point,to_point)
     VALUES ($1,$2,$3,$4, ST_MakePoint($5,$6)::geography, ST_MakePoint($7,$8)::geography)`,
    [d.from_name, d.to_name, d.vehicle_type, d.fare_paise, d.from_lng, d.from_lat, d.to_lng, d.to_lat]);
  res.json({ ok: true });
});
router.patch('/fixed-fares/:id', async (req, res) => {
  const p = z.object({ fare_paise: z.number().int().positive().optional(), active: z.boolean().optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('UPDATE fixed_fares SET fare_paise=COALESCE($2,fare_paise), active=COALESCE($3,active) WHERE id=$1', [req.params.id, p.data.fare_paise ?? null, p.data.active ?? null]);
  res.json({ ok: true });
});

router.post('/surge', async (req, res) => {
  const p = z.object({ name: z.string().max(60), starts_at: z.string().datetime(), ends_at: z.string().datetime(),
    multiplier: z.number().min(1).max(3) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('INSERT INTO surge_rules (name, starts_at, ends_at, multiplier) VALUES ($1,$2,$3,$4)',
    [p.data.name, p.data.starts_at, p.data.ends_at, p.data.multiplier]);
  res.json({ ok: true });
});
router.delete('/surge/:id', async (req, res) => { await db.query('DELETE FROM surge_rules WHERE id=$1', [req.params.id]); res.json({ ok: true }); });

router.post('/packages', async (req, res) => {
  const p = z.object({ name: z.string(), name_hi: z.string().optional(), vehicle_type: z.enum(['bike', 'erickshaw', 'auto', 'cab']),
    hours: z.number().int().positive(), fare_paise: z.number().int().positive() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  const d = p.data;
  await db.query('INSERT INTO packages (name,name_hi,vehicle_type,hours,fare_paise) VALUES ($1,$2,$3,$4,$5)', [d.name, d.name_hi || null, d.vehicle_type, d.hours, d.fare_paise]);
  res.json({ ok: true });
});

// Payouts -------------------------------------------------------------
router.get('/payouts', async (_req, res) => {
  const { rows } = await db.query(
    `SELECT p.*, u.name, u.phone FROM payouts p JOIN users u ON u.id=p.driver_id ORDER BY (p.status='pending') DESC, p.id DESC LIMIT 200`);
  res.json(rows);
});
router.post('/payouts/:id/paid', async (req, res) => {
  await db.query(`UPDATE payouts SET status='paid', paid_at=now() WHERE id=$1`, [req.params.id]);
  res.json({ ok: true });
});

// Complaints and SOS --------------------------------------------------
router.get('/complaints', async (_req, res) => {
  const { rows } = await db.query(
    `SELECT c.*, u.phone FROM complaints c JOIN users u ON u.id=c.user_id ORDER BY (c.status='open') DESC, c.id DESC LIMIT 200`);
  res.json(rows);
});
router.post('/complaints/:id/resolve', async (req, res) => { await db.query(`UPDATE complaints SET status='resolved' WHERE id=$1`, [req.params.id]); res.json({ ok: true }); });

router.get('/sos', async (_req, res) => {
  const { rows } = await db.query(
    `SELECT s.id, s.ride_id, s.handled, s.created_at, u.phone AS rider_phone, du.phone AS driver_phone, du.name AS driver_name,
            ST_Y(s.location::geometry) AS lat, ST_X(s.location::geometry) AS lng
       FROM sos_events s JOIN users u ON u.id=s.user_id JOIN rides r ON r.id=s.ride_id LEFT JOIN users du ON du.id=r.driver_id
      ORDER BY s.handled, s.id DESC LIMIT 100`);
  res.json(rows);
});
router.post('/sos/:id/handled', async (req, res) => { await db.query('UPDATE sos_events SET handled=TRUE WHERE id=$1', [req.params.id]); res.json({ ok: true }); });

router.post('/services', async (req, res) => {
  const p = z.object({ name: z.string(), name_hi: z.string().optional(), description: z.string().optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'invalid' });
  await db.query('INSERT INTO services (name,name_hi,description) VALUES ($1,$2,$3)', [p.data.name, p.data.name_hi || null, p.data.description || null]);
  res.json({ ok: true });
});

module.exports = router;
