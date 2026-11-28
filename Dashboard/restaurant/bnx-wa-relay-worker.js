const BNX_GAS_EXEC = 'https://script.google.com/macros/s/AKfycbwHdqrP4IvuVD2ZkupNybrEkiXu3kmuI6-tQoiHgYxoqr1KgUupeFsi3PIoFEbuv6XA/exec';
const BUILD = 'V520';
async function validSignature(raw, signature, secret) {
  if (!/^sha256=[0-9a-f]{64}$/i.test(signature || '')) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), {name:'HMAC',hash:'SHA-256'}, false, ['verify']);
  const bytes = Uint8Array.from(signature.slice(7).match(/../g), x => parseInt(x,16));
  return crypto.subtle.verify('HMAC',key,bytes,raw);
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const hook = url.pathname.replace(/\/+$/, '') === '/wa-webhook';
    if (!hook) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found',{status:404});
    const target = new URL(env.GAS_EXEC_URL || BNX_GAS_EXEC);
    if (request.method === 'GET') {
      const mode = url.searchParams.get('hub.mode');
      if (!mode) return new Response('Balaji NextGen WhatsApp relay '+BUILD+' — reachable');
      const token = url.searchParams.get('hub.verify_token'), challenge = url.searchParams.get('hub.challenge');
      if (mode !== 'subscribe' || !token || !challenge) return new Response('Invalid handshake',{status:400});
      for (const k of ['hub.mode','hub.verify_token','hub.challenge']) target.searchParams.set(k,url.searchParams.get(k));
      // Preserve client hint only for verification compatibility; never for inbound routing.
      target.searchParams.set('clientId',env.CLIENT_ID || 'CL00010');
      try {
        const r = await fetch(target,{redirect:'follow'});
        if (r.ok && (await r.text()).trim() === challenge) return new Response(challenge,{headers:{'Content-Type':'text/plain'}});
        return new Response('Apps Script verification rejected',{status:403});
      } catch (_) { return new Response('Apps Script unreachable',{status:502}); }
    }
    if (request.method !== 'POST') return new Response('Method not allowed',{status:405});
    if (!env.META_APP_SECRET) return new Response('META_APP_SECRET not configured',{status:503});
    const raw = await request.arrayBuffer();
    if (!await validSignature(raw,request.headers.get('X-Hub-Signature-256'),env.META_APP_SECRET)) return new Response('Invalid signature',{status:403});
    let payload;
    try { payload=JSON.parse(new TextDecoder().decode(raw)); } catch (_) { return new Response('Invalid JSON',{status:400}); }
    if (payload.object !== 'whatsapp_business_account' || payload.action) return new Response('Invalid event',{status:400});
    try {
      const r=await fetch(target,{method:'POST',body:raw,headers:{'Content-Type':'application/json'},redirect:'follow'});
      const t=await r.text();
      let j; try {j=JSON.parse(t);} catch (_) {}
      if (!r.ok || (j && (j.ok===false || j.success===false || j.error || j.status==='error'))) {console.error('WA backend rejected event',r.status);return new Response('Backend rejected event',{status:502});}
      if (!j && !/^(OK|EVENT_RECEIVED)$/i.test(t.trim())) return new Response('Unexpected backend response',{status:502});
      return new Response('EVENT_RECEIVED');
    } catch (_) {console.error('WA backend forwarding failed');return new Response('Backend unavailable',{status:502});}
  }
};
