// Cloudflare Worker for Service ONE only.
// Secrets: VERIFY_TOKEN, APP_SECRET, RELAY_KEY, GAS_URL
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'GET') {
      const ok = url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
      return new Response(ok ? url.searchParams.get('hub.challenge') : 'forbidden', { status: ok ? 200 : 403 });
    }
    if (req.method !== 'POST') return new Response('not allowed', { status: 405 });
    const raw = await req.text();
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(env.APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, enc.encode(raw));
    const sig = 'sha256=' + [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (req.headers.get('x-hub-signature-256') !== sig) return new Response('bad signature', { status: 401 });
    const res = await fetch(env.GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'SVC_WA_WEBHOOK', relayKey: env.RELAY_KEY, payload: JSON.parse(raw) })
    });
    const out = await res.json().catch(() => ({}));
    return new Response(out.success ? 'ok' : 'retry', { status: out.success ? 200 : 500 });
  }
};
