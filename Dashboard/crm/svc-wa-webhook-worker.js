/**
 * Cloudflare Worker: Meta WhatsApp webhook relay for Balaji NextGen (all numbers, one URL).
 * Why: Apps Script /exec redirects, so Meta webhooks fail against it directly.
 * Deploy: Cloudflare > Workers > Create > paste > Settings > Variables (secrets):
 *   VERIFY_TOKEN  any string you invent (same one you type in Meta > WhatsApp > Configuration)
 *   APP_SECRET    Meta app > Settings > Basic > App secret
 *   CORE_URL      the SERVICE ONE Apps Script /exec URL
 *   RELAY_KEY     any long random string (same value stored in Service ONE script property SVC_WA_RELAY_KEY)
 * Route: e.g. wa.balajinextgen.in/hook  -> Meta Callback URL = https://wa.balajinextgen.in/hook
 */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === 'GET') {            // Meta verification handshake
      const ok = url.searchParams.get('hub.mode') === 'subscribe' &&
                 url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
      return ok ? new Response(url.searchParams.get('hub.challenge'), { status: 200 })
                : new Response('forbidden', { status: 403 });
    }
    if (req.method !== 'POST') return new Response('ok');
    const raw = await req.text();
    const sig = (req.headers.get('X-Hub-Signature-256') || '').replace('sha256=', '');
    if (!(await valid(raw, sig, env.APP_SECRET))) return new Response('bad signature', { status: 401 });
    // Reply to Meta immediately, forward in the background. Service ONE script logs it.
    ctx.waitUntil(fetch(env.CORE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({ action: 'SVC_WA_WEBHOOK', relayKey: env.RELAY_KEY, payload: JSON.parse(raw) })
    }).catch(() => {}));
    return new Response('ok', { status: 200 });
  }
};
async function valid(raw, sigHex, secret) {
  if (!sigHex || !secret) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw)));
  const hex = [...mac].map(b => b.toString(16).padStart(2, '0')).join('');
  if (hex.length !== sigHex.length) return false;
  let d = 0; for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ sigHex.charCodeAt(i);
  return d === 0;
}
