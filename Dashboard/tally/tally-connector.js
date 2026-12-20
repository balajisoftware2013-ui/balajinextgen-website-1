// Smart TallySync connector. Serves the page at http://127.0.0.1:7070/ and relays it to Tally.
// Finds Tally's port by itself. Only this page may talk to it (other websites are refused).
//
// PHONE ACCESS (optional, off until you turn it on from the page: "Use on phone"):
//   * The same page is also served on the local network at http://<PC address>:7071/
//   * Every request that reads Tally needs the 6-digit PIN (saved in mobile.json next to this file).
//   * The phone can use everything (reports, ledgers, import / posting). Posting from the phone can be switched off from the PC page ("Use on phone"),
//     and then only Tally "Export" (view) requests are relayed.
//   * Only devices on your own network (private addresses) are accepted, never the internet.
const http = require('http'), net = require('net'), cp = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +(process.env.CONNECTOR_PORT || 7070), MPORT = +(process.env.MOBILE_PORT || 7071);
const PORTS = process.env.TALLY_PORT ? [+process.env.TALLY_PORT] : [9000, 9001, 9002, 9010, 9999, 9100];
const HOSTS = ['127.0.0.1:' + PORT, 'localhost:' + PORT];
const ORIGINS = HOSTS.map(h => 'http://' + h).concat(['https://www.balajinextgen.in', 'https://balajinextgen.in'], (process.env.ALLOW_ORIGIN || '').split(',').filter(Boolean));
let good = null;            // {host, port} of the Tally we are using
let lastScan = { running: null, listening: [], tried: [], note: '' };
const probe = (port, ms = 800, host = '127.0.0.1') => new Promise(res => { const s = net.connect({ host, port }); let d = false;
  const f = ok => { if (!d) { d = true; s.destroy(); res(ok); } }; s.setTimeout(ms, () => f(false)); s.on('connect', () => f(true)); s.on('error', () => f(false)); });

/* Ask the port what it is. Tally answers a plain GET with "... Server is Running".
   'tally' = sure it is Tally, 'maybe' = open but silent (still usable as a last resort), 'other' = some other program. */
const identify = (host, port, ms = 1200) => new Promise(res => {
  let done = false; const fin = v => { if (!done) { done = true; res(v); } };
  const r = http.request({ host, port, method: 'GET', path: '/', timeout: ms, headers: { Connection: 'close' } }, resp => {
    const b = []; resp.on('data', c => { b.push(c); if (Buffer.concat(b).length > 4096) resp.destroy(); });
    const end = () => { const t = Buffer.concat(b).toString('utf8'); fin(/tally/i.test(t) ? 'tally' : (/<html|<!doctype|not found|bad request|forbidden/i.test(t) ? 'other' : 'maybe')); };
    resp.on('end', end); resp.on('close', end); resp.on('error', end); });
  r.on('timeout', () => { r.destroy(); fin('maybe'); }); r.on('error', () => fin('maybe')); r.end();
});

/* ---- ask Windows which ports the Tally program itself is listening on ---- */
const run = (cmd, args, ms = 6000) => new Promise(res => { try { cp.execFile(cmd, args, { timeout: ms, windowsHide: true, maxBuffer: 4e6 }, (e, out) => res(e && !out ? '' : String(out || ''))); } catch (e) { res(''); } });
function parseTasklist(txt) { const pids = new Set(); String(txt).split(/\r?\n/).forEach(l => { const m = l.match(/^"([^"]+)","(\d+)"/); if (m && /^tally/i.test(m[1])) pids.add(m[2]); }); return pids; }
function parseNetstat(txt, pids) { const ports = new Set(); String(txt).split(/\r?\n/).forEach(l => { const m = l.match(/^\s*TCP\s+(\S+):(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/i); if (m && pids.has(m[3])) ports.add(+m[2]); }); return [...ports]; }
async function osTally() {
  if (process.platform !== 'win32') return { running: null, ports: [] };
  const pids = parseTasklist(await run('tasklist', ['/FO', 'CSV', '/NH']));
  if (!pids.size) return { running: false, ports: [] };
  return { running: true, ports: parseNetstat(await run('netstat', ['-ano', '-p', 'tcp']), pids) };
}
const lanList = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);

async function findTally(full) {
  // fast path: the Tally we already found, re-checked with a quick connect
  if (good && !full && await probe(good.port, 600, good.host)) return good.port;
  const o = await osTally(), ports = [...new Set(o.ports.concat(PORTS))];
  const hosts = ['127.0.0.1', '::1'].concat(lanList());
  const cand = []; ports.forEach(p => hosts.forEach(h => cand.push({ host: h, port: p })));
  const open = (await Promise.all(cand.map(c => probe(c.port, 900, c.host).then(ok => ok ? c : null)))).filter(Boolean);
  const kinds = await Promise.all(open.map(c => identify(c.host, c.port).then(k => Object.assign({ kind: k }, c))));
  const pick = kinds.find(k => k.kind === 'tally') || kinds.find(k => k.kind === 'maybe' && (o.ports.includes(k.port) || o.running !== true || PORTS.includes(k.port)));
  lastScan = { running: o.running, listening: o.ports, tried: kinds.map(k => k.host + ':' + k.port + '=' + k.kind), note: '' };
  if (pick) { good = { host: pick.host, port: pick.port }; return pick.port; }
  good = null; return null;
}
const why = () => lastScan.running === false ? 'not_running' : (lastScan.running === true && !lastScan.listening.length) ? 'no_port' : (lastScan.listening.length || lastScan.tried.length) ? 'port_not_answering' : 'not_listening';
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };

/* ---- phone access settings ---- */
const CFG = path.join(__dirname, 'mobile.json');
let mob = { on: false, pin: '', post: true };
try { mob = Object.assign(mob, JSON.parse(fs.readFileSync(CFG, 'utf8'))); } catch (e) {}
const newPin = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');
if (!/^\d{6}$/.test(String(mob.pin || ''))) mob.pin = newPin();
const saveMob = () => { try { fs.writeFileSync(CFG, JSON.stringify({ on: !!mob.on, pin: mob.pin, post: !!mob.post })); } catch (e) {} };
/* the address a phone should use: real Wi-Fi / LAN first, virtual adapters (VMware, WSL, Hyper-V, VPN) last or hidden */
const lanIPs = () => { const out = [];
  Object.entries(os.networkInterfaces()).forEach(([name, list]) => (list || []).forEach(i => { if (!i || i.family !== 'IPv4' || i.internal || /^169\.254\./.test(i.address)) return;
    const virt = /vethernet|vmware|virtualbox|vbox|wsl|hyper-v|docker|tap|tun|vpn|loopback|bluetooth/i.test(name), rank = (virt ? 20 : 0) + (/^192\.168\./.test(i.address) ? 0 : /^10\./.test(i.address) ? 1 : 2);
    out.push({ a: i.address, r: rank, virt }); }));
  out.sort((x, y) => x.r - y.r); const real = out.filter(x => !x.virt); return (real.length ? real : out).map(x => x.a); };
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
    if (mobile && !mob.post) { const x = body.toString('utf8');
      if (!/<TALLYREQUEST>\s*Export\s*<\/TALLYREQUEST>/i.test(x) || /<TALLYREQUEST>\s*Import/i.test(x)) return send(res, 403, 'text/plain', 'Phone access is view-only. Posting from the phone is switched off: on the computer open Use on phone and turn on "Phone can post entries".'); }
    if (!p) return send(res, 502, 'text/plain', 'Tally is not listening on any usual port. In Tally: F1 Help > Settings > Connectivity > Client/Server configuration > act as Both (or Server), port 9000. Then restart Tally and open the company.');
    const t = http.request({ host: (good && good.host) || '127.0.0.1', port: p, method: 'POST', path: '/', headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Length': body.length } }, r => {
      const out = []; r.on('data', c => out.push(c)); r.on('end', () => send(res, 200, 'text/plain; charset=utf-8', Buffer.concat(out))); });
    t.setTimeout(120000, () => t.destroy(new Error('Tally did not answer')));
    t.on('error', e => send(res, 502, 'text/plain', 'Cannot reach Tally: ' + e.message)); t.end(body);
  });
}
/* app icons + manifest so a phone can "Add to Home screen" */
const STATIC = { '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'], '/icon-192.png': ['assets/Logos/icon-192.png', 'image/png'], '/icon-512.png': ['assets/Logos/icon-512.png', 'image/png'], '/apple-touch-icon.png': ['assets/Logos/apple-touch-icon.png', 'image/png'] };
const serveStatic = (url, res) => { const m = STATIC[url]; if (!m) return false; fs.readFile(path.join(__dirname, m[0]), (e, d) => e ? send(res, 404, 'text/plain', 'not found') : send(res, 200, m[1], d)); return true; };
const servePage = res => { const f = path.join(__dirname, 'tally-sync-pro.html');
  fs.readFile(f, (e, d) => e ? send(res, 404, 'text/plain', 'tally-sync-pro.html must be in the same folder as the connector.') : send(res, 200, 'text/html; charset=utf-8', d)); };

/* ---- the normal, PC-only server (unchanged behaviour) ---- */
const mainHandler = async (req, res) => {
  if (!HOSTS.includes(String(req.headers.host || '').toLowerCase())) return send(res, 403, 'text/plain', 'Forbidden');
  const org = req.headers.origin;
  if (org && !ORIGINS.includes(org)) return send(res, 403, 'text/plain', 'This website is not allowed to use the Tally connector.');
  if (org) { res.setHeader('Access-Control-Allow-Origin', org); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); res.setHeader('Access-Control-Allow-Headers', '*'); res.setHeader('Access-Control-Allow-Private-Network', 'true');
  const url = req.url.split('?')[0];
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (url === '/ping') return send(res, 200, 'text/plain', 'ok tallysync');
  if (url === '/status') { const p = await findTally(url.indexOf('full') >= 0 || req.url.indexOf('full') >= 0 || !good); return send(res, 200, 'application/json', JSON.stringify({ connector: true, tally: !!p, port: p, host: good && good.host, running: lastScan.running, listening: lastScan.listening, why: p ? 'ok' : why(), tried: lastScan.tried, node: process.version })); }
  if (url === '/raw' && req.method === 'POST') return relay(req, res, false);
  /* phone access controls: only from this PC itself */
  if (url.startsWith('/mobile/')) {
    if (!isLoop(req.socket.remoteAddress) || (org && !HOSTS.some(h => org === 'http://' + h))) return send(res, 403, 'text/plain', 'Forbidden');   /* phone settings: local page only */
    if (url === '/mobile/info') return send(res, 200, 'application/json', JSON.stringify({ on: !!mobServer, pin: mob.pin, post: !!mob.post, port: MPORT, urls: lanIPs().map(i => 'http://' + i + ':' + MPORT) }));
    if (req.method !== 'POST') return send(res, 405, 'text/plain', 'POST only');
    if (url === '/mobile/on') { mob.on = true; saveMob(); return mobStart(err => send(res, err ? 500 : 200, 'application/json', JSON.stringify({ ok: !err, error: err ? err.message : '' }))); }
    if (url === '/mobile/off') { mob.on = false; saveMob(); mobStop(); return send(res, 200, 'application/json', '{"ok":true}'); }
    if (url === '/mobile/post-on' || url === '/mobile/post-off') { mob.post = url === '/mobile/post-on'; saveMob(); return send(res, 200, 'application/json', JSON.stringify({ ok: true, post: mob.post })); }
    if (url === '/mobile/pin') { mob.pin = newPin(); saveMob(); return send(res, 200, 'application/json', JSON.stringify({ ok: true, pin: mob.pin })); }
  }
  if (req.method === 'GET' && (url === '/' || url === '/tally-sync-pro.html')) return servePage(res);
  if (req.method === 'GET' && serveStatic(url, res)) return;
  send(res, 404, 'text/plain', 'not found');
};
if (require.main === module && !process.argv.includes('--diagnose')) {
  http.createServer(mainHandler).listen(PORT, '127.0.0.1', () => console.log('Smart TallySync is running: http://127.0.0.1:' + PORT + '/  (keep this window open)'))
    .on('error', e => console.log(e.code === 'EADDRINUSE' ? 'Already running on port ' + PORT + '. Nothing to do.' : e.message));
  /* some PCs open "localhost" over IPv6 first: listen there too (ignored if IPv6 is off) */
  try { http.createServer(mainHandler).listen(PORT, '::1').on('error', () => {}); } catch (e) {}
}

/* ---- the phone server (network, PIN; posting allowed unless switched off) ---- */
let mobServer = null;
function mobHandler(req, res) {
  const host = String(req.headers.host || '').toLowerCase();
  if (!isPrivate(req.socket.remoteAddress)) return send(res, 403, 'text/plain', 'Only devices on your own network are allowed.');
  if (!/^(\d{1,3}(\.\d{1,3}){3}|localhost|[a-z0-9-]+\.local)(:\d+)?$/.test(host)) return send(res, 403, 'text/plain', 'Open this page with the computer\'s network address, like http://192.168.1.10:' + MPORT);
  const org = req.headers.origin; if (org && org !== 'http://' + host) return send(res, 403, 'text/plain', 'Forbidden');
  const url = req.url.split('?')[0];
  if (url === '/ping') return send(res, 200, 'text/plain', 'ok tallysync');
  if (req.method === 'GET' && (url === '/' || url === '/tally-sync-pro.html')) return servePage(res);
  if (req.method === 'GET' && serveStatic(url, res)) return;
  if (url === '/status' || (url === '/raw' && req.method === 'POST')) {
    const k = pinOk(req);
    if (k === 'locked') return send(res, 429, 'text/plain', 'Too many wrong PINs. Wait one minute and try again.');
    if (k !== 'ok') return send(res, 401, 'text/plain', 'PIN needed');
    if (url === '/status') return findTally().then(p => send(res, 200, 'application/json', JSON.stringify({ connector: true, tally: !!p, port: p, mobile: true, viewOnly: !mob.post })));
    return relay(req, res, true);
  }
  send(res, 404, 'text/plain', 'not found');
}
function mobStart(cb) {
  if (mobServer) return cb && cb(null);
  const s = http.createServer(mobHandler);
  s.once('error', e => { mobServer = null; console.log('Phone access could not start: ' + (e.code === 'EADDRINUSE' ? 'port ' + MPORT + ' is already in use' : e.message)); cb && cb(e); });
  s.listen(MPORT, '0.0.0.0', () => { mobServer = s; console.log('Phone access is ON (' + (mob.post ? 'full access' : 'view-only') + ', PIN ' + mob.pin + '): ' + (lanIPs().map(i => 'http://' + i + ':' + MPORT).join('  ') || 'no network found')); cb && cb(null); });
}
function mobStop() { if (!mobServer) return; try { mobServer.close(); if (mobServer.closeAllConnections) mobServer.closeAllConnections(); } catch (e) {} mobServer = null; console.log('Phone access is OFF'); }
if (mob.on && require.main === module && !process.argv.includes('--diagnose')) mobStart();

/* ---- "Diagnose_Tally.bat": prints what is wrong in plain words ---- */
if (require.main === module && process.argv.includes('--diagnose')) {
  (async () => {
    console.log('Smart TallySync check  (Node ' + process.version + ')\n');
    const p = await findTally(true);
    console.log('Tally program running on this PC : ' + (lastScan.running === null ? 'cannot tell on this system' : lastScan.running ? 'YES' : 'NO - open TallyPrime and load your company'));
    console.log('Ports Tally is listening on      : ' + (lastScan.listening.length ? lastScan.listening.join(', ') : (lastScan.running ? 'NONE - the connection port is switched off in Tally' : '-')));
    console.log('Ports checked                    : ' + (lastScan.tried.join('  ') || 'none answered'));
    console.log('');
    if (p) console.log('RESULT: Tally found at ' + good.host + ':' + good.port + '. Smart TallySync can connect.');
    else if (lastScan.running === false) console.log('RESULT: Tally is not running. Open TallyPrime, open your company, then run this check again.');
    else if (lastScan.running === true && !lastScan.listening.length) console.log('RESULT: Tally is open but not accepting connections.\n  In Tally: F1 Help > Settings > Connectivity > Client/Server configuration\n  TallyPrime acts as: Both    Port: 9000    then CLOSE and reopen Tally and the company.');
    else console.log('RESULT: Nothing that looks like Tally answered. Check Tally Client/Server settings (Both, port 9000), restart Tally, and keep the company open on the Gateway of Tally screen.');
    process.exit(0);
  })();
}
module.exports = { parseTasklist, parseNetstat, identify, probe };
