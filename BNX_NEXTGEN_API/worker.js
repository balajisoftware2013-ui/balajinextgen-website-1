
// =====================================================
// BALAJI NEXTGEN SOLUTIONS
// BNX810 V4 FINAL - UNIFIED FAST CLOUD API
// CLOUDFLARE + SUPABASE POSTGRESQL
// MASTER + POS + KOT + BILL + PAYMENT + DUE
// STAGING SAFE MODE
// =====================================================

const VERSION = "BNX859_V6";

const MAX_BODY = 32768;

const DEFAULT_ORIGINS =
  "https://balajinextgen.in,https://www.balajinextgen.in";

const MASTER_ROUTES = Object.freeze({
  "/api/v1/items": "items",
  "/api/v1/categories": "categories",
  "/api/v1/units": "units",
  "/api/v1/locations": "locations",
  "/api/v1/clients": "clients"
});

const ORDER_FIELDS = Object.freeze({
  clients: "client_id",
  items: "item_id",
  categories: "category_id",
  units: "unit_id",
  locations: "location_id"
});

const READ_ACTIONS = new Set([
  "GET_TABLE_FLOOR",
  "GET_PENDING_KOT", "GET_DSR_RANGE", "GET_HISTORY_BILLS"
]);

const WRITE_ACTIONS = new Set([
  "SAVE_ORDER",
  "SAVE_BILL",
  "SAVE_PAYMENT",
  "RECEIVE_DUE"
]);

const PRINTER_ACTIONS = new Set([
  "PRINTER_MASTER_GET",
  "GET_PRINT_SETTINGS"
]);

// =====================================================
// 01. SAFE REQUEST BODY
// =====================================================

async function readBody(request) {

  const type = String(
    request.headers.get("Content-Type") || ""
  ).toLowerCase();

  if (!type.includes("application/json")) {
    throw new Error("INVALID_CONTENT_TYPE");
  }

  if (
    Number(request.headers.get("Content-Length") || 0)
    > MAX_BODY
  ) {
    throw new Error("BODY_TOO_LARGE");
  }

  if (!request.body) {
    throw new Error("INVALID_JSON");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();

  let text = "";
  let size = 0;

  while (true) {

    const part = await reader.read();

    if (part.done) break;

    size += part.value.byteLength;

    if (size > MAX_BODY) {

      await reader.cancel();

      throw new Error("BODY_TOO_LARGE");

    }

    text += decoder.decode(
      part.value,
      { stream: true }
    );

  }

  text += decoder.decode();

  let data;

  try {

    data = JSON.parse(text);

  } catch {

    throw new Error("INVALID_JSON");

  }

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {

    throw new Error("INVALID_JSON");

  }

  return data;

}

// =====================================================
// 02. SAFE NETWORK REQUEST
// =====================================================

async function fetchWithTimeout(
  url,
  options = {},
  timeout = 15000
) {

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    timeout
  );

  try {

    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    const text = await response.text();

    let data = null;

    try {

      data = JSON.parse(text);

    } catch {

      data = null;

    }

    return {
      ok: response.ok,
      status: response.status,
      data
    };

  } finally {

    clearTimeout(timer);

  }

}

// =====================================================
// 03. VALIDATION
// =====================================================

function validClient(value) {

  return /^CL[0-9]{5,12}$/.test(
    String(value || "")
  );

}

function validLocation(value) {

  return /^LOC[0-9]{5,12}$/.test(
    String(value || "")
  );

}

function validToken(value) {

  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
    .test(String(value || ""));

}

function validRequestId(value) {

  return (
    typeof value === "string" &&
    /^[A-Za-z0-9_-]{16,100}$/.test(value)
  );

}

function isObject(value) {

  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );

}

// =====================================================
// 04. MAIN WORKER
// =====================================================

export default {

  async fetch(request, env) {

    const start = Date.now();

    const requestId = crypto.randomUUID();

    const url = new URL(request.url);

    const path =
      url.pathname.replace(/\/+$/, "") || "/";

    const origin =
      request.headers.get("Origin");

    const allowedOrigins = String(
      env.ALLOWED_ORIGINS ||
      env.ALLOWED_ORIGIN ||
      DEFAULT_ORIGINS
    )
      .split(",")
      .map(v => v.trim())
      .filter(Boolean);

    const headers = {

      "Content-Type":
        "application/json; charset=utf-8",

      "Cache-Control": "no-store",

      "X-Content-Type-Options": "nosniff",

      "X-BNX-Build": VERSION,

      "Vary": "Origin"

    };

    // ================================================
    // 05. CORS
    // ================================================

    if (
      origin &&
      allowedOrigins.includes(origin)
    ) {

      headers["Access-Control-Allow-Origin"] =
        origin;

      headers["Access-Control-Allow-Methods"] =
        "GET, POST, OPTIONS";

      headers["Access-Control-Allow-Headers"] =
        "Authorization, Content-Type";

      headers["Access-Control-Max-Age"] =
        "600";

    }

    const json = (data, status = 200) =>

      new Response(
        JSON.stringify(data),
        { status, headers }
      );

    const fail = (
      error,
      status,
      extra = {}
    ) =>

      json({

        success: false,

        error,

        version: VERSION,

        requestId,

        ...extra

      }, status);

    if (
      origin &&
      !allowedOrigins.includes(origin)
    ) {

      return fail(
        "ORIGIN_NOT_ALLOWED",
        403
      );

    }

    if (request.method === "OPTIONS") {

      return new Response(null, {
        status: 204,
        headers
      });

    }

    if (
      !["GET", "POST"].includes(request.method)
    ) {

      return fail(
        "METHOD_NOT_ALLOWED",
        405
      );

    }

    // ================================================
    // 06. ENVIRONMENT
    // ================================================

    const mode = String(
      env.APP_MODE ||
      env.ERP_MODE ||
      ""
    ).trim().toUpperCase();

    const base = String(
      env.SUPABASE_URL || ""
    ).trim().replace(/\/+$/, "");

    const apiKey = String(
      env.SUPABASE_PUBLISHABLE_KEY || ""
    ).trim();

    const gatewayWritesEnabled =

      mode === "STAGING" &&

      env.TRANSACTION_WRITES ===
        "STAGING_ENABLED";

    // ================================================
    // 07. CLOUDFLARE PING
    // ================================================

    if (
      request.method === "GET" &&
      path === "/ping"
    ) {

      return json({

        success: true,

        engine: "BALAJI_NEXTGEN_API",

        version: VERSION,

        gateway: "CLOUDFLARE",

        mode: mode || "NOT_CONFIGURED",

        gatewayWritesEnabled,

        physicalPrinting: false,

        latencyMs: Date.now() - start,

        requestId

      });

    }

    // ================================================
    // 08. ENVIRONMENT SAFETY
    // ================================================

    if (
      mode !== "STAGING" ||
      !base ||
      !apiKey
    ) {

      return fail(

        "CONFIGURATION_REQUIRED",

        503,

        {

          stagingMode:
            mode === "STAGING",

          supabaseUrlConfigured:
            Boolean(base),

          publishableKeyConfigured:
            Boolean(apiKey)

        }

      );

    }

    if (
      base !==
      "https://pezyhjheqznkmrqblwgl.supabase.co"
    ) {

      return fail(
        "INVALID_SUPABASE_URL",
        503
      );

    }

    if (!apiKey.startsWith("sb_publishable_")) {

      return fail(
        "PUBLISHABLE_KEY_REQUIRED",
        503
      );

    }

    // ================================================
    // 09. SUPABASE RPC ENGINE
    // ORIGINAL WORKING REQUEST FORMAT
    // ================================================

    async function rpc(
      name,
      params = {},
      token = null,
      schema = "public"
    ) {

      const started = Date.now();

      const dbHeaders = {

        apikey: apiKey,

        "Content-Type": "application/json"

      };

      if (schema !== "public") {

        dbHeaders["Accept-Profile"] =
          schema;

        dbHeaders["Content-Profile"] =
          schema;

        dbHeaders.Accept =
          "application/json";

      }

      if (token) {

        dbHeaders.Authorization =
          "Bearer " + token;

      }

      try {

        const result = await fetchWithTimeout(

          base + "/rest/v1/rpc/" + name,

          {

            method: "POST",

            headers: dbHeaders,

            body: JSON.stringify(params)

          },

          15000

        );

        const elapsed =
          Date.now() - started;

        console.log(JSON.stringify({

          engine: VERSION,

          requestId,

          rpc: name,

          schema,

          status: result.status,

          latencyMs: elapsed,

          databaseCode:
            result.ok
              ? null
              : result.data?.code || null

        }));

        return {

          ...result,

          latencyMs: elapsed

        };

      } catch (error) {

        const errorName = String(
          error.name || "Error"
        );

        console.error(JSON.stringify({

          engine: VERSION,

          requestId,

          rpc: name,

          errorName,

          latencyMs: Date.now() - started

        }));

        return {

          ok: false,

          status:

            errorName === "AbortError" ||
            errorName === "TimeoutError"

              ? 504

              : 502,

          data: {

            code: "RPC_CONNECTION_FAILED",

            errorName

          },

          latencyMs: Date.now() - started

        };

      }

    }

    // ================================================
    // 10. DATABASE ERROR HANDLER
    // ================================================

    function rpcError(result, fallback) {

      const code =
        result.data?.code || null;

      if (result.status === 401) {

        return fail(
          "SESSION_VERIFICATION_FAILED",
          401
        );

      }

      if (
        result.status === 403 ||
        code === "42501"
      ) {

        return fail(
          "CLIENT_ACCESS_DENIED",
          403
        );

      }

      if (result.status === 429) {

        return fail(
          "RATE_LIMITED",
          429
        );

      }

      if (result.status === 504) {

        return fail(

          "DATABASE_TIMEOUT",

          504,

          {
            latencyMs: result.latencyMs
          }

        );

      }

      return fail(

        fallback,

        502,

        {

          upstreamStatus: result.status,

          databaseCode: code,

          latencyMs:
            result.latencyMs || 0

        }

      );

    }

    // ================================================
    // 11. MAIN ROUTER
    // ================================================

    try {

      // BNX859 V6: secure print gateway (existing RPC and CORS)
      if (path === "/api/v1/print-gateway") {
        if (request.method !== "POST") return fail("METHOD_NOT_ALLOWED", 405);
        const match = String(request.headers.get("Authorization") || "").match(/^Bearer\s+(\S+)$/i);
        if (!match || !validToken(match[1])) return fail("AUTHENTICATION_REQUIRED", 401);
        const token = match[1];
        const body = await readBody(request);
        const action = String(body.action || "").trim().toUpperCase();
        const clientId = String(body.clientId || "").trim();
        const locationId = String(body.locationId || "").trim();
        const gatewayId = String(body.gatewayId || "").trim();
        const uuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ""));
        const allowed = ["REGISTER_GATEWAY","MY_GATEWAYS","GATEWAY_STATUS","GET_CONFIG","CLAIM_PRINT","FINISH_PRINT","RECOVER_PRINT"];
        if (!allowed.includes(action)) return fail("INVALID_PRINT_ACTION",400);
        if (action !== "MY_GATEWAYS" && (!validClient(clientId) || !validLocation(locationId)))
          return fail("VALID_CLIENT_AND_LOCATION_REQUIRED",400);
        if (!["REGISTER_GATEWAY","MY_GATEWAYS"].includes(action) && !uuid(gatewayId))
          return fail("VALID_GATEWAY_ID_REQUIRED",400);
        const scope = {p_client_id:clientId,p_location_id:locationId,p_gateway_id:gatewayId};
        let name, params;
        switch(action) {
          case "REGISTER_GATEWAY": {
            const gatewayName = String(body.gatewayName || "").trim();
            if (gatewayName.length < 3 || gatewayName.length > 100) return fail("INVALID_GATEWAY_NAME",400);
            name="bnx859_register_gateway_v1";
            params={p_client_id:clientId,p_location_id:locationId,p_gateway_name:gatewayName};
            break;
          }
          case "MY_GATEWAYS": name="bnx859_my_gateways_v1"; params={}; break;
          case "GATEWAY_STATUS": name="bnx859_gateway_status_v1"; params=scope; break;
          case "GET_CONFIG": name="bnx859_gateway_config_v1"; params=scope; break;
          case "CLAIM_PRINT": {
            const station=String(body.station || "").trim().toUpperCase();
            if (!["KITCHEN","BAR","HUKKA","BILL"].includes(station)) return fail("INVALID_PRINT_STATION",400);
            name="bnx859_claim_print_v1"; params={...scope,p_station:station,p_limit:1}; break;
          }
          case "FINISH_PRINT": {
            const result=String(body.result || "").trim().toUpperCase();
            if (!uuid(body.jobId) || !uuid(body.claimToken)) return fail("INVALID_PRINT_JOB",400);
            if (!["PRINTED","NOT_SENT","UNKNOWN"].includes(result)) return fail("INVALID_PRINT_RESULT",400);
            name="bnx859_finish_print_v1";
            params={...scope,p_job_id:body.jobId,p_claim_token:body.claimToken,p_result:result,p_error:String(body.error || "").slice(0,1000)};
            break;
          }
          case "RECOVER_PRINT": name="bnx859_recover_print_v1"; params=scope; break;
        }
        const printEnabled=env.PRINT_GATEWAY_ENABLED === "true";
        if (!printEnabled && action === "CLAIM_PRINT") return fail("PRINT_GATEWAY_DISABLED",403);
        const result=await rpc(name,params,token);
        if (!result.ok) {
          if (result.status >= 500 && ["CLAIM_PRINT","FINISH_PRINT","RECOVER_PRINT"].includes(action))
            return fail("PRINT_OUTCOME_UNCONFIRMED",result.status===504?504:502,{action,automaticReprint:false});
          return rpcError(result,"PRINT_GATEWAY_REQUEST_FAILED");
        }
        if (result.data === null || result.data?.success === false)
          return fail("INVALID_PRINT_GATEWAY_RESPONSE",502);
        return json({success:true,version:VERSION,action,clientId:clientId||null,locationId:locationId||null,
          printGatewayEnabled:printEnabled,databaseMs:result.latencyMs,latencyMs:Date.now()-start,requestId,data:result.data});
      }


      // ==============================================
      // 12. ORIGINAL HEALTH API
      // ==============================================

      if (

        request.method === "GET" &&

        ["/", "/health", "/api/health"]
          .includes(path)

      ) {

        const result = await rpc(
          "bnx_api_health",
          {}
        );

        if (!result.ok) {

          return rpcError(

            result,

            "SUPABASE_HEALTH_FAILED"

          );

        }

        if (result.data?.success !== true) {

          return fail(
            "HEALTH_RESPONSE_INVALID",
            502
          );

        }

        return json({

          success: true,

          engine: "BALAJI_NEXTGEN_API",

          version: VERSION,

          mode: "STAGING",

          database: "SUPABASE",

          connection: "OK",

          masterApi:
            "AUTHENTICATED_READ_ONLY",

          fastBootstrap: "AVAILABLE",

          printerApi:
            "AUTHENTICATED_READ_ONLY",

          transactionApi:
            "GATEWAY_CONFIGURED",

          gatewayWritesEnabled,

          physicalPrinting: false,

          databaseMs: result.latencyMs,

          latencyMs: Date.now() - start,

          requestId

        });

      }

      // ==============================================
      // 13. SQL HEALTH API
      // ==============================================

      if (

        request.method === "GET" &&

        path === "/api/v1/sql-health"

      ) {

        const result = await rpc(
          "bnx810_health_v1",
          {}
        );

        if (!result.ok) {

          return rpcError(
            result,
            "SQL_HEALTH_FAILED"
          );

        }

        if (result.data?.success !== true) {

          return fail(
            "INVALID_SQL_HEALTH_RESPONSE",
            502
          );

        }

        return json({

          success: true,

          version: VERSION,

          database: result.data,

          gatewayWritesEnabled,

          databaseMs: result.latencyMs,

          latencyMs: Date.now() - start,

          requestId

        });

      }

      // ==============================================
      // 14. ROUTE SELECTION
      // ==============================================

      const isHistory = request.method === "GET" && path === "/api/v1/history/bills";

      const isBootstrap =

        request.method === "GET" &&

        path === "/api/v1/bootstrap";

      const isPrinter =

        request.method === "GET" &&

        path === "/api/v1/print-settings";

      const isAction =

        request.method === "POST" &&

        path === "/api";

      const table =

        request.method === "GET" &&

        Object.hasOwn(MASTER_ROUTES, path)

          ? MASTER_ROUTES[path]

          : null;

      if (
        !isHistory &&
        !isBootstrap &&
        !isPrinter &&
        !isAction &&
        !table
      ) {

        return fail(
          "NOT_FOUND",
          404
        );

      }

      // ==============================================
      // 15. SINGLE ACTION ROUTER
      // ==============================================

      let body = {};

      let action = "";

      if (isHistory) {
        action = "GET_HISTORY_BILLS";
        body = { payload: { from_date: url.searchParams.get("from_date"), to_date: url.searchParams.get("to_date"), limit: url.searchParams.get("limit") || 100, offset: url.searchParams.get("offset") || 0 } };
      }

      if (isAction) {

        body = await readBody(request);

        action = String(
          body.action || ""
        ).trim().toUpperCase();

        if (action === "PING") {

          return json({

            success: true,

            pong: true,

            version: VERSION,

            backend: "SUPABASE",

            mode: "STAGING",

            gatewayWritesEnabled,

            latencyMs: Date.now() - start,

            requestId

          });

        }

      }

      // ==============================================
      // 16. AUTHENTICATION
      // ==============================================

      const authorization = String(

        request.headers.get("Authorization") ||
        ""

      );

      const match = authorization.match(

        /^Bearer\s+(\S+)$/i

      );

      if (
        !match ||
        !validToken(match[1])
      ) {

        return fail(
          "AUTHENTICATION_REQUIRED",
          401
        );

      }

      const token = match[1];

      // ==============================================
      // 17. CLIENT AND LOCATION
      // ==============================================

      const clientId = String(

        body.clientId ||

        body.client_id ||

        url.searchParams.get("client_id") ||

        ""

      ).trim();

      const locationId = String(

        body.locationId ||

        body.location_id ||

        url.searchParams.get("location_id") ||

        "LOC00001"

      ).trim();

      if (

        (

          isBootstrap ||

          isPrinter ||

          isAction ||

          table !== "clients" ||

          clientId

        ) &&

        !validClient(clientId)

      ) {

        return fail(
          "VALID_CLIENT_ID_REQUIRED",
          400
        );

      }

      const dbHeaders = {

        apikey: apiKey,

        Authorization: "Bearer " + token,

        "Accept-Profile": "bnx_next",

        Accept: "application/json"

      };

      // ==============================================
      // 18. FAST MASTER BOOTSTRAP
      // ==============================================

      if (isBootstrap) {

        const result = await rpc(

          "bnx_fast_bootstrap",

          {
            p_client_id: clientId
          },

          token,

          "bnx_next"

        );

        if (!result.ok) {

          return rpcError(

            result,

            "BOOTSTRAP_READ_FAILED"

          );

        }

        const data = result.data;

        if (

          data?.success !== true ||

          data.clientId !== clientId ||

          !Array.isArray(data.items) ||

          !Array.isArray(data.categories) ||

          !Array.isArray(data.units) ||

          !Array.isArray(data.locations)

        ) {

          return fail(
            "INVALID_BOOTSTRAP_RESPONSE",
            502
          );

        }

        return json({

          ...data,

          success: true,

          version: VERSION,

          mode: "STAGING",

          counts: {

            items:
              data.items.length,

            categories:
              data.categories.length,

            units:
              data.units.length,

            locations:
              data.locations.length

          },

          databaseMs: result.latencyMs,

          latencyMs: Date.now() - start,

          requestId

        });

      }

      // ==============================================
      // 19. NEW FAST TRANSACTION API
      // ==============================================

      if (

        (isAction || isHistory) &&

        (

          READ_ACTIONS.has(action) ||

          WRITE_ACTIONS.has(action)

        )

      ) {

        if (!validLocation(locationId)) {

          return fail(
            "VALID_LOCATION_ID_REQUIRED",
            400
          );

        }

        const isWrite =
          WRITE_ACTIONS.has(action);

        const transactionRequestId =

          body.requestId ??

          body.request_id ??

          null;

        if (

          isWrite &&

          !validRequestId(
            transactionRequestId
          )

        ) {

          return fail(

            "VALID_UNIQUE_REQUEST_ID_REQUIRED",

            400

          );

        }

        if (

          !isWrite &&

          transactionRequestId !== null &&

          (

            typeof transactionRequestId !==
              "string" ||

            transactionRequestId.length > 100

          )

        ) {

          return fail(
            "INVALID_REQUEST_ID",
            400
          );

        }

        const payload =
          body.payload ?? {};

        if (!isObject(payload)) {

          return fail(

            "INVALID_TRANSACTION_PAYLOAD",

            400

          );

        }

        // ==========================================
        // 20. CLOUDFLARE WRITE SAFETY LOCK
        // SQL ALSO HAS ITS OWN INDEPENDENT LOCK
        // ==========================================

        if (

          isWrite &&

          !gatewayWritesEnabled

        ) {

          return fail(

            "STAGING_TRANSACTION_WRITES_DISABLED",

            403,

            {

              action,

              transactionRequestId

            }

          );

        }

        // ==========================================
        // 21. SINGLE ATOMIC SQL REQUEST
        // ==========================================

        const result = await rpc(

          action === "GET_HISTORY_BILLS" ? "bnx817_history_v1" : action === "GET_DSR_RANGE" ? "bnx813_report_v1" : "bnx810_transaction_v4",

          {

            p_action: action,

            p_client_id: clientId,

            p_location_id: locationId,

            p_request_id:
              transactionRequestId,

            p_payload: payload

          },

          token

        );

        // ==========================================
        // 22. TRANSACTION ERROR HANDLING
        // ==========================================

        if (!result.ok) {

          const code =
            result.data?.code || null;

          const extra = {

            action,

            transactionRequestId,

            databaseCode: code,

            databaseRpcMs:
              result.latencyMs || 0

          };

          // Lock or serialization conflict:
          // Retry using the SAME request ID.

          if (

            code === "55P03" ||

            code === "40001" ||

            code === "40P01"

          ) {

            return fail(

              "TRANSACTION_BUSY_RETRY_SAME_REQUEST",

              409,

              extra

            );

          }

          // Connection interrupted:
          // Never generate a new request ID.

          if (

            result.status === 504 ||

            result.status === 502 ||

            result.status >= 500

          ) {

            return fail(

              isWrite

                ? "TRANSACTION_OUTCOME_UNCONFIRMED"

                : "TRANSACTION_READ_FAILED",

              result.status === 504
                ? 504
                : 502,

              extra

            );

          }

          if (

            code === "42501" &&

            result.data?.message ===
              "Staging transaction writes disabled"

          ) {

            return fail(

              "STAGING_TRANSACTION_WRITES_DISABLED",

              403,

              extra

            );

          }

          if (

            result.status === 400 ||

            result.status === 409 ||

            code === "P0001" ||

            code === "22023"

          ) {

            return fail(

              "TRANSACTION_REJECTED",

              400,

              extra

            );

          }

          return rpcError(

            result,

            "TRANSACTION_FAILED"

          );

        }

        // ==========================================
        // 23. RESPONSE VALIDATION
        // ==========================================

        const data = result.data;

        if (

          data?.success !== true ||

          data.clientId !== clientId ||

          data.locationId !== locationId ||

          data.action !== action ||

          data.requestId !==
            transactionRequestId ||

          data.physicalPrinting !== false ||

          !isObject(data.data)

        ) {

          return fail(

            isWrite

              ? "TRANSACTION_OUTCOME_UNCONFIRMED"

              : "INVALID_TRANSACTION_RESPONSE",

            502,

            {

              action,

              transactionRequestId

            }

          );

        }

        return json({

          ...data,

          version: VERSION,

          transactionRequestId,

          gatewayRequestId: requestId,

          databaseRpcMs: result.latencyMs,

          latencyMs: Date.now() - start

        });

      }

      // ==============================================
      // 24. ORIGINAL PRINTER SETTINGS
      // ==============================================

      if (

        isPrinter ||

        (

          isAction &&

          PRINTER_ACTIONS.has(action)

        )

      ) {

        if (!validLocation(locationId)) {

          return fail(

            "VALID_LOCATION_ID_REQUIRED",

            400

          );

        }

        const result = await rpc(

          "bnx810_print_settings_v1",

          {

            p_client_id: clientId,

            p_location_id: locationId

          },

          token

        );

        if (!result.ok) {

          return rpcError(

            result,

            "PRINT_SETTINGS_READ_FAILED"

          );

        }

        const data = result.data;

        if (

          data?.success !== true ||

          data.clientId !== clientId ||

          data.locationId !== locationId ||

          !Array.isArray(data.printers)

        ) {

          return fail(

            "INVALID_PRINT_SETTINGS_RESPONSE",

            502

          );

        }

        return json({

          ...data,

          version: VERSION,

          databaseMs: result.latencyMs,

          latencyMs: Date.now() - start,

          requestId

        });

      }

      // ==============================================
      // 25. BLOCK UNSUPPORTED ACTIONS
      // ==============================================

      if (isAction) {

        return fail(

          "ACTION_NOT_ENABLED",

          403,

          {

            action,

            mode: "STAGING"

          }

        );

      }

      // ==============================================
      // 26. EXISTING USER VERIFICATION
      // ==============================================

      const authResult =
        await fetchWithTimeout(

          base + "/auth/v1/user",

          {

            method: "GET",

            headers: {

              apikey: apiKey,

              Authorization:
                "Bearer " + token

            }

          },

          10000

        );

      if (!authResult.ok) {

        return fail(

          "SESSION_VERIFICATION_FAILED",

          authResult.status >= 500

            ? 502

            : authResult.status === 429

              ? 429

              : 401

        );

      }

      const user =
        authResult.data;

      if (!user?.id) {

        return fail(
          "INVALID_USER",
          401
        );

      }

      // ==============================================
      // 27. CLIENT ACCESS VALIDATION
      // ==============================================

      if (clientId) {

        const access = await rpc(

          "has_client_access",

          {
            p_client_id: clientId
          },

          token,

          "bnx_next"

        );

        if (!access.ok) {

          return rpcError(

            access,

            "CLIENT_ACCESS_CHECK_FAILED"

          );

        }

        if (access.data !== true) {

          return fail(

            "CLIENT_ACCESS_DENIED",

            403

          );

        }

      }

      // ==============================================
      // 28. MASTER PAGINATION
      // ==============================================

      const limit = Number(

        url.searchParams.get("limit") ||
        500

      );

      const offset = Number(

        url.searchParams.get("offset") ||
        0

      );

      if (

        !Number.isSafeInteger(limit) ||

        limit < 1 ||

        limit > 1000 ||

        !Number.isSafeInteger(offset) ||

        offset < 0 ||

        offset > 1000000

      ) {

        return fail(

          "INVALID_PAGINATION",

          400

        );

      }

      // ==============================================
      // 29. ORIGINAL MASTER API
      // ==============================================

      const dbUrl = new URL(

        base + "/rest/v1/" + table

      );

      dbUrl.searchParams.set(

        "select",

        "*"

      );

      dbUrl.searchParams.set(

        "order",

        ORDER_FIELDS[table] + ".asc"

      );

      dbUrl.searchParams.set(

        "limit",

        String(limit)

      );

      dbUrl.searchParams.set(

        "offset",

        String(offset)

      );

      if (clientId) {

        dbUrl.searchParams.set(

          "client_id",

          "eq." + clientId

        );

      }

      const result = await fetchWithTimeout(

        dbUrl.toString(),

        {

          method: "GET",

          headers: dbHeaders

        },

        15000

      );

      if (!result.ok) {

        return fail(

          "MASTER_READ_FAILED",

          result.status === 403

            ? 403

            : result.status === 401

              ? 401

              : result.status === 429

                ? 429

                : 502,

          {

            upstreamStatus:
              result.status,

            databaseCode:
              result.data?.code || null

          }

        );

      }

      const records =
        result.data;

      if (!Array.isArray(records)) {

        return fail(

          "INVALID_DATABASE_RESPONSE",

          502

        );

      }

      return json({

        success: true,

        version: VERSION,

        mode: "STAGING",

        clientId:
          clientId || null,

        module: table,

        count: records.length,

        limit,

        offset,

        nextOffset:

          records.length === limit

            ? offset + records.length

            : null,

        latencyMs: Date.now() - start,

        requestId,

        data: records

      });

    } catch (error) {

      // ==============================================
      // 30. CENTRAL ERROR HANDLER
      // NO PASSWORD, TOKEN OR SECRET LOGGING
      // ==============================================

      const code = String(

        error.message || ""

      );

      const errorName = String(

        error.name || "Error"

      );

      console.error(JSON.stringify({

        engine: VERSION,

        requestId,

        path,

        errorName,

        latencyMs: Date.now() - start

      }));

      if (code === "BODY_TOO_LARGE") {

        return fail(code, 413);

      }

      if (code === "INVALID_CONTENT_TYPE") {

        return fail(code, 415);

      }

      if (code === "INVALID_JSON") {

        return fail(code, 400);

      }

      if (

        errorName === "TimeoutError" ||

        errorName === "AbortError"

      ) {

        return fail(

          "DATABASE_TIMEOUT",

          504

        );

      }

      return fail(

        "API_CONNECTION_FAILED",

        502,

        {

          errorType: errorName,

          latencyMs: Date.now() - start

        }

      );

    }

  }

};

// =====================================================
// END OF COMPLETE BNX810 V4 WORKER
// BALAJI NEXTGEN SOLUTIONS
// =====================================================
