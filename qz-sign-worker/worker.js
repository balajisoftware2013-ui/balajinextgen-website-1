/* GO / Balaji NextGen ERP - QZ Tray print signing (Cloudflare Worker)
 * Signs QZ Tray requests in milliseconds so printing never waits for Google Apps Script.
 * Secrets (Cloudflare dashboard > Workers > qz-sign > Settings > Variables and Secrets, type "Secret"):
 *   QZ_PRIVATE_KEY   the SAME private key Apps Script uses for QZ_SIGN ("-----BEGIN PRIVATE KEY-----" PKCS#8)
 *   QZ_CERT          the SAME certificate the PCs already trust (override.crt / "-----BEGIN CERTIFICATE-----")
 * Variable (plain text):
 *   ALLOWED_ORIGINS  https://www.balajinextgen.in,https://balajinextgen.in
 * Endpoints:  GET /cert -> certificate text      POST /sign (body = text QZ gives) -> base64 signature
 */
let KEY = null;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGINS || 'https://www.balajinextgen.in,https://balajinextgen.in').split(',').map((s) => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': okOrigin ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
      'Cache-Control': 'no-store',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const path = new URL(req.url).pathname.replace(/\/+$/, '');

    if (path === '/cert' && req.method === 'GET') {
      if (!env.QZ_CERT) return new Response('QZ_CERT not set', { status: 500, headers: cors });
      return new Response(String(env.QZ_CERT).replace(/\\n/g, '\n'), { headers: { ...cors, 'Content-Type': 'text/plain' } });
    }

    if (path === '/sign' && req.method === 'POST') {
      // Only the ERP website may get signatures (a page on another site in the POS browser is refused).
      if (!okOrigin) return new Response('origin not allowed', { status: 403, headers: cors });
      const msg = await req.text();
      if (!msg || msg.length > 2048) return new Response('bad request', { status: 400, headers: cors });
      try {
        const key = await getKey(env);
        const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(msg));
        return new Response(b64(sig), { headers: { ...cors, 'Content-Type': 'text/plain' } });
      } catch (e) {
        return new Response('sign failed: ' + e.message, { status: 500, headers: cors });
      }
    }
    return new Response('QZ signing service', { status: 404, headers: cors });
  },
};

async function getKey(env) {
  if (KEY) return KEY;
  const pem = String(env.QZ_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (!pem.includes('BEGIN PRIVATE KEY')) throw new Error('QZ_PRIVATE_KEY must be PKCS#8 (-----BEGIN PRIVATE KEY-----)');
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  KEY = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return KEY;
}

function b64(buf) {
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
