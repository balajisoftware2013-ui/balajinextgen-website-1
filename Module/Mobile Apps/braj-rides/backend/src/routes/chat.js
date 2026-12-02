const { z } = require('zod');
const db = require('../db');

// Quick replies. The app turns each code into text in the reader's own language.
const CODES = {
  rider: ['here', 'wait', 'where', 'coming', 'call', 'thanks'],
  driver: ['onway', 'atgate', 'twomin', 'cantfind', 'call', 'traffic'],
};
const MAX_PER_RIDE = 25; // per sender, stops spam

module.exports = (role) => {
  const router = require('express').Router();
  const mine = role === 'rider' ? 'rider_id' : 'driver_id';
  const theirs = role === 'rider' ? 'driver_id' : 'rider_id';
  const otherRole = role === 'rider' ? 'driver' : 'rider';

  router.get('/rides/:id/chat', async (req, res) => {
    const r = (await db.query(`SELECT id FROM rides WHERE id=$1 AND ${mine}=$2`, [req.params.id, req.auth.uid])).rows[0];
    if (!r) return res.status(404).json({ error: 'not found' });
    const { rows } = await db.query('SELECT id, sender, code, created_at FROM ride_messages WHERE ride_id=$1 ORDER BY id DESC LIMIT 30', [r.id]);
    res.json(rows.reverse());
  });

  router.post('/rides/:id/chat', async (req, res) => {
    const p = z.object({ code: z.enum(CODES[role]) }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'invalid' });
    const r = (await db.query(
      `SELECT id, ${theirs} AS other_id FROM rides WHERE id=$1 AND ${mine}=$2 AND status IN ('accepted','arrived','started')`,
      [req.params.id, req.auth.uid])).rows[0];
    if (!r) return res.status(409).json({ error: 'invalid state' });
    const n = (await db.query('SELECT count(*)::int AS n FROM ride_messages WHERE ride_id=$1 AND sender=$2', [r.id, role])).rows[0].n;
    if (n >= MAX_PER_RIDE) return res.status(429).json({ error: 'Something went wrong' });
    const m = (await db.query('INSERT INTO ride_messages (ride_id, sender, code) VALUES ($1,$2,$3) RETURNING id, sender, code, created_at', [r.id, role, p.data.code])).rows[0];
    if (r.other_id) req.app.get('io').to(`${otherRole}:${r.other_id}`).emit('chat:msg', { rideId: r.id, ...m });
    res.json(m);
  });

  return router;
};
