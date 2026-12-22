// NEW Cloudflare Worker, only for 90025 96512. Do not paste over client 10's Worker.
// Add these as Secrets: VERIFY_TOKEN, RELAY_KEY, SERVICE_ONE_URL (the /exec link), APP_SECRET (Meta app > App settings > Basic)
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET') {
      const ok = env.VERIFY_TOKEN && url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
      return ok ? new Response(url.searchParams.get('hub.challenge')) : new Response('Forbidden', { status: 403 });
    }
    if (request.method !== 'POST') return new Response('Not allowed', { status: 405 });
    let payload;
    const raw = await request.arrayBuffer();
    if (!(await fromMeta(raw, request.headers.get('x-hub-signature-256'), env.APP_SECRET))) return new Response('Forbidden', { status: 403 });
    try { payload = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { return new Response('Bad request', { status: 400 }); }
    ctx.waitUntil(fetch(env.SERVICE_ONE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'SVC_WA_WEBHOOK', relayKey: env.RELAY_KEY, payload })
    }).then(async r => console.log(r.status, (await r.text()).slice(0, 200))).catch(e => console.log(String(e))));
    return new Response('OK');
  }
};

// Accept only requests signed by Meta with your app secret.
async function fromMeta(raw, header, secret) {
  const hex = /^sha256=([0-9a-f]{64})$/.exec(header || '');
  if (!secret || !hex) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const sig = Uint8Array.from(hex[1].match(/../g), h => parseInt(h, 16));
  return crypto.subtle.verify('HMAC', key, sig, raw);
}
