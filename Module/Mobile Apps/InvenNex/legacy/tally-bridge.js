// Serves the stock page and passes its requests to Tally on this PC only.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = 9010, TALLY = Number(process.env.TALLY_PORT || 9000);
const FILES = { 'electronics-stock.html': 'text/html; charset=utf-8', 'electronics.webmanifest': 'application/manifest+json', 'stock-192.png': 'image/png', 'stock-512.png': 'image/png' };
const HOSTS = ['localhost:' + PORT, '127.0.0.1:' + PORT];
http.createServer((req, res) => {
  const end = (code, body, type) => { res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8' }); res.end(body); };
  if (!HOSTS.includes(req.headers.host)) return end(403, 'Forbidden');
  const url = req.url.split('?')[0];
  if (url === '/tally' && req.method === 'POST') {
    // other websites must not be able to reach Tally through this connector
    if (!HOSTS.some(h => req.headers.origin === 'http://' + h)) return end(403, 'Forbidden');
    const t = http.request({ host: 'localhost', port: TALLY, method: 'POST', headers: { 'Content-Type': 'text/xml', 'Content-Length': req.headers['content-length'] || 0 } }, r => {
      res.writeHead(r.statusCode, { 'Content-Type': r.headers['content-type'] || 'text/xml' }); r.pipe(res);
    });
    t.on('error', () => end(502, '<RESPONSE><LINEERROR>Tally is not answering on port ' + TALLY + '</LINEERROR></RESPONSE>', 'text/xml'));
    return req.pipe(t);
  }
  const name = url === '/' ? 'electronics-stock.html' : url.slice(1);
  if (!Object.prototype.hasOwnProperty.call(FILES, name)) return end(404, 'Not found');
  fs.readFile(path.join(__dirname, name), (e, data) => e ? end(404, 'Not found') : end(200, data, FILES[name]));
}).listen(PORT, '127.0.0.1', () => console.log('Open http://localhost:' + PORT + '  (keep this window open)'));
