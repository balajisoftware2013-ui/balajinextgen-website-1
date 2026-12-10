
// BNX768 - Balaji NextGen API
// STAGING - Health Check Only

export default {
  async fetch(request, env) {
    const json = (data, status = 200) =>
      new Response(JSON.stringify(data, null, 2), {
        status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store"
        }
      });

    const path = new URL(request.url).pathname;

    if (request.method !== "GET") {
      return json({
        success: false,
        error: "METHOD_NOT_ALLOWED"
      }, 405);
    }

    if (!["/", "/health", "/api/health"].includes(path)) {
      return json({
        success: false,
        error: "NOT_FOUND"
      }, 404);
    }

    if (
      env.APP_MODE !== "STAGING" ||
      !env.SUPABASE_URL ||
      !env.SUPABASE_PUBLISHABLE_KEY
    ) {
      return json({
        success: false,
        error: "CONFIGURATION_REQUIRED"
      }, 503);
    }

    const start = Date.now();

    try {
      const response = await fetch(
        env.SUPABASE_URL.replace(/\/$/, "") +
        "/rest/v1/rpc/bnx_api_health",
        {
          method: "POST",
          headers: {
            "apikey": env.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json"
          },
          body: "{}",
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!response.ok) {
        return json({
          success: false,
          error: "SUPABASE_HEALTH_FAILED",
          upstreamStatus: response.status
        }, 502);
      }

      const result = await response.json();

      if (result?.success !== true) {
        return json({
          success: false,
          error: "HEALTH_RESPONSE_INVALID"
        }, 502);
      }

      return json({
        success: true,
        engine: "BALAJI_NEXTGEN_API",
        version: "BNX768",
        mode: "STAGING",
        database: "SUPABASE",
        connection: "OK",
        latencyMs: Date.now() - start
      });

    } catch (error) {
      return json({
        success: false,
        error: "CONNECTION_FAILED"
      }, 502);
    }
  }
};
