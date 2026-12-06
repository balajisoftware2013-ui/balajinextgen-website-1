// Smart TallySync connector. Serves the page at http://127.0.0.1:7070/ and relays it to Tally.
// Finds Tally's port by itself. Only this page may talk to it (other websites are refused).
//
// PHONE ACCESS (optional, off until you turn it on from the page: "Use on phone"):
//   * The same page is also served on the local network at http://<PC address>:7071/
//   * Every request that reads Tally needs the 6-digit PIN (saved in mobile.json next to this file).
//   * Phone access is VIEW-ONLY: only Tally "Export" requests are relayed. Posting / importing is refused.
//   * Only devices on your own network (private addresses) are accepted, never the internet.
const http = require('http'), net = require('net'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +(process.env.CONNECTOR_PORT || 7070), MPORT = +(process.env.MOBILE_PORT || 7071);
const PORTS = process.env.TALLY_PORT ? [+process.env.TALLY_PORT] : [9000, 9001, 9002, 9010, 9999, 9100];
const HOSTS = ['127.0.0.1:' + PORT, 'localhost:' + PORT];
const ORIGINS = HOSTS.map(h => 'http://' + h).concat((process.env.ALLOW_ORIGIN || '').split(',').filter(Boolean));
let good = null;
const probe = (port, ms = 800) => new Promise(res => { const s = net.connect({ host: '127.0.0.1', port }); let d = false;
  const f = ok => { if (!d) { d = true; s.destroy(); res(ok); } }; s.setTimeout(ms, () => f(false)); s.on('connect', () => f(true)); s.on('error', () => f(false)); });
async function findTally() { const order = good ? [good].concat(PORTS.filter(p => p !== good)) : PORTS;
  for (const p of order) if (await probe(p)) { good = p; return p; } good = null; return null; }
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };

/* ---- phone access settings ---- */
const CFG = path.join(__dirname, 'mobile.json');
let mob = { on: false, pin: '' };
try { mob = Object.assign(mob, JSON.parse(fs.readFileSync(CFG, 'utf8'))); } catch (e) {}
const newPin = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
if (!/^\d{6}$/.test(String(mob.pin || ''))) mob.pin = newPin();
const saveMob = () => { try { fs.writeFileSync(CFG, JSON.stringify({ on: !!mob.on, pin: mob.pin })); } catch (e) {} };
const lanIPs = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
const isPrivate = a => { a = String(a || '').replace(/^::ffff:/, ''); return a === '::1' || /^127\./.test(a) || /^10\./.test(a) || /^192\.168\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a) || /^169\.254\./.test(a) || /^f[cd][0-9a-f]{2}:/i.test(a) || /^fe80:/i.test(a); };
const isLoop = a => { a = String(a || '').replace(/^::ffff:/, ''); return a === '::1' || /^127\./.test(a); };
const fails = {};   // ip -> {n, until}
const pinOk = (req) => { const ip = req.socket.remoteAddress, f = fails[ip] || (fails[ip] = { n: 0, until: 0 }); if (Date.now() < f.until) return 'locked';
  const given = Buffer.from(String(req.headers['x-pin'] || '')), want = Buffer.from(mob.pin);
  if (given.length === want.length && crypto.timingSafeEqual(given, want)) { f.n = 0; return 'ok'; }
  if (given.length) { f.n++; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; } } return 'bad'; };

/* ---- relay one request to Tally ---- */
function relay(req, res, mobile) {
  const chunks = []; req.on('data', c => { chunks.push(c); if (Buffer.concat(chunks).length > 8e6) req.destroy(); });
  req.on('end', async () => {
    const body = Buffer.concat(chunks), p = await findTally();
    if (mobile) { const x = body.toString('utf8');
      if (!/<TALLYREQUEST>\s*Export\s*<\/TALLYREQUEST>/i.test(x) || /<TALLYREQUEST>\s*Import/i.test(x)) return send(res, 403, 'text/plain', 'Phone access is view-only. Posting or changing entries in Tally is only allowed from the computer.'); }
    if (!p) return send(res, 502, 'text/plain', 'Tally is not listening on any usual port. In Tally: F1 Help > Settings > Connectivity > Client/Server configuration > act as Both (or Server), port 9000.');
    const t = http.request({ host: '127.0.0.1', port: p, method: 'POST', path: '/', headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Length': body.length } }, r => {
      const out = []; r.on('data', c => out.push(c)); r.on('end', () => send(res, 200, 'text/plain; charset=utf-8', Buffer.concat(out))); });
    t.setTimeout(120000, () => t.destroy(new Error('Tally did not answer')));
    t.on('error', e => send(res, 502, 'text/plain', 'Cannot reach Tally: ' + e.message)); t.end(body);
  });
}
const servePage = res => { const f = path.join(__dirname, 'tally-sync-pro.html');
  fs.readFile(f, (e, d) => e ? send(res, 404, 'text/plain', 'tally-sync-pro.html must be in the same folder as the connector.') : send(res, 200, 'text/html; charset=utf-8', d)); };

/* ---- the normal, PC-only server (unchanged behaviour) ---- */
http.createServer(async (req, res) => {
  if (!HOSTS.includes(String(req.headers.host || '').toLowerCase())) return send(res, 403, 'text/plain', 'Forbidden');
  const org = req.headers.origin;
  if (org && !ORIGINS.includes(org)) return send(res, 403, 'text/plain', 'This website is not allowed to use the Tally connector.');
  if (org) { res.setHeader('Access-Control-Allow-Origin', org); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Private-Network', 'true');
  const url = req.url.split('?')[0];
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (url === '/ping') return send(res, 200, 'text/plain', 'ok');
  if (url === '/status') { const p = await findTally(); return send(res, 200, 'application/json', JSON.stringify({ connector: true, tally: !!p, port: p })); }
  if (url === '/raw' && req.method === 'POST') return relay(req, res, false);
  /* phone access controls: only from this PC itself */
  if (url.startsWith('/mobile/')) {
    if (!isLoop(req.socket.remoteAddress)) return send(res, 403, 'text/plain', 'Forbidden');
    if (url === '/mobile/info') return send(res, 200, 'application/json', JSON.stringify({ on: !!mobServer, pin: mob.pin, port: MPORT, urls: lanIPs().map(i => 'http://' + i + ':' + MPORT) }));
    if (req.method !== 'POST') return send(res, 405, 'text/plain', 'POST only');
    if (url === '/mobile/on') { mob.on = true; saveMob(); return mobStart(err => send(res, err ? 500 : 200, 'application/json', JSON.stringify({ ok: !err, error: err ? err.message : '' }))); }
    if (url === '/mobile/off') { mob.on = false; saveMob(); mobStop(); return send(res, 200, 'application/json', '{"ok":true}'); }
    if (url === '/mobile/pin') { mob.pin = newPin(); saveMob(); return send(res, 200, 'application/json', JSON.stringify({ ok: true, pin: mob.pin })); }
  }
  if (req.method === 'GET' && (url === '/' || url === '/tally-sync-pro.html')) return servePage(res);
  send(res, 404, 'text/plain', 'not found');
}).listen(PORT, '127.0.0.1', () => console.log('Smart TallySync is running: http://127.0.0.1:' + PORT + '/  (keep this window open)'))
  .on('error', e => console.log(e.code === 'EADDRINUSE' ? 'Already running on port ' + PORT + '. Nothing to do.' : e.message));

/* ---- the phone server (network, PIN, view-only) ---- */
let mobServer = null;
function mobHandler(req, res) {
  const host = String(req.headers.host || '').toLowerCase();
  if (!isPrivate(req.socket.remoteAddress)) return send(res, 403, 'text/plain', 'Only devices on your own network are allowed.');
  if (!/^(\d{1,3}(\.\d{1,3}){3}|localhost|[a-z0-9-]+\.local)(:\d+)?$/.test(host)) return send(res, 403, 'text/plain', 'Open this page with the computer\'s network address, like http://192.168.1.10:' + MPORT);
  const org = req.headers.origin; if (org && org !== 'http://' + host) return send(res, 403, 'text/plain', 'Forbidden');
  const url = req.url.split('?')[0];
  if (url === '/ping') return send(res, 200, 'text/plain', 'ok');
  if (req.method === 'GET' && (url === '/' || url === '/tally-sync-pro.html')) return servePage(res);
  if (url === '/status' || (url === '/raw' && req.method === 'POST')) {
    const k = pinOk(req);
    if (k === 'locked') return send(res, 429, 'text/plain', 'Too many wrong PINs. Wait one minute and try again.');
    if (k !== 'ok') return send(res, 401, 'text/plain', 'PIN needed');
    if (url === '/status') return findTally().then(p => send(res, 200, 'application/json', JSON.stringify({ connector: true, tally: !!p, port: p, mobile: true, viewOnly: true })));
    return relay(req, res, true);
  }
  send(res, 404, 'text/plain', 'not found');
}
function mobStart(cb) {
  if (mobServer) return cb && cb(null);
  const s = http.createServer(mobHandler);
  s.once('error', e => { mobServer = null; console.log('Phone access could not start: ' + (e.code === 'EADDRINUSE' ? 'port ' + MPORT + ' is already in use' : e.message)); cb && cb(e); });
  s.listen(MPORT, '0.0.0.0', () => { mobServer = s; console.log('Phone access is ON (view-only, PIN ' + mob.pin + '): ' + (lanIPs().map(i => 'http://' + i + ':' + MPORT).join('  ') || 'no network found')); cb && cb(null); });
}
function mobStop() { if (!mobServer) return; try { mobServer.close(); if (mobServer.closeAllConnections) mobServer.closeAllConnections(); } catch (e) {} mobServer = null; console.log('Phone access is OFF'); }
if (mob.on) mobStart();
