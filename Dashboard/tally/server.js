// Smart TallySync connector: serves the app on http://127.0.0.1:7070 and talks to Tally (port 9000 etc.)
const http = require('http'), fs = require('fs'), path = require('path'), net = require('net');
const { exec } = require('child_process');
const APP_PORTS = [17070, 27070, 37070, 7070], HTML = path.join(__dirname, 'tally-sync-pro.html');
const PORTS = [9000, 9001, 9002, 9010, 9999, 8000, 8080];
let good = null, PORT = APP_PORTS[0];   // Windows sometimes reserves 7070, so the next free one is used

const LIST = '<ENVELOPE><HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>List of Companies</ID></HEADER><BODY><DESC><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT></STATICVARIABLES><TDL><TDLMESSAGE><COLLECTION NAME="List of Companies" ISMODIFY="No"><TYPE>Company</TYPE><FETCH>Name</FETCH></COLLECTION></TDLMESSAGE></TDL></DESC></BODY></ENVELOPE>';

const run = c => new Promise(res => exec(c, { windowsHide: true }, (e, o) => res(o || '')));
const hostOf = {};   // port -> 127.0.0.1 or ::1
async function candidates() {
  const own = [];
  if (process.platform === 'win32') {
    const pids = (await run('tasklist /FO CSV /NH')).split('\n').filter(l => /^"tally[^"]*\.exe"/i.test(l)).map(l => l.split('","')[1]);
    for (const l of (await run('netstat -ano')).split('\n')) {
      const f = l.trim().split(/\s+/);   // TCP local remote LISTENING pid
      if (f[0] === 'TCP' && /:0$/.test(f[2]) && pids.includes(f[4])) own.push(+f[1].slice(f[1].lastIndexOf(':') + 1));
    }
  }
  return [...new Set([...own, ...PORTS])];
}
function decode(buf) {
  if (buf.length > 1 && buf[0] === 0xFF && buf[1] === 0xFE) return buf.slice(2).toString('utf16le');
  return buf.toString('utf8');
}
function tallyPost(port, body, ms) {
  return new Promise((res, rej) => {
    const r = http.request({ host: hostOf[port] || '127.0.0.1', port, method: 'POST', path: '/', headers: { 'Content-Type': 'text/xml', 'Content-Length': Buffer.byteLength(body) }, timeout: ms || 30000 }, resp => {
      const c = []; resp.on('data', d => c.push(d)); resp.on('end', () => res(decode(Buffer.concat(c))));
    });
    r.on('timeout', () => r.destroy(new Error('Tally did not answer in time')));
    r.on('error', rej); r.end(body);
  });
}
function open1(host, port) {
  return new Promise(res => { const s = net.connect({ host, port, timeout: 800 }); s.on('connect', () => { s.destroy(); res(true) }); s.on('timeout', () => { s.destroy(); res(false) }); s.on('error', () => res(false)); });
}
async function listening(port) {
  for (const h of ['127.0.0.1', '::1']) if (await open1(h, port)) { hostOf[port] = h; return true; }
  return false;
}
// Another program may sit on port 9000, so accept only a Tally-style XML reply.
const isTally = t => /<ENVELOPE|<RESPONSE|<COLLECTION/.test(t);
async function forward(body, ms) {
  if (!good || !(await listening(good))) { good = null; await status(); }
  if (!good) throw new Error('Tally not found. In Tally: F1 > Settings > Connectivity > Client/Server: act as Both, port 9000, then restart Tally.');
  return tallyPost(good, body, ms);
}
function tallyRunning() { return new Promise(res => exec('tasklist /FI "IMAGENAME eq tally*"', (e, o) => res(/tally/i.test(o || '')))); }

async function status() {
  const open = []; for (const p of await candidates()) if (await listening(p)) open.push(p);
  let replied = false, port = null, withCo = false;
  /* Several ports can answer (for example 9000 and 9999). Prefer the one that actually has a company open, and remember it. */
  for (const p of open) { try { const t = await tallyPost(p, LIST, 6000); if (isTally(t)) { good = good || p; if (!replied) { replied = true; port = p; } if (/<COMPANY[^>]*NAME="[^"]+"|<NAME[^>]*>[^<]+<\/NAME>/.test(t)) { port = p; withCo = true; good = p; break; } } } catch (e) {} }
  good = port;
  const out = { ok: true, listening: open, port, tally: replied, company: withCo };
  if (!replied && !open.length) out.why = (await tallyRunning()) ? 'no_port' : 'not_running';
  return out;
}

// Only our own app may talk to Tally. Without this, any website you visit could post vouchers.
function allowed(req) {
  const o = req.headers.origin;
  const hosts = ['127.0.0.1:' + PORT, 'localhost:' + PORT];
  const sites = ['https://balajinextgen.in', 'https://www.balajinextgen.in', ...hosts.map(h => 'http://' + h)];
  return hosts.includes(req.headers.host) && (!o || sites.includes(o));
}

function cors(req, res) {
  if (req.headers.origin) res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
}
const server = http.createServer(async (req, res) => {
  if (!allowed(req)) { res.writeHead(403, { 'Content-Type': 'text/plain' }); return res.end('This address is not allowed to use Smart TallySync'); }
  cors(req, res);
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  try {
    if (u.pathname === '/ping') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok tallysync'); }
    if (u.pathname === '/status') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(await status())); }
    if (u.pathname === '/sheets') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('[]'); }
    if (u.pathname === '/raw' && req.method === 'POST') {
      const c = []; req.on('data', d => c.push(d));
      req.on('end', async () => {
        try { const t = await forward(Buffer.concat(c).toString('utf8'), 300000); res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' }); res.end(t); }
        catch (e) { res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end(e.message); }
      });
      return;
    }
    if (u.pathname === '/' || u.pathname === '/index.html') {
      if (!fs.existsSync(HTML)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Put tally-sync-pro.html in the same folder as server.js'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(HTML));
    }
    res.writeHead(404); res.end('not found');
  } catch (e) { res.writeHead(500); res.end(String(e.message)); }
});

function ours(port) {
  return new Promise(res => {
    const r = http.get({ host: '127.0.0.1', port, path: '/ping', timeout: 1000 }, x => { let d = ''; x.on('data', c => d += c); x.on('end', () => res(d === 'ok tallysync')); });
    r.on('timeout', () => r.destroy()); r.on('error', () => res(false));
  });
}
function tryListen(port) {
  return new Promise(res => {
    const ok = () => { server.removeListener('error', bad); res(true); };
    const bad = e => { server.removeListener('listening', ok); console.log('Port ' + port + ' is not available (' + e.code + ')'); res(false); };
    server.once('listening', ok); server.once('error', bad);
    server.listen(port, '127.0.0.1');
  });
}
(async () => {
  for (const p of APP_PORTS) if (await ours(p)) process.exit(3);   // already running
  for (const p of APP_PORTS) {
    PORT = p;
    if (!(await tryListen(p))) continue;
    console.log('Smart TallySync connector running at http://127.0.0.1:' + p);
    if (process.argv.includes('--open')) exec('start "" http://127.0.0.1:' + p + '/');
    return;
  }
  console.error('No free port. Ports tried: ' + APP_PORTS.join(', ') + '. Check your antivirus or firewall.');
  process.exit(1);
})();
