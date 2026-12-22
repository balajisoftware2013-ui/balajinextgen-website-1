// NEW Cloudflare Worker, only for 90025 96512. Do not paste over client 10's Worker.
// Add these as Secrets: VERIFY_TOKEN, RELAY_KEY, SERVICE_ONE_URL (the /exec link)
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET') {
      const ok = env.VERIFY_TOKEN && url.searchParams.get('hub.verify_token') === env.VERIFY_TOKEN;
      return ok ? new Response(url.searchParams.get('hub.challenge')) : new Response('Forbidden', { status: 403 });
    }
    if (request.method !== 'POST') return new Response('Not allowed', { status: 405 });
    let payload;
    try { payload = await request.json(); } catch (e) { return new Response('Bad request', { status: 400 }); }
    ctx.waitUntil(fetch(env.SERVICE_ONE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'SVC_WA_WEBHOOK', relayKey: env.RELAY_KEY, payload })
    }).then(async r => console.log(r.status, (await r.text()).slice(0, 200))).catch(e => console.log(String(e))));
    return new Response('OK');
  }
};
