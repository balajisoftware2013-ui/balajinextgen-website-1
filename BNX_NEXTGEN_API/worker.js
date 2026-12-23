var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// live.mjs
var E = /* @__PURE__ */ __name((code, status2 = 400) => {
  throw Object.assign(Error(code), { status: status2 });
}, "E");
var q = /* @__PURE__ */ __name((db, s, ...args) => db.prepare(s).bind(...args), "q");
var one = /* @__PURE__ */ __name((db, s, ...a) => q(db, s, ...a).first(), "one");
var rows = /* @__PURE__ */ __name(async (db, s, ...a) => (await q(db, s, ...a).all()).results, "rows");
var uuid = /* @__PURE__ */ __name(() => crypto.randomUUID(), "uuid");
var id = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(x), "id");
var int = /* @__PURE__ */ __name((x, min = 0, max = 1e10) => Number.isSafeInteger(x) && x >= min && x <= max, "int");
var str = /* @__PURE__ */ __name((x, max = 250) => typeof x === "string" && x.length <= max, "str");
var obj = /* @__PURE__ */ __name((x) => x && typeof x === "object" && !Array.isArray(x), "obj");
var digest = /* @__PURE__ */ __name(async (x) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(x)))), (n) => n.toString(16).padStart(2, "0")).join(""), "digest");
var businessDay = /* @__PURE__ */ __name(() => new Date(Date.now() - 30 * 6e4).toISOString().slice(0, 10), "businessDay");
var groupStation = { GRP00001: "KITCHEN", GRP00002: "BAR", GRP00003: "BAR", GRP00004: "HUKKA", GRP00006: "HUKKA" };
var methods = ["CASH", "UPI", "CARD", "ZOMATO", "SWIGGY", "EAZYDINER"];
var manage = ["ADMIN", "OWNER", "MANAGER"];
var rights = {
  GET_LIVE_BOOTSTRAP: [...manage, "CASHIER", "STEWARD", "CHEF", "STORE", "ACCOUNTS"],
  GET_TABLE_FLOOR: [...manage, "CASHIER", "STEWARD"],
  GET_ORDER: [...manage, "CASHIER", "STEWARD"],
  SAVE_ORDER: [...manage, "CASHIER", "STEWARD"],
  MOVE_TABLE: manage,
  HOLD_ORDER: [...manage, "CASHIER", "STEWARD"],
  RECALL_ORDER: [...manage, "CASHIER", "STEWARD"],
  CANCEL_ORDER: manage,
  GET_KDS: [...manage, "CHEF", "CASHIER"],
  SET_KDS_STATUS: [...manage, "CHEF"],
  GET_BILL_QUOTE: [...manage, "CASHIER"],
  SAVE_BILL: [...manage, "CASHIER"],
  GET_BILLS: [...manage, "CASHIER", "ACCOUNTS"],
  GET_BILL: [...manage, "CASHIER", "ACCOUNTS"],
  GET_DSR_RANGE: [...manage, "ACCOUNTS", "CASHIER"],
  GET_DUES: [...manage, "CASHIER", "ACCOUNTS"],
  RECEIVE_DUE: [...manage, "CASHIER", "ACCOUNTS"],
  GET_CUSTOMERS: [...manage, "CASHIER", "ACCOUNTS"],
  SAVE_CUSTOMER: [...manage, "CASHIER"],
  GET_STOCK: [...manage, "STORE", "ACCOUNTS"],
  SAVE_STOCK_MASTER: [...manage, "STORE"],
  SAVE_RECIPE: manage,
  SAVE_PURCHASE: [...manage, "STORE", "ACCOUNTS"],
  ADJUST_STOCK: manage,
  GET_PURCHASES: [...manage, "STORE", "ACCOUNTS"],
  GET_AUDIT: manage,
  GET_PRINT_JOBS: manage
};
var gate = "EXISTS(SELECT 1 FROM bnx_live_control WHERE k='RELEASE_ENABLED' AND v='1') AND EXISTS(SELECT 1 FROM bnx_pos_control_v1152 WHERE control_key='PRODUCTION_ENABLED' AND control_value='1') AND EXISTS(SELECT 1 FROM bnx_billing_control_v1157 WHERE k='BILLING_ENABLED' AND v='0') AND EXISTS(SELECT 1 FROM bnx_billing_control_v1157 WHERE k='ISOLATED_TEST_DB' AND v='0')";
var billGate = gate + " AND EXISTS(SELECT 1 FROM bnx_live_control WHERE k='BILLING_ENABLED' AND v='1')";
var stockGate = gate + " AND EXISTS(SELECT 1 FROM bnx_live_control WHERE k='STOCK_ENABLED' AND v='1')";
var bps = /* @__PURE__ */ __name((a, b, d = 1e4) => Number((BigInt(a) * BigInt(b) + BigInt(d) / 2n) / BigInt(d)), "bps");
function requireId(x) {
  if (!id(x)) E("INVALID_ID");
  return x;
}
__name(requireId, "requireId");
function requireDate(x) {
  if (!str(x, 10) || !/^\d{4}-\d{2}-\d{2}$/.test(x) || !Number.isFinite(Date.parse(x)) || new Date(x).toISOString().slice(0, 10) !== x) E("INVALID_DATE");
  return x;
}
__name(requireDate, "requireDate");
function range(p) {
  let from = requireDate(p.from ?? p.from_date ?? businessDay()), to = requireDate(p.to ?? p.to_date ?? from);
  if (to < from || Date.parse(to) - Date.parse(from) > 366 * 864e5) E("INVALID_DATE_RANGE");
  return [from, to];
}
__name(range, "range");
function limit(p) {
  return int(p.limit, 1, 100) ? p.limit : 100;
}
__name(limit, "limit");
function offset(p) {
  return int(p.offset, 0, 5e4) ? p.offset : 0;
}
__name(offset, "offset");
async function lockCheck(db, condition = gate) {
  if ((await one(db, "SELECT CASE WHEN " + condition + " THEN 1 ELSE 0 END ok"))?.ok !== 1) E("DIRECT_LIVE_RELEASE_LOCKED", 423);
}
__name(lockCheck, "lockCheck");
async function replay(db, rid, actor, h, action) {
  const x = await one(db, "SELECT actor,hash,action,result FROM bnx_live_requests WHERE id=?", rid);
  if (!x) return null;
  if (x.actor !== actor || x.hash !== h || x.action !== action) E("REQUEST_CONFLICT", 409);
  return JSON.parse(x.result);
}
__name(replay, "replay");
async function commit(db, ctx, p, action, condition, args, statements, result, gateSql = gate) {
  const rid = requireId(p.request_id), h = await digest([action, p]), old = await replay(db, rid, ctx.actor, h, action);
  if (old) return old;
  const guard = q(db, `INSERT INTO bnx_live_requests(id,actor,hash,action,result) VALUES(?,?,?,?,CASE WHEN (${gateSql}) AND (${condition}) THEN ? ELSE NULL END)`, rid, ctx.actor, h, action, ...args, JSON.stringify(result));
  const audit = q(db, "INSERT INTO bnx_live_audit(id,actor,action,entity,details) VALUES(?,?,?,?,?)", uuid(), ctx.actor, action, String(result.id ?? result.order_id ?? result.bill_id ?? rid), JSON.stringify({ request_id: rid }));
  try {
    await db.batch([guard, ...statements, audit]);
    return result;
  } catch {
    const same = await replay(db, rid, ctx.actor, h, action);
    if (same) return same;
    E("TRANSACTION_CONFLICT_RELOAD", 409);
  }
}
__name(commit, "commit");
async function prior(db, ctx, p, action) {
  return replay(db, requireId(p.request_id), ctx.actor, await digest([action, p]), action);
}
__name(prior, "prior");
async function tableFloor(db, ctx) {
  return rows(db, `SELECT t.table_id,t.table_name,t.enabled,o.id order_id,o.status,o.rev,o.pax,o.actor,o.business_date FROM bnx_pos_tables_v1152 t LEFT JOIN bnx_live_orders o ON o.table_id=t.table_id AND o.status IN('OPEN','HELD') ${ctx.role === "STEWARD" ? "WHERE o.id IS NULL OR o.actor=?" : ""} ORDER BY t.table_name`, ...ctx.role === "STEWARD" ? [ctx.actor] : []);
}
__name(tableFloor, "tableFloor");
async function order(db, ctx, oid) {
  const o = await one(db, "SELECT * FROM bnx_live_orders WHERE id=?", requireId(oid));
  if (!o) E("ORDER_NOT_FOUND", 404);
  if (ctx.role === "STEWARD" && o.actor !== ctx.actor) E("ORDER_ACCESS_DENIED", 403);
  return o;
}
__name(order, "order");
async function getOrder(db, ctx, p) {
  const o = await order(db, ctx, p.order_id);
  return { order: o, lines: await rows(db, "SELECT * FROM bnx_live_lines WHERE order_id=? ORDER BY id", o.id), kots: await rows(db, "SELECT * FROM bnx_live_kots WHERE order_id=? ORDER BY created_at", o.id) };
}
__name(getOrder, "getOrder");
async function saveOrder(db, ctx, p) {
  const old = await prior(db, ctx, p, "SAVE_ORDER");
  if (old) return old;
  if (!id(p.table_id) || !int(p.rev, 0, 1e8) || !int(p.pax, 1, 500) || !Array.isArray(p.items) || p.items.length < 1 || p.items.length > 50 || p.items.some((x) => !obj(x) || !id(x.item_id) || !int(x.qty, 1, 1e6) || !str(x.remarks ?? ""))) E("INVALID_ORDER");
  const t = await one(db, "SELECT table_id,table_name FROM bnx_pos_tables_v1152 WHERE table_id=? AND enabled=1", p.table_id);
  if (!t) E("TABLE_DISABLED", 409);
  const o = await one(db, "SELECT * FROM bnx_live_orders WHERE table_id=? AND status IN('OPEN','HELD')", p.table_id);
  if (o && (o.status !== "OPEN" || ctx.role === "STEWARD" && o.actor !== ctx.actor) || Number(o?.rev ?? 0) !== p.rev) E("ORDER_REVISION_OR_ACCESS", 409);
  const menu = await rows(db, "SELECT m.item_id,m.item_name,m.selling_rate_paise,m.item_group_id,COALESCE(m.category_id,'') category_id FROM bnx_item_master m WHERE m.client_id=? AND m.is_active=1 AND m.item_id IN (SELECT value FROM json_each(?)) AND NOT EXISTS(SELECT 1 FROM bnx_item_rate_review r WHERE r.client_id=m.client_id AND r.item_id=m.item_id)", ctx.client, JSON.stringify(p.items.map((x) => x.item_id)));
  const map = new Map(menu.map((x) => [x.item_id, x])), oid = o?.id ?? uuid(), date2 = o?.business_date ?? businessDay();
  const lines = p.items.map((x) => {
    const m = map.get(x.item_id);
    if (!m || !int(m.selling_rate_paise, 1, 1e8) || !Object.hasOwn(groupStation, m.item_group_id)) E("ITEM_RATE_OR_MAPPING_BLOCKED", 422);
    return { id: uuid(), order_id: oid, item_id: x.item_id, name: m.item_name, qty: x.qty, rate: m.selling_rate_paise, grp: m.item_group_id, cat: m.category_id, station: groupStation[m.item_group_id], remarks: x.remarks ?? "" };
  });
  const statements = [o ? q(db, "UPDATE bnx_live_orders SET rev=rev+1,pax=? WHERE id=?", p.pax, oid) : q(db, "INSERT INTO bnx_live_orders(id,table_id,business_date,actor,pax,status,rev) VALUES(?,?,?,?,?,'OPEN',1)", oid, p.table_id, date2, ctx.actor, p.pax)];
  statements.push(q(db, `INSERT INTO bnx_live_lines SELECT json_extract(value,'$.id'),?,json_extract(value,'$.item_id'),json_extract(value,'$.name'),json_extract(value,'$.qty'),json_extract(value,'$.rate'),json_extract(value,'$.grp'),json_extract(value,'$.cat'),json_extract(value,'$.station'),json_extract(value,'$.remarks') FROM json_each(?)`, oid, JSON.stringify(lines)));
  const kots = [];
  for (const station of ["KITCHEN", "BAR", "HUKKA"]) {
    const selected = lines.filter((l) => l.station === station);
    if (!selected.length) continue;
    const kot = uuid(), doc = { id: kot, order_id: oid, table_name: t.table_name, table_id: t.table_id, pax: p.pax, actor: ctx.actor, business_date: date2, station, items: selected };
    kots.push({ id: kot, station });
    statements.push(q(db, "INSERT INTO bnx_live_kots(id,order_id,station,status,payload) VALUES(?,?,?,'NEW',?)", kot, oid, station, JSON.stringify(doc)), q(db, "INSERT INTO bnx_live_print_jobs(id,kind,doc_id,station,payload) VALUES(?,'KOT',?,?,?)", uuid(), kot, station, JSON.stringify(doc)));
  }
  const condition = `EXISTS(SELECT 1 FROM bnx_pos_tables_v1152 WHERE table_id=? AND enabled=1) AND COALESCE((SELECT id FROM bnx_live_orders WHERE table_id=? AND status IN('OPEN','HELD')),'')=? AND COALESCE((SELECT rev FROM bnx_live_orders WHERE table_id=? AND status IN('OPEN','HELD')),0)=? AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM bnx_item_master m WHERE m.client_id=? AND m.is_active=1 AND m.item_id=json_extract(j.value,'$.item_id') AND m.item_name=json_extract(j.value,'$.name') AND m.selling_rate_paise=json_extract(j.value,'$.rate') AND m.item_group_id=json_extract(j.value,'$.grp') AND COALESCE(m.category_id,'')=json_extract(j.value,'$.cat') AND NOT EXISTS(SELECT 1 FROM bnx_item_rate_review r WHERE r.client_id=m.client_id AND r.item_id=m.item_id)))`;
  return commit(db, ctx, p, "SAVE_ORDER", condition, [p.table_id, p.table_id, o?.id ?? "", p.table_id, p.rev, JSON.stringify(lines), ctx.client], statements, { order_id: oid, rev: p.rev + 1, kots, print_status: "QUEUED_OR_HELD" });
}
__name(saveOrder, "saveOrder");
async function lifecycle(db, ctx, p, action) {
  const old = await prior(db, ctx, p, action);
  if (old) return old;
  const o = await order(db, ctx, p.order_id);
  if (!int(p.rev, 1, 1e8) || o.rev !== p.rev || !["OPEN", "HELD"].includes(o.status)) E("ORDER_REVISION_CONFLICT", 409);
  let condition = "EXISTS(SELECT 1 FROM bnx_live_orders WHERE id=? AND rev=? AND status=?)", args = [o.id, o.rev, o.status], statements = [], status2 = o.status, table = o.table_id;
  if (action === "MOVE_TABLE") {
    requireId(p.table_id);
    if (p.table_id === table) E("SAME_TABLE");
    condition += " AND EXISTS(SELECT 1 FROM bnx_pos_tables_v1152 WHERE table_id=? AND enabled=1) AND NOT EXISTS(SELECT 1 FROM bnx_live_orders WHERE table_id=? AND status IN('OPEN','HELD'))";
    args.push(p.table_id, p.table_id);
    table = p.table_id;
  }
  if (action === "HOLD_ORDER") {
    if (o.status !== "OPEN") E("ORDER_STATE_CONFLICT");
    status2 = "HELD";
  }
  if (action === "RECALL_ORDER") {
    if (o.status !== "HELD") E("ORDER_STATE_CONFLICT");
    status2 = "OPEN";
  }
  if (action === "CANCEL_ORDER") {
    if (!str(p.reason, 250) || !p.reason.trim()) E("CANCEL_REASON_REQUIRED");
    condition += " AND NOT EXISTS(SELECT 1 FROM bnx_live_kots WHERE order_id=? AND status NOT IN('NEW','CANCELLED'))";
    args.push(o.id);
    status2 = "CANCELLED";
    statements.push(q(db, "UPDATE bnx_live_kots SET status='CANCELLED',rev=rev+1 WHERE order_id=? AND status<>'SERVED'", o.id));
  }
  statements.unshift(q(db, "UPDATE bnx_live_orders SET status=?,table_id=?,rev=rev+1 WHERE id=?", status2, table, o.id));
  return commit(db, ctx, p, action, condition, args, statements, { order_id: o.id, rev: o.rev + 1, status: status2, table_id: table, ...action === "CANCEL_ORDER" ? { reason: p.reason } : {} });
}
__name(lifecycle, "lifecycle");
async function kdsUpdate(db, ctx, p) {
  const old = await prior(db, ctx, p, "SET_KDS_STATUS");
  if (old) return old;
  const k = await one(db, "SELECT id,status,rev FROM bnx_live_kots WHERE id=?", requireId(p.kot_id));
  const next = { NEW: "PREPARING", PREPARING: "READY", READY: "SERVED" };
  if (!k || !int(p.rev, 1) || k.rev !== p.rev || next[k.status] !== p.status) E("KOT_STATE_CONFLICT", 409);
  return commit(db, ctx, p, "SET_KDS_STATUS", "EXISTS(SELECT 1 FROM bnx_live_kots WHERE id=? AND status=? AND rev=?)", [k.id, k.status, k.rev], [q(db, "UPDATE bnx_live_kots SET status=?,rev=rev+1 WHERE id=?", p.status, k.id)], { id: k.id, status: p.status, rev: k.rev + 1 });
}
__name(kdsUpdate, "kdsUpdate");
function allocate(lines, amount) {
  let total = lines.reduce((a2, x) => a2 + x.gross, 0);
  if (!int(amount, 0, total) || total === 0) E("DISCOUNT_OUT_OF_RANGE");
  let a = lines.map((x, i) => ({ i, n: Number(BigInt(x.gross) * BigInt(amount) / BigInt(total)), r: BigInt(x.gross) * BigInt(amount) % BigInt(total) })), left = amount - a.reduce((s, x) => s + x.n, 0);
  for (const x of [...a].sort((x2, y) => x2.r === y.r ? x2.i - y.i : x2.r > y.r ? -1 : 1)) {
    if (!left) break;
    x.n++;
    left--;
  }
  return a.map((x) => x.n);
}
__name(allocate, "allocate");
async function quote(db, ctx, p) {
  await lockCheck(db, billGate);
  const o = await order(db, ctx, p.order_id);
  if (o.status !== "OPEN" || p.rev !== o.rev) E("ORDER_REVISION_CONFLICT", 409);
  const policy = await one(db, "SELECT * FROM bnx_live_policy WHERE id=1 AND approved=1");
  if (!policy || policy.price_basis !== "EXCLUSIVE" || !str(policy.invoice_prefix, 4) || !/^[A-Z0-9-]{1,4}$/.test(policy.invoice_prefix) || !policy.seller_name.trim() || !policy.seller_address.trim() || !policy.tax_registration.trim()) E("INVOICE_POLICY_NOT_APPROVED", 423);
  const src = await rows(db, "SELECT l.*,t.hsn,t.tax_code,t.tax_bps,t.stock_mode,t.approved FROM bnx_live_lines l LEFT JOIN bnx_live_item_policy t ON t.item_id=l.item_id WHERE l.order_id=? ORDER BY l.id", o.id);
  if (!src.length || src.length > 100 || src.some((l) => l.approved !== 1 || !int(l.tax_bps, 0, 1e4) || !l.hsn || !l.tax_code)) E("ITEM_TAX_NOT_APPROVED", 422);
  let lines = src.map((l) => ({ ...l, gross: bps(l.qty, l.rate, 1e3) }));
  const gross = lines.reduce((a, l) => a + l.gross, 0);
  if (!int(gross, 1)) E("TOTAL_LIMIT");
  if (!int(p.discount ?? 0, 0, gross)) E("INVALID_DISCOUNT");
  const discount = p.discount ?? 0, alloc = allocate(lines, discount);
  lines = lines.map((l, i) => ({ ...l, discount: alloc[i], net: l.gross - alloc[i], tax: bps(l.gross - alloc[i], l.tax_bps) }));
  const net = gross - discount, tax = lines.reduce((a, x) => a + x.tax, 0), before = net + tax, total = policy.round_rupee ? bps(before, 1, 100) * 100 : before;
  if (!int(total)) E("TOTAL_LIMIT");
  const result = { order_id: o.id, rev: o.rev, business_date: o.business_date, policy, lines, gross, discount, net, tax, total, roundoff: total - before };
  return { quote: result, quote_hash: await digest(result) };
}
__name(quote, "quote");
function payment(p) {
  if (!Array.isArray(p) || p.length > 12 || p.some((x) => !obj(x) || !methods.includes(x.method) || !int(x.amount, 1) || !str(x.ref ?? "", 120))) E("INVALID_PAYMENT");
  return p.map((x) => ({ method: x.method, amount: x.amount, ref: x.ref ?? "" }));
}
__name(payment, "payment");
var payStmt = /* @__PURE__ */ __name((db, c, id2, date2, kind, p) => q(db, "INSERT INTO bnx_live_payments(id,bill_id,business_date,kind,method,amount,ref,actor) VALUES(?,?,?,?,?,?,?,?)", uuid(), id2, date2, kind, p.method, p.amount, p.ref, c.actor), "payStmt");
async function bill(db, ctx, p) {
  const priorResult = await prior(db, ctx, p, "SAVE_BILL");
  if (priorResult) return priorResult;
  const { quote: z, quote_hash } = await quote(db, ctx, p);
  if (p.quote_hash !== quote_hash || p.total !== z.total) E("QUOTE_CHANGED", 409);
  const pays = payment(p.payments), paid = pays.reduce((a, x) => a + x.amount, 0), due = z.total - paid, cid = p.customer_id || null;
  if (due < 0 || due > 0 && !id(cid) || cid !== null && !id(cid)) E("PAYMENT_OR_CUSTOMER_REQUIRED", 422);
  if (cid && !await one(db, "SELECT id FROM bnx_live_customers WHERE id=? AND enabled=1", cid)) E("CUSTOMER_NOT_ENABLED", 422);
  const d = z.business_date, y = Number(d.slice(0, 4)) - (Number(d.slice(5, 7)) < 4 ? 1 : 0), fy = String(y).slice(-2) + String(y + 1).slice(-2);
  const seq = (await one(db, "SELECT last_no FROM bnx_live_sequences WHERE fy=?", fy))?.last_no ?? 0;
  if (seq >= 999999) E("SEQUENCE_LIMIT", 409);
  const bill_id = uuid(), no = z.policy.invoice_prefix + "/" + fy + "/" + String(seq + 1).padStart(6, "0");
  const tracked = z.lines.filter((x) => x.stock_mode === "RECIPE");
  let consumes = [];
  if (tracked.length) {
    await lockCheck(db, stockGate);
    const rec = await rows(db, "SELECT item_id,ingredient_id,qty FROM bnx_live_recipes WHERE item_id IN (SELECT value FROM json_each(?)) ORDER BY item_id,ingredient_id", JSON.stringify(tracked.map((x) => x.item_id)));
    const map = /* @__PURE__ */ new Map();
    for (const l of tracked) {
      const rr = rec.filter((r) => r.item_id === l.item_id);
      if (!rr.length) E("APPROVED_RECIPE_REQUIRED", 422);
      for (const r of rr) {
        const n = bps(l.qty, r.qty, 1e3);
        if (n < 1) E("RECIPE_PRECISION_TOO_SMALL", 422);
        map.set(r.ingredient_id, (map.get(r.ingredient_id) ?? 0) + n);
      }
    }
    consumes = [...map.entries()].map(([id2, qty]) => ({ id: id2, qty }));
    if (consumes.length > 70) E("RECIPE_INGREDIENT_LIMIT", 422);
  }
  const guard = `EXISTS(SELECT 1 FROM bnx_live_orders WHERE id=? AND status='OPEN' AND rev=?) AND (SELECT COUNT(*) FROM bnx_live_lines WHERE order_id=?)=? AND COALESCE((SELECT last_no FROM bnx_live_sequences WHERE fy=?),0)=? AND EXISTS(SELECT 1 FROM bnx_live_policy WHERE id=1 AND approved=1 AND seller_name=? AND seller_address=? AND tax_registration=? AND invoice_prefix=? AND price_basis=? AND round_rupee=?) AND (? IS NULL OR EXISTS(SELECT 1 FROM bnx_live_customers WHERE id=? AND enabled=1))
 AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM bnx_live_lines l JOIN bnx_live_item_policy t ON t.item_id=l.item_id WHERE l.order_id=? AND l.id=json_extract(j.value,'$.id') AND l.item_id=json_extract(j.value,'$.item_id') AND l.name=json_extract(j.value,'$.name') AND l.qty=json_extract(j.value,'$.qty') AND l.rate=json_extract(j.value,'$.rate') AND l.grp=json_extract(j.value,'$.grp') AND l.cat=json_extract(j.value,'$.cat') AND t.approved=1 AND t.hsn=json_extract(j.value,'$.hsn') AND t.tax_code=json_extract(j.value,'$.tax_code') AND t.tax_bps=json_extract(j.value,'$.tax_bps') AND t.stock_mode=json_extract(j.value,'$.stock_mode'))) AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM bnx_live_stock s WHERE s.id=json_extract(j.value,'$.id') AND s.enabled=1 AND s.qty>=json_extract(j.value,'$.qty')))`;
  const args = [z.order_id, z.rev, z.order_id, z.lines.length, fy, seq, z.policy.seller_name, z.policy.seller_address, z.policy.tax_registration, z.policy.invoice_prefix, z.policy.price_basis, z.policy.round_rupee, cid, cid, JSON.stringify(z.lines), z.order_id, JSON.stringify(consumes)];
  const result = { bill_id, no, order_id: z.order_id, total: z.total, paid, due, print_status: "HELD", business_date: d };
  const tx = [
    q(db, "INSERT INTO bnx_live_sequences VALUES(?,?) ON CONFLICT(fy) DO UPDATE SET last_no=excluded.last_no", fy, seq + 1),
    q(db, "INSERT INTO bnx_live_bills(id,no,order_id,business_date,actor,customer_id,gross,discount,net,tax,roundoff,total,paid,due,details) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", bill_id, no, z.order_id, d, ctx.actor, cid, z.gross, z.discount, z.net, z.tax, z.roundoff, z.total, paid, due, JSON.stringify(z)),
    q(db, `INSERT INTO bnx_live_bill_lines SELECT json_extract(value,'$.id'),?,json_extract(value,'$.item_id'),json_extract(value,'$.name'),json_extract(value,'$.grp'),json_extract(value,'$.cat'),json_extract(value,'$.qty'),json_extract(value,'$.rate'),json_extract(value,'$.gross'),json_extract(value,'$.discount'),json_extract(value,'$.net'),json_extract(value,'$.tax'),json_extract(value,'$.tax_code'),json_extract(value,'$.tax_bps'),json_extract(value,'$.hsn') FROM json_each(?)`, bill_id, JSON.stringify(z.lines)),
    ...pays.map((x) => payStmt(db, ctx, bill_id, d, "SALE", x))
  ];
  if (due) tx.push(q(db, "INSERT INTO bnx_live_dues VALUES(?,?,?)", bill_id, cid, due));
  if (consumes.length) {
    const m = JSON.stringify(consumes.map((r) => ({ ...r, move: uuid() })));
    tx.push(
      q(db, `UPDATE bnx_live_stock SET qty=qty-(SELECT json_extract(value,'$.qty') FROM json_each(?) WHERE json_extract(value,'$.id')=bnx_live_stock.id) WHERE id IN(SELECT json_extract(value,'$.id') FROM json_each(?))`, m, m),
      q(db, `INSERT INTO bnx_live_stock_moves SELECT json_extract(value,'$.move'),json_extract(value,'$.id'),?,-json_extract(value,'$.qty'),'SALE',?,?,? FROM json_each(?)`, d, bill_id, ctx.actor, "Invoice consumption", m)
    );
  }
  tx.push(q(db, "UPDATE bnx_live_orders SET status='BILLED',rev=rev+1 WHERE id=?", z.order_id), q(db, "INSERT INTO bnx_live_print_jobs(id,kind,doc_id,station,payload) VALUES(?,'INVOICE',?,'INVOICE',?)", uuid(), bill_id, JSON.stringify({ ...result, quote: z, payments: pays })));
  return commit(db, ctx, p, "SAVE_BILL", guard, args, tx, result, consumes.length ? billGate + " AND (" + stockGate + ")" : billGate);
}
__name(bill, "bill");
async function receive(db, ctx, p) {
  const old = await prior(db, ctx, p, "RECEIVE_DUE");
  if (old) return old;
  const id2 = requireId(p.bill_id), a = payment(p.payments), sum = a.reduce((s, x) => s + x.amount, 0), d = await one(db, "SELECT balance FROM bnx_live_dues WHERE bill_id=?", id2);
  if (!d || sum > d.balance || sum <= 0) E("INVALID_DUE_RECEIPT", 422);
  const date2 = businessDay();
  return commit(db, ctx, p, "RECEIVE_DUE", "EXISTS(SELECT 1 FROM bnx_live_dues WHERE bill_id=? AND balance=?)", [id2, d.balance], [q(db, "UPDATE bnx_live_dues SET balance=balance-? WHERE bill_id=?", sum, id2), ...a.map((x) => payStmt(db, ctx, id2, date2, "DUE", x))], { bill_id: id2, received: sum, balance: d.balance - sum }, billGate);
}
__name(receive, "receive");
async function reports(db, p) {
  const [from, to] = range(p);
  const [daily, pay, groups, items, taxes, dues] = await Promise.all([
    rows(db, "SELECT business_date,COUNT(*) bills,SUM(gross) gross,SUM(discount) discount,SUM(net) net,SUM(tax) tax,SUM(roundoff) roundoff,SUM(total) total,SUM(due) credit FROM bnx_live_bills WHERE business_date BETWEEN ? AND ? GROUP BY business_date ORDER BY business_date", from, to),
    rows(db, "SELECT business_date,kind,method,SUM(amount) amount FROM bnx_live_payments WHERE business_date BETWEEN ? AND ? GROUP BY business_date,kind,method ORDER BY business_date", from, to),
    rows(db, "SELECT l.grp,l.cat,SUM(l.qty) qty,SUM(l.net) net,SUM(l.tax) tax FROM bnx_live_bill_lines l JOIN bnx_live_bills b ON b.id=l.bill_id WHERE b.business_date BETWEEN ? AND ? GROUP BY l.grp,l.cat", from, to),
    rows(db, "SELECT l.item_id,l.name,SUM(l.qty) qty,SUM(l.net) net,SUM(l.tax) tax FROM bnx_live_bill_lines l JOIN bnx_live_bills b ON b.id=l.bill_id WHERE b.business_date BETWEEN ? AND ? GROUP BY l.item_id,l.name ORDER BY net DESC LIMIT 500", from, to),
    rows(db, "SELECT l.tax_code,l.tax_bps,SUM(l.net) net,SUM(l.tax) tax FROM bnx_live_bill_lines l JOIN bnx_live_bills b ON b.id=l.bill_id WHERE b.business_date BETWEEN ? AND ? GROUP BY l.tax_code,l.tax_bps", from, to),
    one(db, "SELECT COALESCE(SUM(balance),0) current_balance FROM bnx_live_dues")
  ]);
  return { scope: "LIVE_NEW_TRANSACTIONS_ONLY", from, to, daily, payments: pay, groups, items, taxes, dues };
}
__name(reports, "reports");
async function stockAction(db, ctx, p, action) {
  const old = await prior(db, ctx, p, action);
  if (old) return old;
  if (action === "SAVE_STOCK_MASTER") {
    if (!id(p.id) || !str(p.name, 120) || !p.name.trim() || !str(p.unit, 20) || !p.unit.trim()) E("INVALID_STOCK_MASTER");
    return commit(db, ctx, p, action, "NOT EXISTS(SELECT 1 FROM bnx_live_stock WHERE id=?)", [p.id], [q(db, "INSERT INTO bnx_live_stock VALUES(?,?,?,0,1)", p.id, p.name, p.unit)], { id: p.id }, stockGate);
  }
  if (action === "SAVE_RECIPE") {
    if (!id(p.item_id) || !Array.isArray(p.lines) || p.lines.length < 1 || p.lines.length > 50 || p.lines.some((x) => !id(x.id) || !int(x.qty, 1, 1e8)) || new Set(p.lines.map((x) => x.id)).size !== p.lines.length) E("INVALID_RECIPE");
    return commit(db, ctx, p, action, `EXISTS(SELECT 1 FROM bnx_item_master WHERE client_id=? AND item_id=?) AND NOT EXISTS(SELECT 1 FROM bnx_live_lines l JOIN bnx_live_orders o ON l.order_id=o.id WHERE l.item_id=? AND o.status IN('OPEN','HELD')) AND NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM bnx_live_stock WHERE id=json_extract(j.value,'$.id') AND enabled=1))`, [ctx.client, p.item_id, p.item_id, JSON.stringify(p.lines)], [q(db, "DELETE FROM bnx_live_recipes WHERE item_id=?", p.item_id), q(db, "INSERT INTO bnx_live_recipes SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.qty') FROM json_each(?)", p.item_id, JSON.stringify(p.lines))], { id: p.item_id }, stockGate);
  }
  const purchase = action === "SAVE_PURCHASE", date2 = businessDay(), entity = uuid();
  if (purchase && (!str(p.vendor, 120) || !p.vendor.trim() || !str(p.invoice_ref, 100) || !p.invoice_ref.trim() || !int(p.amount))) E("INVALID_PURCHASE");
  if (!purchase && (!str(p.note, 250) || !p.note.trim())) E("ADJUSTMENT_REASON_REQUIRED");
  const lines = purchase ? p.lines : [{ id: p.id, qty: p.delta }];
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 40 || lines.some((x) => !id(x.id) || !int(x.qty, purchase ? 1 : -1e9, 1e9) || x.qty === 0) || new Set(lines.map((x) => x.id)).size !== lines.length) E("INVALID_STOCK_QUANTITY");
  const condition = "NOT EXISTS(SELECT 1 FROM json_each(?) j WHERE NOT EXISTS(SELECT 1 FROM bnx_live_stock s WHERE s.id=json_extract(j.value,'$.id') AND s.enabled=1 AND s.qty+json_extract(j.value,'$.qty')>=0))", tx = [];
  if (purchase) tx.push(q(db, "INSERT INTO bnx_live_purchase VALUES(?,?,?,?,?,?,?)", entity, date2, p.vendor, p.invoice_ref, p.amount, JSON.stringify(lines), ctx.actor));
  const m = JSON.stringify(lines.map((x) => ({ ...x, move: uuid() })));
  tx.push(q(db, `UPDATE bnx_live_stock SET qty=qty+(SELECT json_extract(value,'$.qty') FROM json_each(?) WHERE json_extract(value,'$.id')=bnx_live_stock.id) WHERE id IN(SELECT json_extract(value,'$.id') FROM json_each(?))`, m, m), q(db, `INSERT INTO bnx_live_stock_moves SELECT json_extract(value,'$.move'),json_extract(value,'$.id'),?,json_extract(value,'$.qty'),?,?,?,? FROM json_each(?)`, date2, purchase ? "PURCHASE" : "ADJUST", entity, ctx.actor, purchase ? p.vendor : p.note, m));
  return commit(db, ctx, p, action, condition, [JSON.stringify(lines)], tx, { id: entity, lines }, stockGate);
}
__name(stockAction, "stockAction");
async function liveAction(db, ctx, action, p = {}) {
  if (!Object.hasOwn(rights, action) || !rights[action].includes(ctx.role) || !id(ctx.actor)) E("ACTION_NOT_ALLOWED", 403);
  if (!obj(p)) E("INVALID_PAYLOAD");
  await lockCheck(db);
  switch (action) {
    case "GET_LIVE_BOOTSTRAP": {
      const data = { scope: "LIVE_NEW_TRANSACTIONS_ONLY", actor: ctx.actor, role: ctx.role, actions: Object.keys(rights).filter((k) => rights[k].includes(ctx.role)), items: await rows(db, "SELECT m.item_id,m.item_name,m.selling_rate_paise,m.item_group_id,m.category_id,CASE WHEN m.selling_rate_paise IS NULL OR m.selling_rate_paise<=0 OR EXISTS(SELECT 1 FROM bnx_item_rate_review r WHERE r.client_id=m.client_id AND r.item_id=m.item_id) THEN 1 ELSE 0 END blocked FROM bnx_item_master m WHERE m.client_id=? AND m.is_active=1 ORDER BY m.item_name LIMIT 5001", ctx.client) };
      if (data.items.length > 5e3) E("CATALOGUE_LIMIT", 503);
      return data;
    }
    case "GET_TABLE_FLOOR":
      return { tables: await tableFloor(db, ctx) };
    case "GET_ORDER":
      return getOrder(db, ctx, p);
    case "SAVE_ORDER":
      return saveOrder(db, ctx, p);
    case "HOLD_ORDER":
    case "RECALL_ORDER":
    case "CANCEL_ORDER":
    case "MOVE_TABLE":
      return lifecycle(db, ctx, p, action);
    case "GET_KDS":
      return { kots: await rows(db, "SELECT k.id,k.order_id,k.station,k.status,k.rev,k.payload,k.created_at,t.table_name current_table FROM bnx_live_kots k JOIN bnx_live_orders o ON o.id=k.order_id JOIN bnx_pos_tables_v1152 t ON t.table_id=o.table_id WHERE k.status IN('NEW','PREPARING','READY') ORDER BY k.created_at LIMIT 200") };
    case "SET_KDS_STATUS":
      return kdsUpdate(db, ctx, p);
    case "GET_BILL_QUOTE":
      return quote(db, ctx, p);
    case "SAVE_BILL":
      return bill(db, ctx, p);
    case "RECEIVE_DUE":
      return receive(db, ctx, p);
    case "GET_DSR_RANGE":
      return reports(db, p);
    case "GET_BILLS": {
      const [a, b] = range(p);
      return { bills: await rows(db, "SELECT id,no,order_id,business_date,gross,discount,net,tax,total,paid,due FROM bnx_live_bills WHERE business_date BETWEEN ? AND ? ORDER BY business_date DESC,no DESC LIMIT ? OFFSET ?", a, b, limit(p), offset(p)) };
    }
    case "GET_BILL": {
      const bill2 = await one(db, "SELECT * FROM bnx_live_bills WHERE id=?", requireId(p.bill_id));
      if (!bill2) E("BILL_NOT_FOUND", 404);
      return { bill: bill2, payments: await rows(db, "SELECT * FROM bnx_live_payments WHERE bill_id=? ORDER BY created_at", bill2.id), due: await one(db, "SELECT balance FROM bnx_live_dues WHERE bill_id=?", bill2.id) };
    }
    case "GET_CUSTOMERS":
      return { customers: await rows(db, "SELECT id,name,phone FROM bnx_live_customers WHERE enabled=1 ORDER BY name LIMIT ? OFFSET ?", limit(p), offset(p)) };
    case "SAVE_CUSTOMER": {
      const old = await prior(db, ctx, p, action);
      if (old) return old;
      if (!str(p.name, 120) || !p.name.trim() || !str(p.phone ?? "", 30)) E("INVALID_CUSTOMER");
      const i = uuid();
      return commit(db, ctx, p, action, "1=1", [], [q(db, "INSERT INTO bnx_live_customers VALUES(?,?,?,1)", i, p.name, p.phone ?? "")], { id: i, name: p.name });
    }
    case "GET_DUES":
      return { dues: await rows(db, "SELECT d.bill_id,d.customer_id,c.name,b.no,b.business_date,d.balance FROM bnx_live_dues d JOIN bnx_live_customers c ON c.id=d.customer_id JOIN bnx_live_bills b ON b.id=d.bill_id WHERE balance>0 ORDER BY b.business_date LIMIT ? OFFSET ?", limit(p), offset(p)) };
    case "GET_STOCK":
      return { stock: await rows(db, "SELECT * FROM bnx_live_stock ORDER BY name LIMIT ? OFFSET ?", limit(p), offset(p)) };
    case "SAVE_STOCK_MASTER":
    case "SAVE_RECIPE":
    case "SAVE_PURCHASE":
    case "ADJUST_STOCK":
      return stockAction(db, ctx, p, action);
    case "GET_PURCHASES": {
      const [a, b] = range(p);
      return { purchases: await rows(db, "SELECT id,business_date,vendor,invoice_ref,amount,actor FROM bnx_live_purchase WHERE business_date BETWEEN ? AND ? ORDER BY business_date DESC LIMIT ? OFFSET ?", a, b, limit(p), offset(p)) };
    }
    case "GET_AUDIT":
      return { audit: await rows(db, "SELECT * FROM bnx_live_audit ORDER BY created_at DESC LIMIT ? OFFSET ?", limit(p), offset(p)) };
    case "GET_PRINT_JOBS":
      return { jobs: await rows(db, "SELECT j.id,j.kind,j.doc_id,j.station,COALESCE(d.state,j.status) status,j.created_at FROM bnx_live_print_jobs j LEFT JOIN bnx_print_dispatch d ON d.job_id=j.id ORDER BY j.created_at DESC LIMIT ? OFFSET ?", limit(p), offset(p)), physical_print_enabled: false, dispatch_configured: (await one(db, "SELECT v FROM bnx_print_control WHERE k='KOT_DISPATCH_ENABLED'"))?.v === "1", invoice_dispatch: false };
  }
  E("ACTION_NOT_IMPLEMENTED", 501);
}
__name(liveAction, "liveAction");

// print-dispatch.mjs
var fail = /* @__PURE__ */ __name((code, status2 = 400) => {
  throw Object.assign(Error(code), { status: status2 });
}, "fail");
var prep = /* @__PURE__ */ __name((db, sql, ...params) => db.prepare(sql).bind(...params), "prep");
var stations = ["KITCHEN", "BAR", "HUKKA"];
var ident = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(x), "ident");
var tokenFormat = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[0-9a-f]{64}$/.test(x), "tokenFormat");
var claimFormat = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[0-9a-f-]{36}$/.test(x), "claimFormat");
var active = "EXISTS(SELECT 1 FROM bnx_print_control WHERE k='KOT_DISPATCH_ENABLED' AND v='1') AND EXISTS(SELECT 1 FROM bnx_live_control WHERE k='RELEASE_ENABLED' AND v='1') AND EXISTS(SELECT 1 FROM bnx_pos_control_v1152 WHERE control_key='PRODUCTION_ENABLED' AND control_value='1') AND EXISTS(SELECT 1 FROM bnx_billing_control_v1157 WHERE k='BILLING_ENABLED' AND v='0') AND EXISTS(SELECT 1 FROM bnx_billing_control_v1157 WHERE k='ISOLATED_TEST_DB' AND v='0')";
async function checkToken(provided, secret) {
  if (!tokenFormat(provided) || !tokenFormat(secret)) return false;
  const enc3 = new TextEncoder(), a = new Uint8Array(await crypto.subtle.digest("SHA-256", enc3.encode(provided))), b = new Uint8Array(await crypto.subtle.digest("SHA-256", enc3.encode(secret)));
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(checkToken, "checkToken");
async function dispatch(req, env, p) {
  if (req.headers.has("Origin") || req.headers.has("Sec-Fetch-Site")) fail("MACHINE_ONLY", 403);
  const c = p.clientId;
  if (typeof c !== "string" || !/^CL\d{5}$/.test(c) || !String(env.DIRECT_CLIENT_BINDINGS || "CL00010,CL00011").split(",").includes(c) || !env[c]) fail("INVALID_CLIENT");
  if (!await checkToken(req.headers.get("Authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1], env["PRINT_AGENT_KEY_" + c])) fail("PRINT_AGENT_UNAUTHORIZED", 401);
  const db = env[c], agent = p.agent_id, t = p.claim_token;
  if (!ident(agent) || !["CLAIM", "ACK", "STATUS"].includes(p.action)) fail("INVALID_REQUEST");
  if (p.action === "STATUS") {
    const result2 = await prep(db, "SELECT CASE WHEN " + active + " THEN 1 ELSE 0 END enabled").first();
    return { clientId: c, configured: env.MODE === "PRODUCTION" && env.LIVE_RELEASE_APPROVED === "1" && result2.enabled === 1, invoice_dispatch: false };
  }
  if (!claimFormat(t)) fail("INVALID_CLAIM_TOKEN");
  if (p.action === "ACK") {
    if (!["SUBMITTED", "UNCERTAIN"].includes(p.outcome) || !ident(p.job_id)) fail("INVALID_ACK");
    const res = await db.batch([
      prep(db, "UPDATE bnx_print_dispatch SET state=?,ended_at=CURRENT_TIMESTAMP WHERE job_id=? AND agent_id=? AND claim_token=? AND state='CLAIMED'", p.outcome, p.job_id, agent, t),
      prep(db, "SELECT job_id,state FROM bnx_print_dispatch WHERE job_id=? AND agent_id=? AND claim_token=?", p.job_id, agent, t)
    ]);
    const x = res[1].results[0];
    if (!x || x.state !== p.outcome) fail("ACK_CONFLICT", 409);
    return { clientId: c, job_id: x.job_id, state: x.state };
  }
  if (env.MODE !== "PRODUCTION" || env.LIVE_RELEASE_APPROVED !== "1") fail("PRINT_DISPATCH_LOCKED", 423);
  const central = await prep(env.CENTRAL, "SELECT COUNT(*) n,COUNT(DISTINCT upper(control_key)) keys_n FROM bnx_firebase_auth_control WHERE upper(control_key) IN('PRODUCTION_ENABLED','LOGIN_ENABLED') AND control_value='1'").first();
  if (central?.n !== 2 || central?.keys_n !== 2) fail("PRINT_DISPATCH_LOCKED", 423);
  const enabled2 = await prep(db, "SELECT CASE WHEN " + active + " THEN 1 ELSE 0 END enabled").first();
  if (enabled2.enabled !== 1) fail("PRINT_DISPATCH_LOCKED", 423);
  if (!Array.isArray(p.stations) || p.stations.length < 1 || p.stations.length > 3 || new Set(p.stations).size !== p.stations.length || p.stations.some((s) => !stations.includes(s))) fail("INVALID_STATION");
  const a = JSON.stringify(p.stations);
  const result = await db.batch([
    prep(db, `UPDATE bnx_print_dispatch SET state='CLAIMED',claim_token=?,agent_id=?,claimed_at=CURRENT_TIMESTAMP
    WHERE job_id=(SELECT d.job_id FROM bnx_print_dispatch d JOIN bnx_live_print_jobs j ON j.id=d.job_id JOIN bnx_live_kots k ON k.id=j.doc_id
     JOIN bnx_live_orders o ON o.id=k.order_id WHERE d.state='READY' AND d.station IN (SELECT value FROM json_each(?))
     AND k.status NOT IN('CANCELLED','SERVED') AND o.status IN('OPEN','HELD','BILLED') ORDER BY d.created_at,d.job_id LIMIT 1)
    AND state='READY' AND NOT EXISTS(SELECT 1 FROM bnx_print_dispatch WHERE claim_token=?) AND (${active})`, t, agent, a, t),
    prep(db, `SELECT d.job_id,d.station,d.state,j.payload,o.table_id,t.table_name current_table
    FROM bnx_print_dispatch d JOIN bnx_live_print_jobs j ON j.id=d.job_id JOIN bnx_live_kots k ON k.id=j.doc_id
    JOIN bnx_live_orders o ON o.id=k.order_id JOIN bnx_pos_tables_v1152 t ON t.table_id=o.table_id
    WHERE d.claim_token=? AND d.agent_id=? AND d.state='CLAIMED' AND d.station IN(SELECT value FROM json_each(?)) AND (${active})`, t, agent, a)
  ]);
  const j = result[1].results[0];
  return { clientId: c, job: j ? { job_id: j.job_id, station: j.station, kind: "KOT", current_table: j.current_table, payload: JSON.parse(j.payload) } : null };
}
__name(dispatch, "dispatch");

// sales-upload.mjs
var E2 = /* @__PURE__ */ __name((code, status2 = 400) => {
  throw Object.assign(Error(code), { status: status2 });
}, "E");
var q2 = /* @__PURE__ */ __name((db, s, ...args) => db.prepare(s).bind(...args), "q");
var one2 = /* @__PURE__ */ __name((db, s, ...args) => q2(db, s, ...args).first(), "one");
var rows2 = /* @__PURE__ */ __name(async (db, s, ...args) => (await q2(db, s, ...args).all()).results, "rows");
var hex = /* @__PURE__ */ __name((x) => typeof x === "string" && /^[a-f0-9]{64}$/.test(x), "hex");
var enc = new TextEncoder();
var digest2 = /* @__PURE__ */ __name(async (x) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(JSON.stringify(x)))), (n) => n.toString(16).padStart(2, "0")).join(""), "digest");
var IDS = { BILL_MASTER: "BILL_ID", BILL_ITEMS: "BILL_ITEM_ID", PAYMENT_MASTER: "PAYMENT_ID" };
var enabled = "EXISTS(SELECT 1 FROM bnx_sales_upload_control WHERE k='INTAKE_ENABLED' AND v='1')";
var idOk = /* @__PURE__ */ __name((x) => typeof x === "string" && x.trim() === x && x.length > 0 && x.length <= 150 && !/[\u0000-\u001f\u007f]/.test(x), "idOk");
var money = /* @__PURE__ */ __name((x) => typeof x === "string" && /^-?\d{1,12}(\.\d{1,6})?$/.test(x), "money");
var date = /* @__PURE__ */ __name((x) => {
  if (typeof x !== "string") return false;
  if (/^[2-7]\d{4}(\.\d{1,12})?$/.test(x)) return Number(x) >= 36526 && Number(x) < 73051;
  const iso = x.match(/^(\d{4})-(\d{2})-(\d{2})$/), ind = x.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!iso && !ind) return false;
  const [y, m, d] = iso ? iso.slice(1).map(Number) : [Number(ind[3]), Number(ind[2]), Number(ind[1])];
  if (y < 2e3 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}, "date");
function rowCheck(r, sheet, ctx) {
  if (!r || typeof r !== "object" || Array.isArray(r) || Object.keys(r).length > 100 || Object.keys(r).some((k) => !/^[A-Z][A-Z0-9_]{0,63}$/.test(k) || typeof r[k] !== "string" || r[k].length > 4e3) || !idOk(r[IDS[sheet]]) || !idOk(r.BILL_ID)) E2("INVALID_SALES_ROW");
  if ((sheet !== "BILL_ITEMS" || Object.hasOwn(r, "CLIENT_ID")) && r.CLIENT_ID !== ctx.client) E2("WRONG_ROW_CLIENT", 403);
  if ((sheet !== "BILL_ITEMS" || Object.hasOwn(r, "LOCATION_ID")) && r.LOCATION_ID !== ctx.location) E2("WRONG_ROW_LOCATION", 403);
  if (sheet === "BILL_MASTER" && (!idOk(r.BILL_NUMBER) || !date(r.BILL_DATE) || !money(r.GRAND_TOTAL))) E2("INVALID_BILL_HEADER");
  if (sheet === "BILL_ITEMS" && (!idOk(r.ITEM_ID) || !money(r.QUANTITY) || !money(r.LINE_TOTAL))) E2("INVALID_BILL_ITEM");
  if (sheet === "PAYMENT_MASTER" && (!date(r.PAYMENT_DATE) || !money(r.AMOUNT) || !idOk(r.PAYMENT_MODE))) E2("INVALID_PAYMENT_ROW");
  return { source_id: r[IDS[sheet]], parent_bill_id: r.BILL_ID, payload_json: JSON.stringify(r) };
}
__name(rowCheck, "rowCheck");
async function existing(db, ctx, id2) {
  if (!hex(id2)) E2("INVALID_UPLOAD_ID");
  return one2(db, "SELECT * FROM bnx_sales_uploads WHERE id=? AND client_id=? AND location_id=?", id2, ctx.client, ctx.location);
}
__name(existing, "existing");
function status(u) {
  return { id: u.id, sheet: u.sheet, file_name: u.file_name, expected_rows: u.expected_rows, expected_chunks: u.expected_chunks, status: u.status, created_at: u.created_at, submitted_at: u.submitted_at, posted: false };
}
__name(status, "status");
async function salesUpload(db, ctx, action, p) {
  if (!["ADMIN", "OWNER", "ACCOUNTS"].includes(ctx.role)) E2("SALES_UPLOAD_ROLE_DENIED", 403);
  if (!["CL00010", "CL00011"].includes(ctx.client) || ctx.location !== "LOC00001") E2("SALES_UPLOAD_SCOPE_DENIED", 403);
  if (action === "GET_SALES_UPLOAD_STATUS") {
    const control = await one2(db, "SELECT v FROM bnx_sales_upload_control WHERE k='INTAKE_ENABLED'");
    return { enabled: control?.v === "1", jobs: (await rows2(db, "SELECT * FROM bnx_sales_uploads WHERE client_id=? AND location_id=? ORDER BY created_at DESC,id LIMIT 100", ctx.client, ctx.location)).map(status) };
  }
  if ((await one2(db, "SELECT v FROM bnx_sales_upload_control WHERE k='INTAKE_ENABLED'"))?.v !== "1") E2("SALES_UPLOAD_INTAKE_LOCKED", 423);
  if (action === "BEGIN_SALES_UPLOAD") {
    const { sheet, hashes, expected_rows, file_name } = p;
    if (!Object.hasOwn(IDS, sheet) || !Array.isArray(hashes) || hashes.length < 1 || hashes.length > 500 || !hashes.every(hex) || !Number.isSafeInteger(expected_rows) || expected_rows < 1 || expected_rows > 5e3 || expected_rows < hashes.length || expected_rows > 100 * hashes.length || typeof file_name !== "string" || file_name.length > 180 || !/^[^\u0000-\u001f/\\]+\.csv$/i.test(file_name)) E2("INVALID_UPLOAD_MANIFEST");
    const id2 = await digest2([ctx.client, ctx.location, sheet, expected_rows, hashes]);
    await db.batch([q2(db, `INSERT INTO bnx_sales_uploads(id,client_id,location_id,sheet,file_name,manifest,expected_rows,expected_chunks,actor,status) VALUES(?,?,?,?,?,?,?,?,?,CASE WHEN ${enabled} THEN 'RECEIVING' ELSE NULL END) ON CONFLICT(id) DO NOTHING`, id2, ctx.client, ctx.location, sheet, file_name, JSON.stringify(hashes), expected_rows, hashes.length, ctx.actor)]);
    const u2 = await existing(db, ctx, id2);
    if (!u2) E2("UPLOAD_BEGIN_FAILED", 409);
    return status(u2);
  }
  const u = await existing(db, ctx, p.id);
  if (!u) E2("UPLOAD_NOT_FOUND", 404);
  if (action === "PUT_SALES_UPLOAD_CHUNK") {
    const no = p.chunk_no, rs = p.rows, hashes = JSON.parse(u.manifest);
    if (!Number.isSafeInteger(no) || no < 0 || no >= hashes.length || !Array.isArray(rs) || rs.length < 1 || rs.length > 100 || enc.encode(JSON.stringify(rs)).length > 48e3) E2("INVALID_UPLOAD_CHUNK");
    const h = await digest2(rs);
    if (h !== hashes[no]) E2("UPLOAD_HASH_MISMATCH", 409);
    const prepared = rs.map((r) => rowCheck(r, u.sheet, ctx));
    if (new Set(prepared.map((r) => r.source_id)).size !== rs.length) E2("DUPLICATE_SOURCE_ID", 409);
    const old = await one2(db, "SELECT hash,row_count FROM bnx_sales_upload_chunks WHERE upload_id=? AND chunk_no=?", u.id, no);
    if (old) {
      if (old.hash !== h || old.row_count !== rs.length) E2("UPLOAD_CHUNK_CONFLICT", 409);
      return { accepted: true, replayed: true, chunk_no: no };
    }
    if (u.status !== "RECEIVING") E2("UPLOAD_ALREADY_SUBMITTED", 409);
    try {
      await db.batch([
        q2(db, `INSERT INTO bnx_sales_upload_chunks(upload_id,chunk_no,hash,row_count) VALUES(?,?,?,CASE WHEN ${enabled} AND EXISTS(SELECT 1 FROM bnx_sales_uploads WHERE id=? AND status='RECEIVING') THEN ? ELSE NULL END)`, u.id, no, h, u.id, rs.length),
        q2(db, `INSERT INTO bnx_sales_upload_rows(upload_id,source_id,parent_bill_id,payload_json) SELECT ?,json_extract(value,'$.source_id'),json_extract(value,'$.parent_bill_id'),json_extract(value,'$.payload_json') FROM json_each(?)`, u.id, JSON.stringify(prepared))
      ]);
    } catch {
      const retry = await one2(db, "SELECT hash,row_count FROM bnx_sales_upload_chunks WHERE upload_id=? AND chunk_no=?", u.id, no);
      if (retry?.hash === h && retry.row_count === rs.length) return { accepted: true, replayed: true, chunk_no: no };
      E2("CHUNK_REJECTED_DUPLICATE_OR_CONFLICT", 409);
    }
    return { accepted: true, replayed: false, chunk_no: no };
  }
  if (action === "FINISH_SALES_UPLOAD") {
    if (u.status === "RECEIVING") await db.batch([q2(db, `UPDATE bnx_sales_uploads SET status='PENDING_RECONCILIATION',submitted_at=CURRENT_TIMESTAMP WHERE id=? AND status='RECEIVING' AND ${enabled} AND expected_chunks=(SELECT COUNT(*) FROM bnx_sales_upload_chunks WHERE upload_id=?) AND expected_rows=(SELECT COALESCE(SUM(row_count),0) FROM bnx_sales_upload_chunks WHERE upload_id=?) AND expected_rows=(SELECT COUNT(*) FROM bnx_sales_upload_rows WHERE upload_id=?)`, u.id, u.id, u.id, u.id)]);
    const done = await existing(db, ctx, u.id);
    if (done?.status !== "PENDING_RECONCILIATION") E2("UPLOAD_INCOMPLETE", 409);
    return status(done);
  }
  E2("SALES_UPLOAD_ACTION_DENIED", 403);
}
__name(salesUpload, "salesUpload");

// worker.mjs
var VERSION = "BNX1270_AUTH_FETCH_FIX";
var branches = {
  CL00010: { expected: { BILL_MASTER: 14120, BILL_ITEMS: 57498, PAYMENT_MASTER: 12103 }, through: "2026-12-06" },
  CL00011: { expected: { BILL_MASTER: 18466, BILL_ITEMS: 54631, PAYMENT_MASTER: 5687 }, through: "2026-10-31" }
};
var enc2 = new TextEncoder();
var day = 864e5;
var excel0 = Date.UTC(1899, 11, 30);
var fail2 = /* @__PURE__ */ __name((code, status2 = 400) => {
  throw Object.assign(Error(code), { status: status2 });
}, "fail");
var all = /* @__PURE__ */ __name(async (db, sql, ...args) => (await db.prepare(sql).bind(...args).all()).results, "all");
var first = /* @__PURE__ */ __name(async (db, sql, ...args) => db.prepare(sql).bind(...args).first(), "first");
var clientOK = /* @__PURE__ */ __name((c) => {
  if (!Object.hasOwn(branches, c)) fail2("INVALID_CLIENT");
  return c;
}, "clientOK");
var int2 = /* @__PURE__ */ __name((x, def, min, max) => {
  if (x === void 0 || x === null) return def;
  if (!/^\d+$/.test(String(x)) || !Number.isSafeInteger(Number(x)) || Number(x) < min || Number(x) > max) fail2("INVALID_PAGINATION");
  return Number(x);
}, "int");
var object = /* @__PURE__ */ __name((x) => x && typeof x === "object" && !Array.isArray(x), "object");
var dateSerial = /* @__PURE__ */ __name((x) => {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) fail2("INVALID_DATE");
  const ms = Date.parse(x + "T00:00:00Z");
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== x || x < "2000-01-01" || x > "2099-12-31") fail2("INVALID_DATE");
  return (ms - excel0) / day;
}, "dateSerial");
var dates = /* @__PURE__ */ __name((p) => {
  const from = dateSerial(p.from_date ?? p.from), to = dateSerial(p.to_date ?? p.to);
  if (to < from || to - from > 366) fail2("INVALID_DATE_RANGE");
  return [from, to + 1];
}, "dates");
var b64 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0)), "b64");
var jsonPart = /* @__PURE__ */ __name((s) => JSON.parse(new TextDecoder().decode(b64(s))), "jsonPart");
var bearer = /* @__PURE__ */ __name((req) => req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1], "bearer");
async function machine(req, env) {
  const provided = bearer(req), key = env.STAGING_API_KEY;
  if (!provided || typeof key !== "string" || key.length < 32) return false;
  const [a, b] = await Promise.all([provided, key].map((s) => crypto.subtle.digest("SHA-256", enc2.encode(s))));
  let diff = 0;
  for (let i = 0; i < 32; i++) diff |= new Uint8Array(a)[i] ^ new Uint8Array(b)[i];
  return !diff;
}
__name(machine, "machine");
async function bounded(req, max = 8192) {
  if (!req.body || !req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) fail2("JSON_REQUIRED", 415);
  const r = req.body.getReader(), chunks = [];
  let n = 0;
  while (true) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) {
      await r.cancel();
      fail2("BODY_TOO_LARGE", 413);
    }
    chunks.push(value);
  }
  try {
    const j = JSON.parse(await new Blob(chunks).text());
    if (!object(j)) throw Error();
    return j;
  } catch {
    fail2("INVALID_JSON");
  }
}
__name(bounded, "bounded");
async function authGates(env) {
  const rows3 = await all(env.CENTRAL, "SELECT upper(control_key) k,control_value v FROM bnx_firebase_auth_control WHERE upper(control_key) IN ('PRODUCTION_ENABLED','LOGIN_ENABLED')");
  if (rows3.length !== 2 || rows3.filter((x) => x.k === "PRODUCTION_ENABLED" && String(x.v) === "0").length !== 1 || rows3.filter((x) => x.k === "LOGIN_ENABLED" && String(x.v) === "1").length !== 1) fail2("ERP_LOGIN_LOCKED", 423);
}
__name(authGates, "authGates");
async function branchLocked(env, client) {
  const g = await first(env[client], "SELECT (SELECT control_value FROM bnx_pos_control_v1152 WHERE control_key='PRODUCTION_ENABLED') production,(SELECT v FROM bnx_billing_control_v1157 WHERE k='BILLING_ENABLED') billing,(SELECT v FROM bnx_billing_control_v1157 WHERE k='ISOLATED_TEST_DB') isolated");
  if (!g || ["production", "billing", "isolated"].some((k) => String(g[k]) !== "0")) fail2("STAGING_GATE_MISMATCH", 423);
}
__name(branchLocked, "branchLocked");
var jwksURL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
var jwksCache = null;
async function google(fetcher, url, init = {}) {
  // Use a bound runtime fetch and avoid unsupported AbortSignal.timeout.
  // Never forward Firebase tokens or API keys across redirects.
  const r = await fetcher(url, { ...init, redirect: "manual" });
  if (!r.ok) fail2(r.status === 400 || r.status === 401 ? "FIREBASE_TOKEN_REJECTED" : "FIREBASE_UNAVAILABLE", r.status === 400 || r.status === 401 ? 401 : 503);
  return r;
}
__name(google, "google");
async function verifyFirebase(req, env, fetcher) {
  const token = bearer(req);
  if (!token || token.length > 8192 || !/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token)) fail2("LOGIN_REQUIRED", 401);
  const project = env.FIREBASE_PROJECT_ID, key = env.FIREBASE_WEB_API_KEY;
  if (!project || !key) fail2("FIREBASE_NOT_CONFIGURED", 503);
  let h, p, parts = token.split(".");
  try {
    h = jsonPart(parts[0]);
    p = jsonPart(parts[1]);
  } catch {
    fail2("INVALID_TOKEN", 401);
  }
  const now = Math.floor(Date.now() / 1e3);
  if (h.alg !== "RS256" || typeof h.kid !== "string" || p.aud !== project || p.iss !== "https://securetoken.google.com/" + project || typeof p.sub !== "string" || !p.sub || p.sub.length > 128 || p.email_verified !== true || typeof p.email !== "string" || ![p.iat, p.exp, p.auth_time].every(Number.isSafeInteger) || p.iat > now + 30 || p.auth_time > now + 30 || p.exp <= now || p.auth_time > p.iat) fail2("INVALID_TOKEN", 401);
  if (!jwksCache || jwksCache.until < Date.now() || !jwksCache.keys.some((k) => k.kid === h.kid)) {
    const r2 = await diagnosticStep("FIREBASE_JWKS_FETCH", () => google(fetcher, jwksURL));
    const j2 = await diagnosticStep("FIREBASE_JWKS_JSON", () => r2.json());
    if (!Array.isArray(j2.keys)) fail2("FIREBASE_UNAVAILABLE", 503);
    const maxAge = Number(r2.headers.get("cache-control")?.match(/max-age=(\d+)/)?.[1] ?? 0);
    jwksCache = { keys: j2.keys, until: Date.now() + Math.min(maxAge, 3600) * 1e3 };
  }
  const jwk = jwksCache.keys.find((k) => k.kid === h.kid && k.kty === "RSA");
  if (!jwk) fail2("INVALID_TOKEN", 401);
  try {
    const pub = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pub, b64(parts[2]), enc2.encode(parts[0] + "." + parts[1]))) fail2("INVALID_TOKEN", 401);
  } catch (e) {
    if (e.status) throw e;
    fail2("INVALID_TOKEN", 401);
  }
  const r = await diagnosticStep("FIREBASE_LOOKUP", () => google(fetcher, "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(key), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: token }) }));
  const j = await diagnosticStep("FIREBASE_LOOKUP_JSON", () => r.json()), u = j.users?.[0];
  if (j.users?.length !== 1 || u?.localId !== p.sub || u.disabled === true || u.emailVerified !== true || typeof u.email !== "string" || u.email.toLowerCase() !== p.email.toLowerCase() || !/^\d+$/.test(String(u.validSince ?? "")) || p.auth_time < Number(u.validSince)) fail2("FIREBASE_ACCOUNT_REJECTED", 401);
  return p;
}
__name(verifyFirebase, "verifyFirebase");
async function authorize(req, env, c, fetcher, allowPlatform = false) {
  await diagnosticStep("AUTH_CENTRAL_GATE", () => authGates(env));
  await diagnosticStep("AUTH_BRANCH_GATE", () => branchLocked(env, c));
  const p = await diagnosticStep("FIREBASE_VERIFY", () => verifyFirebase(req, env, fetcher));
  if (allowPlatform && env.MODE === "STAGING") {
    const platform = await diagnosticStep("PLATFORM_QUERY", () => all(env.CENTRAL, `SELECT u.user_id FROM bnx_firebase_users u JOIN bnx_firebase_platform_v1144 m ON m.user_id=u.user_id JOIN bnx_firebase_roles_v1144 r ON r.role_code=m.role JOIN bnx_auth_clients_v1124 c ON c.client_id=? WHERE u.firebase_uid=? AND u.status='ACTIVE' AND u.identity_verified=1 AND u.must_reset=0 AND m.role='SUPER_ADMIN' AND m.approved=1 AND m.enabled=1 AND r.enabled=1 AND r.role_scope='PLATFORM' AND c.status='ACTIVE'`, c, p.sub));
    if (platform.length === 1) return platform[0].user_id;
  }
  const rows3 = await diagnosticStep("MEMBERSHIP_QUERY", () => all(env.CENTRAL, `SELECT u.user_id,s.otp_required,m.login_type FROM bnx_firebase_users u
 JOIN bnx_firebase_members_v1144 m ON m.user_id=u.user_id
 JOIN bnx_firebase_roles_v1144 r ON r.role_code=m.role
 JOIN bnx_auth_clients_v1124 c ON c.client_id=m.client_id
 JOIN bnx_member_security_v1146 s ON s.user_id=m.user_id AND s.client_id=m.client_id AND s.role_code=m.role
 WHERE u.firebase_uid=? AND m.client_id=? AND u.status='ACTIVE' AND u.identity_verified=1 AND u.must_reset=0
 AND m.approved=1 AND m.enabled=1 AND m.login_type IN ('PASSWORD','PASSWORD+OTP') AND m.role='ADMIN' AND r.enabled=1 AND r.role_scope='CLIENT' AND c.status='ACTIVE'
 AND s.approved=1 AND s.account_locked=0 AND s.license_verified=1 AND s.web_access=1
 AND date(s.license_expires_at)>=date('now','+5 hours','+30 minutes')`, p.sub, c));
  if (rows3.length !== 1 || ![0, 1, "0", "1"].includes(rows3[0].otp_required) || (Number(rows3[0].otp_required) === 1 || rows3[0].login_type === "PASSWORD+OTP") && !p.firebase?.sign_in_second_factor) fail2("ERP_MEMBERSHIP_NOT_APPROVED", 403);
  return rows3[0].user_id;
}
__name(authorize, "authorize");
async function liveAuthorize(req, env, c, fetcher, role) {
  if (env.MODE !== "PRODUCTION" || env.LIVE_RELEASE_APPROVED !== "1") fail2("DIRECT_LIVE_RELEASE_LOCKED", 423);
  const gates = await all(env.CENTRAL, "SELECT upper(control_key) k,control_value v FROM bnx_firebase_auth_control WHERE upper(control_key) IN ('PRODUCTION_ENABLED','LOGIN_ENABLED')");
  if (gates.length !== 2 || !["PRODUCTION_ENABLED", "LOGIN_ENABLED"].every((k) => gates.some((g) => g.k === k && String(g.v) === "1"))) fail2("ERP_LOGIN_LOCKED", 423);
  const p = await verifyFirebase(req, env, fetcher);
  const permitted = ["ADMIN", "OWNER", "MANAGER", "CASHIER", "STEWARD", "CHEF", "STORE", "ACCOUNTS"];
  const members = await all(env.CENTRAL, `SELECT u.user_id,m.role,m.login_type,s.otp_required FROM bnx_firebase_users u
 JOIN bnx_firebase_members_v1144 m ON m.user_id=u.user_id
 JOIN bnx_firebase_roles_v1144 r ON r.role_code=m.role
 JOIN bnx_auth_clients_v1124 c ON c.client_id=m.client_id
 JOIN bnx_member_security_v1146 s ON s.user_id=m.user_id AND s.client_id=m.client_id AND s.role_code=m.role
 WHERE u.firebase_uid=? AND m.client_id=? AND u.status='ACTIVE' AND u.identity_verified=1 AND u.must_reset=0
 AND m.approved=1 AND m.enabled=1 AND m.login_type IN ('PASSWORD','PASSWORD+OTP') AND r.enabled=1 AND r.role_scope='CLIENT' AND c.status='ACTIVE'
 AND s.approved=1 AND s.account_locked=0 AND s.license_verified=1 AND s.web_access=1
 AND date(s.license_expires_at)>=date('now','+5 hours','+30 minutes')`, p.sub, c);
  const matches = members.filter((m) => permitted.includes(m.role) && (!role || role === m.role) && [0, 1, "0", "1"].includes(m.otp_required) && (!(Number(m.otp_required) === 1 || m.login_type === "PASSWORD+OTP") || p.firebase?.sign_in_second_factor));
  if (matches.length !== 1) fail2("ERP_MEMBERSHIP_OR_ROLE_NOT_APPROVED", 403);
  return { actor: matches[0].user_id, role: matches[0].role, client: c };
}
__name(liveAuthorize, "liveAuthorize");
async function archiveStatus(db, c) {
  const exists = await first(db, "SELECT name FROM sqlite_master WHERE type='table' AND name='bnx_history_archive_v1162'");
  if (!exists) return { scope: "ARCHIVE_ONLY", initialized: false, expected: branches[c].expected, counts: {}, countMatched: false, snapshotThrough: branches[c].through };
  const results = await all(db, "SELECT source_sheet,COUNT(*) total FROM bnx_history_archive_v1162 GROUP BY source_sheet");
  const counts = Object.fromEntries(results.map((r) => [r.source_sheet, r.total]));
  return { scope: "ARCHIVE_ONLY", initialized: true, expected: branches[c].expected, counts, countMatched: results.length === 3 && Object.entries(branches[c].expected).every(([k, v]) => counts[k] === v), snapshotThrough: branches[c].through, reconciled: false };
}
__name(archiveStatus, "archiveStatus");
var billDate = "CAST(json_extract(payload_json,'$.BILL_DATE') AS REAL)";
var isoDate = "date('1899-12-30','+'||CAST(" + billDate + " AS INTEGER)||' days')";
var billWhere = "source_sheet='BILL_MASTER' AND row_id BETWEEN 1000000 AND 1999999 AND json_extract(payload_json,'$.CLIENT_ID')=? AND json_extract(payload_json,'$.LOCATION_ID')=? AND " + billDate + ">=? AND " + billDate + "<?";
var jt = /* @__PURE__ */ __name((k) => "json_extract(payload_json,'$." + k + "')", "jt");
function paise(k) {
  const v = "trim(CAST(" + jt(k) + " AS TEXT))";
  return `CASE WHEN ${v} GLOB '*[0-9]*' AND ${v} NOT GLOB '*[^0-9.-]*' AND length(${v})-length(replace(${v},'.',''))<=1 AND length(substr(${v},2))-length(replace(substr(${v},2),'-',''))=0 AND abs(CAST(${v} AS REAL))<=10000000000 THEN CAST(round(CAST(${v} AS REAL)*100) AS INTEGER) ELSE NULL END`;
}
__name(paise, "paise");
async function history(db, c, loc, p) {
  const st = await archiveStatus(db, c);
  if (!st.initialized) fail2("ARCHIVE_NOT_INITIALIZED", 409);
  const [a, b] = dates(p), limit2 = int2(p.limit, 100, 1, 100), offset2 = int2(p.offset, 0, 0, 5e4);
  const rows3 = await all(db, `SELECT ${isoDate} BILL_DATE,${jt("BILL_ID")} BILL_ID,${jt("BILL_NUMBER")} BILL_NUMBER,${jt("BILL_STATUS")} BILL_STATUS,${jt("PAYMENT_STATUS")} PAYMENT_STATUS,${paise("GRAND_TOTAL")} GRAND_TOTAL_PAISE FROM bnx_history_archive_v1162 WHERE ${billWhere} ORDER BY ${billDate} DESC,row_id DESC LIMIT ? OFFSET ?`, c, loc, a, b, limit2 + 1, offset2);
  return { ...st, locationScope: loc, reconciled: false, bills: rows3.slice(0, limit2).map((r) => ({ ...r, GRAND_TOTAL: r.GRAND_TOTAL_PAISE === null ? null : (r.GRAND_TOTAL_PAISE / 100).toFixed(2) })), hasMore: rows3.length > limit2, offset: offset2, limit: limit2 };
}
__name(history, "history");
async function headerReport(db, c, loc, p) {
  const st = await archiveStatus(db, c);
  if (!st.initialized) fail2("ARCHIVE_NOT_INITIALIZED", 409);
  const [a, b] = dates(p);
  const rows3 = await all(db, `WITH h AS (SELECT ${isoDate} date,${jt("BILL_STATUS")} status,${paise("GRAND_TOTAL")} amount,${paise("TAX_AMOUNT")} tax FROM bnx_history_archive_v1162 WHERE ${billWhere}) SELECT date,status,COUNT(*) bills,SUM(amount) total_paise,COUNT(*)-COUNT(amount) invalid_total_rows,SUM(tax) tax_paise,COUNT(*)-COUNT(tax) invalid_tax_rows FROM h GROUP BY date,status ORDER BY date,status`, c, loc, a, b);
  return { ...st, locationScope: loc, reconciled: false, rows: rows3, warning: "Archived header totals only, grouped by status. Not live DSR or payment reconciliation. Blank/invalid money excluded and counted; rows without this location excluded." };
}
__name(headerReport, "headerReport");
async function catalog(db, c) {
  const items = await all(db, "SELECT m.item_id,m.item_name,m.selling_rate_paise,m.item_group_id,m.category_id,CASE WHEN EXISTS(SELECT 1 FROM bnx_item_rate_review r WHERE r.client_id=m.client_id AND r.item_id=m.item_id) OR m.selling_rate_paise IS NULL OR m.selling_rate_paise<=0 THEN 1 ELSE 0 END rate_review FROM bnx_item_master m WHERE m.client_id=? AND m.is_active=1 ORDER BY m.item_id LIMIT 5001", c);
  const categories = await all(db, "SELECT COALESCE(json_extract(payload_json,'$.CATEGORY_ID'),json_extract(payload_json,'$.category_id'),json_extract(payload_json,'$.CAT_ID'),json_extract(payload_json,'$.Category ID'),natural_key) category_id,COALESCE(json_extract(payload_json,'$.CATEGORY_NAME'),json_extract(payload_json,'$.category_name'),json_extract(payload_json,'$.CAT_NAME'),json_extract(payload_json,'$.Category Name')) category_name FROM bnx_master_stage_v1105 WHERE client_id=? AND sheet_name='CATEGORY_MASTER' ORDER BY source_row LIMIT 1001", c);
  const tables = await all(db, "SELECT table_id,table_name,enabled FROM bnx_pos_tables_v1152 ORDER BY table_id LIMIT 1001");
  if (items.length > 5e3 || categories.length > 1e3 || tables.length > 1e3) fail2("CATALOGUE_LIMIT", 503);
  return { scope: "D1_CONFIGURATION_ONLY", items, categories, tables, liveOccupancy: false, ratesApprovedForLive: false };
}
__name(catalog, "catalog");
async function diagnosticStep(stage, fn) {
  try { return await fn(); } catch (e) {
    if (e.status) throw e;
    console.error("BNX1270_STAGE_FAILED", stage, e.name || "Error");
    fail2(stage + "_FAILED", 503);
  }
}
function createWorker(fetcher = (...args) => globalThis.fetch(...args)) {
  return { async fetch(req, env) {
    const origin = req.headers.get("Origin"), allowed = String(env.WEBSITE_ORIGINS || "").split(",").map((x) => x.trim());
    const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Vary": "Origin" };
    if (origin && allowed.includes(origin)) Object.assign(headers, { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type" });
    const resp = /* @__PURE__ */ __name((x, status2 = 200) => Response.json(x, { status: status2, headers }), "resp");
    try {
      if (origin && !allowed.includes(origin)) fail2("ORIGIN_NOT_ALLOWED", 403);
      const u = new URL(req.url), path = u.pathname;
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
      if (req.method === "GET" && (path === "/health" || path === "/api/health")) return resp({ success: true, version: VERSION, mode: env.MODE, directD1: true, production_enabled: false, gatewayWritesEnabled: false, configuredForProduction: env.MODE === "PRODUCTION" && env.LIVE_RELEASE_APPROVED === "1", writesRequireBranchGates: true, reportScope: "ARCHIVE_AND_NEW_LIVE_SEPARATE" });
      if (path === "/api/v2/print-agent" && req.method === "POST") {
        return resp({ success: true, data: await dispatch(req, env, await bounded(req, 4096)) });
      }
      if (path === "/api/sales-upload" && req.method === "POST") {
        const j2 = await bounded(req, 65536), c2 = clientOK(j2.clientId);
        if (!env[c2] || j2.locationId !== "LOC00001" || !object(j2.payload) || typeof j2.action !== "string") fail2("INVALID_LOCATION_OR_PAYLOAD");
        let ctx;
        if (env.MODE === "STAGING") ctx = { actor: await authorize(req, env, c2, fetcher), role: "ADMIN", client: c2, location: j2.locationId };
        else ctx = { ...await liveAuthorize(req, env, c2, fetcher, j2.role), location: j2.locationId };
        if (!["ADMIN", "OWNER", "ACCOUNTS"].includes(ctx.role)) fail2("SALES_UPLOAD_ROLE_DENIED", 403);
        if (env.SALES_UPLOAD_APPROVED !== "1") {
          if (j2.action === "GET_SALES_UPLOAD_STATUS") return resp({ success: true, data: { enabled: false, jobs: [] } });
          fail2("SALES_UPLOAD_INTAKE_LOCKED", 423);
        }
        return resp({ success: true, data: await salesUpload(env[c2], ctx, j2.action, j2.payload) });
      }
      if (path === "/api/v2" && req.method === "POST") {
        const j2 = await bounded(req, 65536), c2 = j2.clientId;
        if (typeof c2 !== "string" || !/^CL\d{5}$/.test(c2) || !String(env.DIRECT_CLIENT_BINDINGS || "CL00010,CL00011").split(",").includes(c2) || !env[c2]) fail2("INVALID_CLIENT");
        if (j2.locationId !== "LOC00001" || !object(j2.payload) || typeof j2.action !== "string") fail2("INVALID_LOCATION_OR_PAYLOAD");
        const ctx = await liveAuthorize(req, env, c2, fetcher, j2.role);
        let data2;
        if (["GET_ARCHIVE_STATUS", "GET_HISTORY_BILLS", "GET_ARCHIVE_DSR_RANGE"].includes(j2.action)) {
          if (!["ADMIN", "OWNER", "MANAGER", "ACCOUNTS"].includes(ctx.role) || !Object.hasOwn(branches, c2)) fail2("ARCHIVE_ACCESS_NOT_CONFIGURED", 403);
          await liveAction(env[c2], ctx, "GET_LIVE_BOOTSTRAP", {});
          data2 = j2.action === "GET_ARCHIVE_STATUS" ? await archiveStatus(env[c2], c2) : j2.action === "GET_HISTORY_BILLS" ? await history(env[c2], c2, j2.locationId, j2.payload) : await headerReport(env[c2], c2, j2.locationId, j2.payload);
        } else data2 = await liveAction(env[c2], ctx, j2.action, j2.payload);
        return resp({ success: true, action: j2.action, clientId: c2, locationId: j2.locationId, data: data2 });
      }
      if (env.MODE !== "STAGING") fail2("STAGING_REQUIRED", 503);
      if (path.startsWith("/v1/")) {
        if (origin || !await machine(req, env)) fail2("MACHINE_AUTH_REQUIRED", 401);
        if (req.method !== "GET") fail2("READ_ONLY", 405);
        if (path === "/v1/connections") {
          const connections = {};
          for (const k of ["CENTRAL", "CL00010", "CL00011"]) connections[k] = (await first(env[k], "SELECT 1 ok")).ok === 1;
          return resp({ success: true, connections });
        }
        const c2 = clientOK(u.searchParams.get("client")), db = env[c2];
        if (path === "/v1/archive-status") return resp({ success: true, client: c2, ...await archiveStatus(db, c2) });
        if (path === "/v1/history-summary") {
          const exists = await first(db, "SELECT name FROM sqlite_master WHERE type='table' AND name='bnx_history_stage_v1117'");
          return resp({ client: c2, scope: "LEGACY_STAGE", initialized: !!exists, counts: exists ? await all(db, "SELECT source_sheet,COUNT(*) total FROM bnx_history_stage_v1117 GROUP BY source_sheet ORDER BY source_sheet") : [] });
        }
        if (path === "/v1/items") {
          const limit2 = int2(u.searchParams.get("limit"), 50, 1, 100), after = u.searchParams.get("after") || "";
          if (after.length > 200) fail2("INVALID_CURSOR");
          const rows3 = await all(db, "SELECT item_id,item_name,selling_rate_paise,is_active,item_group_id,category_id FROM bnx_item_master WHERE client_id=? AND item_id>? ORDER BY item_id LIMIT ?", c2, after, limit2);
          return resp({ client: c2, mode: "STAGING", rates_verified_for_live: false, items: rows3, next_cursor: rows3.at(-1)?.item_id ?? null });
        }
        fail2("LEGACY_ROUTE_NOT_AVAILABLE", 404);
      }
      if (req.method === "GET" && path === "/api/v1/bootstrap") {
        const c2 = clientOK(u.searchParams.get("client_id"));
        await diagnosticStep("CENTRAL_GATE", () => authGates(env));
        await diagnosticStep("BRANCH_GATE", () => branchLocked(env, c2));
        await diagnosticStep("AUTHORIZATION", () => authorize(req, env, c2, fetcher, true));
        const catalogue = await diagnosticStep("CATALOGUE_QUERY", () => catalog(env[c2], c2));
        const archive = await diagnosticStep("ARCHIVE_QUERY", () => archiveStatus(env[c2], c2));
        return resp({ success: true, clientId: c2, locationId: "LOC00001", mode: "STAGING", data: { ...catalogue, archive } });
      }
      if (req.method === "GET" && path === "/api/v1/print-settings") fail2("LIVE_PRINTING_NOT_ACTIVATED", 423);
      if (path !== "/api" || req.method !== "POST") fail2("NOT_FOUND", 404);
      const j = await bounded(req), c = clientOK(j.clientId);
      if (j.locationId !== "LOC00001" || !object(j.payload)) fail2("INVALID_LOCATION_OR_PAYLOAD");
      const action = j.action, p = j.payload;
      if (["GET_TABLE_FLOOR", "GET_PENDING_KOT", "GET_DSR_RANGE"].includes(action)) fail2("LIVE_OPERATIONS_NOT_ACTIVATED", 423);
      if (typeof action !== "string" || !["GET_HISTORY_BILLS", "GET_ARCHIVE_DSR_RANGE", "GET_ARCHIVE_STATUS", "GET_D1_CATALOGUE"].includes(action)) fail2("ACTION_NOT_ENABLED", 423);
      await authorize(req, env, c, fetcher);
      let data;
      switch (action) {
        case "GET_HISTORY_BILLS":
          data = await history(env[c], c, j.locationId, p);
          break;
        case "GET_ARCHIVE_DSR_RANGE":
          data = await headerReport(env[c], c, j.locationId, p);
          break;
        case "GET_ARCHIVE_STATUS":
          data = await archiveStatus(env[c], c);
          break;
        case "GET_D1_CATALOGUE":
          data = await catalog(env[c], c);
          break;
      }
      return resp({ success: true, action, clientId: c, locationId: j.locationId, data });
    } catch (e) {
      return resp({ success: false, error: e.status ? e.message : "D1_OPERATION_FAILED" }, e.status || 503);
    }
  } };
}
__name(createWorker, "createWorker");
var worker_default = createWorker();
export {
  createWorker,
  worker_default as default
};

