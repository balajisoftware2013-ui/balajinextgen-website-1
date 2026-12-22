
/* BALAJI EDUCATION HUB
   BALAJI NEXTGEN SOLUTIONS
   EDUCATION API V1.1.0
   Cloudflare Workers + D1
*/

const VERSION = "1.2.0";
const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(value) {
  return hex(await crypto.subtle.digest(
    "SHA-256", encoder.encode(value)
  ));
}

function safeEqual(a, b) {
  if (typeof a !== "string" ||
      typeof b !== "string" ||
      a.length !== b.length) return false;

  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt: encoder.encode(salt),
    iterations: 100000
  }, key, 256);

  return hex(bits);
}

async function hashPassword(password) {
  const salt = randomToken();
  const hash = await derivePassword(password, salt);
  return `pbkdf2$100000$${salt}$${hash}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");

  if (parts.length !== 4 ||
      parts[0] !== "pbkdf2" ||
      parts[1] !== "100000") return false;

  const hash = await derivePassword(password, parts[2]);
  return safeEqual(hash, parts[3]);
}

async function readBody(request) {
  const raw = await request.text();

  if (raw.length > 16000) {
    throw new Error("INVALID_BODY");
  }

  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" ||
        Array.isArray(body)) {
      throw new Error("INVALID_BODY");
    }
    return body;
  } catch {
    throw new Error("INVALID_BODY");
  }
}

async function currentUser(request, db) {
  const auth = request.headers.get("Authorization") || "";
  if (!/^Bearer [a-f0-9]{64}$/.test(auth)) return null;

  const tokenHash = await sha256(auth.slice(7));

  return await db.prepare(`
    SELECT u.user_id, u.full_name, u.email,
           u.mobile, u.role, u.status
    FROM sessions s
    JOIN users u ON u.user_id = s.user_id
    WHERE s.token_hash = ?
      AND s.expires_at > ?
      AND u.status = 'ACTIVE'
  `).bind(tokenHash, new Date().toISOString()).first();
}

const api = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    const db = env.EDUCATION_DB;

    try {

      // 01. DATABASE HEALTH
      if (method === "GET" &&
          ["/", "/health"].includes(path)) {

        const result = await db.prepare(`
          SELECT COUNT(*) AS total_tables
          FROM sqlite_master
          WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
          AND name NOT LIKE '_cf_%'
        `).first();

        const pass = result.total_tables === 19;

        return json({
          success: pass,
          app: "Balaji Education Hub",
          company: "Balaji NextGen Solutions",
          database: "CONNECTED",
          total_tables: result.total_tables,
          admin_setup_configured:
            Boolean(env.ADMIN_SETUP_SECRET),
          status: pass ? "PASS" : "CHECK REQUIRED",
          version: VERSION
        }, pass ? 200 : 503);
      }

      // 02. ONE-TIME ADMIN SETUP
      if (method === "POST" &&
          path === "/api/admin/setup") {

        const supplied =
          request.headers.get("X-Setup-Secret") || "";

        if (!env.ADMIN_SETUP_SECRET ||
            !safeEqual(
              await sha256(supplied),
              await sha256(env.ADMIN_SETUP_SECRET)
            )) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 403);
        }

        const existing = await db.prepare(`
          SELECT COUNT(*) AS total
          FROM users WHERE role = 'ADMIN'
        `).first();

        if (existing.total > 0) {
          return json({
            success: false,
            message: "Admin setup already completed"
          }, 409);
        }

        const body = await readBody(request);
        const name = String(body.full_name || "").trim();
        const email = String(body.email || "")
          .trim().toLowerCase();
        const mobile = String(body.mobile || "").trim();
        const password = body.password;

        if (!name || name.length > 120 ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !/^[0-9]{10}$/.test(mobile) ||
            typeof password !== "string" ||
            password.length < 12 ||
            password.length > 128) {
          return json({
            success: false,
            message: "Invalid administrator details"
          }, 400);
        }

        const userId = "ADM-" + crypto.randomUUID();
        const passwordHash = await hashPassword(password);

        const result = await db.prepare(`
          INSERT INTO users
          (user_id, full_name, email, mobile,
           password_hash, role, status)
          SELECT ?, ?, ?, ?, ?, 'ADMIN', 'ACTIVE'
          WHERE NOT EXISTS (
            SELECT 1 FROM users WHERE role = 'ADMIN'
          )
        `).bind(
          userId, name, email, mobile, passwordHash
        ).run();

        if (!result.meta.changes) {
          return json({
            success: false,
            message: "Admin setup already completed"
          }, 409);
        }

        return json({
          success: true,
          message: "Administrator created",
          user_id: userId,
          role: "ADMIN"
        }, 201);
      }

      // 03. SECURE LOGIN
      if (method === "POST" &&
          path === "/api/auth/login") {

        const body = await readBody(request);
        const login = String(body.login || "")
          .trim().toLowerCase();
        const password = body.password;

        if (!login || login.length > 254 ||
            typeof password !== "string" ||
            !password || password.length > 128) {
          return json({
            success: false,
            message: "Invalid login details"
          }, 400);
        }

        const user = await db.prepare(`
          SELECT user_id, full_name, email, mobile,
                 password_hash, role, status
          FROM users
          WHERE email = ? OR mobile = ?
          LIMIT 1
        `).bind(login, login).first();

        const valid = await verifyPassword(
          password,
          user?.password_hash ||
          "pbkdf2$100000$dummy-salt$invalid"
        );

        if (!user || !valid ||
            user.status !== "ACTIVE") {
          return json({
            success: false,
            message: "Invalid login or password"
          }, 401);
        }

        const token = randomToken();
        const tokenHash = await sha256(token);

        const expires = new Date(
          Date.now() + 5 * 60 * 60 * 1000
        ).toISOString();

        await db.prepare(`
          INSERT INTO sessions
          (token_hash, user_id, expires_at)
          VALUES (?, ?, ?)
        `).bind(
          tokenHash, user.user_id, expires
        ).run();

        return json({
          success: true,
          token,
          expires_at: expires,
          user: {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email,
            mobile: user.mobile,
            role: user.role
          }
        });
      }

      // 04. CURRENT USER
      if (method === "GET" &&
          path === "/api/auth/me") {

        const user = await currentUser(request, db);

        return user
          ? json({ success: true, user })
          : json({
              success: false,
              message: "Unauthorized"
            }, 401);
      }

      // 05. LOGOUT
      if (method === "POST" &&
          path === "/api/auth/logout") {

        const auth =
          request.headers.get("Authorization") || "";

        if (!/^Bearer [a-f0-9]{64}$/.test(auth)) {
          return json({
            success: false,
            message: "Unauthorized"
          }, 401);
        }

        await db.prepare(`
          DELETE FROM sessions WHERE token_hash = ?
        `).bind(await sha256(auth.slice(7))).run();

        return json({
          success: true,
          message: "Logged out successfully"
        });
      }

      // 06. ACTIVE COURSE LIST
      if (method === "GET" &&
          path === "/api/courses") {

        const result = await db.prepare(`
          SELECT course_id, course_name,
                 description, duration,
                 fee_paise, status
          FROM courses
          WHERE status = 'ACTIVE'
          ORDER BY course_name
          LIMIT 200
        `).all();

        return json({
          success: true,
          total: result.results.length,
          courses: result.results
        });
      }

      return json({
        success: false,
        message: "API endpoint not found"
      }, 404);

    } catch (error) {
      if (error.message === "INVALID_BODY") {
        return json({
          success: false,
          message: "Invalid request body"
        }, 400);
      }

      return json({
        success: false,
        message: "Request processing failed"
      }, 500);
    }
  }
};

// Explicit browser origins; no cookie credentials.
export default { async fetch(request, env) {
 const origin = request.headers.get("Origin");
 const allowed = new Set(["https://localhost", "http://localhost", "capacitor://localhost", "https://balajinextgen.in", "https://www.balajinextgen.in"]);
 const cors = {"Vary":"Origin"};
 if(origin && allowed.has(origin)) Object.assign(cors,{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Max-Age":"600"});
 if(request.method === "OPTIONS") return new Response(null,{status:allowed.has(origin)?204:403,headers:cors});
 if(new URL(request.url).pathname === "/api/admin/setup") return json({success:false,message:"Setup disabled"},403);
 const response = await api.fetch(request,env);
 const headers = new Headers(response.headers);
 for(const [k,v] of Object.entries(cors)) headers.set(k,v);
 return new Response(response.body,{status:response.status,headers});
}};
