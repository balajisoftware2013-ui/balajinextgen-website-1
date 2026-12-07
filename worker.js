/**
 * BNX edge proxy (Cloudflare Worker). Sits in front of Apps Script.
 * - GET actions listed in CACHEABLE_ACTIONS are cached at the edge for CACHE_TTL seconds (per session token + client).
 * - Everything else (all POST writes) passes straight through, never cached.
 * - Add &nocache=1 to any GET to force a fresh read.
 * Frontend change: set API base URL to this Worker URL instead of the script.google.com /exec URL.
 */
const JSON_HDR = 'application/json; charset=utf-8';

export default {
  async fetch(request, env, ctx) {
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type,authorization',
      'access-control-max-age': '86400',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (!env.GAS_URL) {
      return new Response(JSON.stringify({ success: false, error: 'GAS_URL not set' }), {
        status: 500, headers: { 'content-type': JSON_HDR, ...cors },
      });
    }

    const url = new URL(request.url);
    const ttl = parseInt(env.CACHE_TTL || '20', 10);
    const cacheable = new Set(
      (env.CACHEABLE_ACTIONS || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
    );

    const target = new URL(env.GAS_URL);
    url.searchParams.forEach((v, k) => target.searchParams.append(k, v));

    const respond = (text, status, extra) =>
      new Response(text, { status, headers: { 'content-type': JSON_HDR, ...cors, ...(extra || {}) } });

    if (request.method === 'GET') {
      const action = (url.searchParams.get('action') || '').toUpperCase();
      const canCache = cacheable.has(action) && url.searchParams.get('nocache') !== '1';

      if (canCache) {
        const cache = caches.default;
        const key = new Request(url.toString(), { method: 'GET' });
        const hit = await cache.match(key);
        if (hit) return respond(await hit.text(), 200, { 'x-bnx-cache': 'HIT' });

        const res = await fetch(target.toString(), { redirect: 'follow' });
        const text = await res.text();
        let ok = res.ok;
        try {
          const j = JSON.parse(text);
          if (j && (j.success === false || j.error)) ok = false;
        } catch (e) { ok = false; }
        if (ok) {
          ctx.waitUntil(cache.put(key, new Response(text, {
            headers: { 'content-type': JSON_HDR, 'cache-control': 'public, max-age=' + ttl },
          })));
        }
        return respond(text, res.status, { 'x-bnx-cache': 'MISS' });
      }

      const res = await fetch(target.toString(), { redirect: 'follow' });
      return respond(await res.text(), res.status, { 'x-bnx-cache': 'BYPASS' });
    }

    // POST: always pass through (writes are never cached)
    const body = await request.text();
    const res = await fetch(target.toString(), {
      method: 'POST',
      body,
      headers: { 'content-type': request.headers.get('content-type') || 'text/plain;charset=utf-8' },
      redirect: 'follow',
    });
    return respond(await res.text(), res.status, { 'x-bnx-cache': 'WRITE' });
  },
};
