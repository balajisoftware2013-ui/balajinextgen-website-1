// Smart TallySync connector. Serves the page at http://127.0.0.1:7070/ and relays it to Tally.
// Finds Tally's port by itself. Only this page may talk to it (other websites are refused).
const http = require('http'), net = require('net'), fs = require('fs'), path = require('path');
const PORT = +(process.env.CONNECTOR_PORT || 7070);
const PORTS = process.env.TALLY_PORT ? [+process.env.TALLY_PORT] : [9000, 9001, 9002, 9010, 9999, 9100];
const HOSTS = ['127.0.0.1:' + PORT, 'localhost:' + PORT];
const ORIGINS = HOSTS.map(h => 'http://' + h).concat((process.env.ALLOW_ORIGIN || '').split(',').filter(Boolean));
let good = null;
const probe = (port, ms = 800) => new Promise(res => { const s = net.connect({ host: '127.0.0.1', port }); let d = false;
  const f = ok => { if (!d) { d = true; s.destroy(); res(ok); } }; s.setTimeout(ms, () => f(false)); s.on('connect', () => f(true)); s.on('error', () => f(false)); });
async function findTally() { const order = good ? [good].concat(PORTS.filter(p => p !== good)) : PORTS;
  for (const p of order) if (await probe(p)) { good = p; return p; } good = null; return null; }
const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(body); };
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
  if (url === '/raw' && req.method === 'POST') {
    const chunks = []; req.on('data', c => chunks.push(c));
    req.on('end', async () => {
      const body = Buffer.concat(chunks), p = await findTally();
      if (!p) return send(res, 502, 'text/plain', 'Tally is not listening on any usual port. In Tally: F1 Help > Settings > Connectivity > Client/Server configuration > act as Both (or Server), port 9000.');
      const t = http.request({ host: '127.0.0.1', port: p, method: 'POST', path: '/', headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Length': body.length } }, r => {
        const out = []; r.on('data', c => out.push(c)); r.on('end', () => send(res, 200, 'text/plain; charset=utf-8', Buffer.concat(out))); });
      t.setTimeout(120000, () => t.destroy(new Error('Tally did not answer')));
      t.on('error', e => send(res, 502, 'text/plain', 'Cannot reach Tally: ' + e.message)); t.end(body);
    }); return;
  }
  if (req.method === 'GET' && (url === '/' || url === '/tally-sync-pro.html')) {
    const f = path.join(__dirname, 'tally-sync-pro.html');
    return fs.readFile(f, (e, d) => e ? send(res, 404, 'text/plain', 'tally-sync-pro.html must be in the same folder as the connector.') : send(res, 200, 'text/html; charset=utf-8', d));
  }
  send(res, 404, 'text/plain', 'not found');
}).listen(PORT, '127.0.0.1', () => console.log('Smart TallySync is running: http://127.0.0.1:' + PORT + '/  (keep this window open)'))
  .on('error', e => console.log(e.code === 'EADDRINUSE' ? 'Already running on port ' + PORT + '. Nothing to do.' : e.message));
