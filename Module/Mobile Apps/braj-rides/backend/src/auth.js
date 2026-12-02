const jwt = require('jsonwebtoken');
const cfg = require('./config');
const db = require('./db');

const sign = (payload, exp = '30d') => jwt.sign(payload, cfg.jwtSecret, { expiresIn: exp });

function verify(token) {
  try { return jwt.verify(token, cfg.jwtSecret); } catch { return null; }
}

function bearer(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : null;
}

// role: 'rider' | 'driver' | 'admin'
const requireRole = (role) => async (req, res, next) => {
  const p = verify(bearer(req));
  if (!p || p.role !== role) return res.status(401).json({ error: 'unauthorized' });
  if (role !== 'admin') {
    const { rows } = await db.query('SELECT id, blocked FROM users WHERE id=$1', [p.uid]);
    if (!rows[0] || rows[0].blocked) return res.status(403).json({ error: 'blocked' });
  }
  req.auth = p;
  next();
};

module.exports = { sign, verify, requireRole };
