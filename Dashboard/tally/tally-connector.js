// Smart TallySync connector: lets the web page talk to Tally. Needs Node.js. No other install.
const http = require('http');
const TALLY_HOST = process.env.TALLY_HOST || '127.0.0.1';
const TALLY_PORT = +(process.env.TALLY_PORT || 9000);
const PORT = +(process.env.CONNECTOR_PORT || 7070);
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Max-Age', '600');
}
http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url.startsWith('/ping')) { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (req.url.startsWith('/raw') && req.method === 'POST') {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const t = http.request({ host: TALLY_HOST, port: TALLY_PORT, method: 'POST', path: '/',
        headers: { 'Content-Type': 'text/xml; charset=utf-8', 'Content-Length': body.length } }, r => {
        const out = []; r.on('data', c => out.push(c));
        r.on('end', () => { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(Buffer.concat(out)); });
      });
      t.setTimeout(120000, () => t.destroy(new Error('Tally did not answer')));
      t.on('error', e => { res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end('Cannot reach Tally on port ' + TALLY_PORT + ': ' + e.message + '. In Tally: F1 Help > Settings > Connectivity > Client/Server configuration > act as Server or Both, port ' + TALLY_PORT + '.'); });
      t.end(body);
    });
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found');
}).listen(PORT, '127.0.0.1', () => console.log('Tally connector running on http://127.0.0.1:' + PORT + '  (Tally at ' + TALLY_HOST + ':' + TALLY_PORT + '). Keep this window open.'))
  .on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'Connector is already running on port ' + PORT + '. Nothing to do.' : e.message); });
