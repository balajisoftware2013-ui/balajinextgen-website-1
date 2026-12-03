require('express-async-errors');
const path = require('path');
const http = require('http');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const cfg = require('./config');
const { verify } = require('./auth');
const dispatch = require('./dispatch');
const jobs = require('./jobs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.set('io', io);
dispatch.init(io);

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/rider', require('./routes/rider'));
app.use('/api/driver', require('./routes/driver'));
app.use('/api/admin', require('./routes/admin'));

// Admin panel is served by the API so you only deploy one thing: https://yourdomain/admin
app.use('/admin', express.static(path.join(__dirname, '..', '..', 'admin')));

// Public pages Google Play asks for: privacy policy and a web way to request account deletion
const fs = require('fs');
const page = (name) => (_req, res) => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8')
    .split('{{COMPANY}}').join(cfg.companyName).split('{{SUPPORT_EMAIL}}').join(cfg.supportEmail).split('{{SUPPORT_PHONE}}').join(cfg.supportPhone);
  res.type('html').send(html);
};
app.get('/privacy', page('privacy.html'));
app.get('/delete-account', page('delete-account.html'));

// Realtime rooms: rider:<id>, driver:<id>, admins
io.use((socket, next) => {
  const p = verify(socket.handshake.auth && socket.handshake.auth.token);
  if (!p) return next(new Error('unauthorized'));
  socket.data.auth = p;
  next();
});
io.on('connection', (socket) => {
  const { uid, role } = socket.data.auth;
  socket.join(role === 'admin' ? 'admins' : `${role}:${uid}`);
});

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Something went wrong' }); });

server.listen(cfg.port, () => { console.log(`Braj Rides API on :${cfg.port}`); jobs.start(); });
