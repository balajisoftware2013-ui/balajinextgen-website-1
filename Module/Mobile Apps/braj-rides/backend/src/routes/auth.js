const router = require('express').Router();
const { z } = require('zod');
const crypto = require('crypto');
const db = require('../db');
const cfg = require('../config');
const { sign } = require('../auth');
const notify = require('../notify');

const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

router.post('/otp/request', async (req, res) => {
  const p = z.object({ phone: phoneSchema }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
  const code = String(crypto.randomInt(100000, 999999));
  await db.query(
    `INSERT INTO otps (phone, code, expires_at, attempts) VALUES ($1,$2, now() + interval '5 minutes', 0)
     ON CONFLICT (phone) DO UPDATE SET code=$2, expires_at=now() + interval '5 minutes', attempts=0`,
    [p.data.phone, code]);
  await notify.sendOtp(p.data.phone, code);
  res.json({ ok: true, ...(cfg.otpMode === 'dev' ? { dev_otp: code } : {}) });
});

router.post('/otp/verify', async (req, res) => {
  const p = z.object({
    phone: phoneSchema, code: z.string().length(6),
    role: z.enum(['rider', 'driver']).default('rider'),
    lang: z.enum(['en', 'hi', 'gu', 'bn', 'mr', 'pa']).optional(),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });
  const { phone, code, role, lang } = p.data;

  const o = (await db.query('SELECT * FROM otps WHERE phone=$1', [phone])).rows[0];
  if (!o || o.expires_at < new Date() || o.attempts >= 5) return res.status(400).json({ error: 'Code expired. Request a new one.' });
  if (o.code !== code) {
    await db.query('UPDATE otps SET attempts = attempts + 1 WHERE phone=$1', [phone]);
    return res.status(400).json({ error: 'Wrong code' });
  }
  await db.query('DELETE FROM otps WHERE phone=$1', [phone]);

  let u = (await db.query('SELECT * FROM users WHERE phone=$1', [phone])).rows[0];
  if (!u) u = (await db.query("INSERT INTO users (phone, role, lang) VALUES ($1,$2,COALESCE($3,'en')) RETURNING *", [phone, role, lang || null])).rows[0];
  if (u.blocked) return res.status(403).json({ error: 'Account blocked. Contact support.' });
  if (u.role !== role) return res.status(403).json({ error: `This number is registered as a ${u.role}.` });

  if (lang && lang !== u.lang) { await db.query('UPDATE users SET lang=$2 WHERE id=$1', [u.id, lang]); u.lang = lang; }
  res.json({ token: sign({ uid: u.id, role: u.role }), user: { id: u.id, phone: u.phone, name: u.name, lang: u.lang, role: u.role } });
});

router.post('/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === cfg.adminUser && password === cfg.adminPass) return res.json({ token: sign({ uid: 0, role: 'admin' }, '12h') });
  res.status(401).json({ error: 'Wrong username or password' });
});

module.exports = router;
