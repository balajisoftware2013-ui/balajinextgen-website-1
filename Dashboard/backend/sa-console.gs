/* ═══ SUPER ADMIN CONSOLE (2026-12-03) — one inbox + module switches; works with the Super Admin tools already in zz_FINAL_ROUTER.gs ═══
   Inbox (USER_SECURITY_MASTER_DB):  CONTACT (website enquiries) · DEMO_REGISTER (demo requests) · PARTTIME_APPLICATION (job applications)
                                     SUPPORT_MESSAGES (messages clients send from their ERP — created on first use)
   Modules (BALAJI_ERP_MASTER_CONTROL_SYSTEM): FEATURE_CONTROL_MASTER — YES / NO per client and module.
   Actions
     super admin : SA_INBOX_LIST · SA_INBOX_SET (status) · SA_INBOX_REPLY · SA_FEATURES_GET · SA_FEATURES_SAVE
     any login   : SUPPORT_MSG_SEND · SUPPORT_MSG_MY · CLIENT_FEATURES_GET                                                */
var BNX_SA_INBOX_TABS = [
  { tab: 'CONTACT', kind: 'ENQUIRY', label: 'Website enquiry' },
  { tab: 'DEMO_REGISTER', kind: 'DEMO', label: 'Demo request' },
  { tab: 'PARTTIME_APPLICATION', kind: 'JOB', label: 'Job application' },
  { tab: 'SUPPORT_MESSAGES', kind: 'CLIENT', label: 'Client message' }
];
var BNX_SUPPORT_H = ['MSG_ID', 'CLIENT_ID', 'COMPANY_NAME', 'USER_ID', 'USER_NAME', 'ROLE', 'PHONE', 'PAGE', 'MESSAGE', 'STATUS', 'CREATED_AT', 'REPLY', 'REPLIED_BY', 'REPLIED_AT'];
var BNX_FEATURE_KEYS = ['INVENTORY', 'PURCHASE', 'SALES', 'CRM', 'HR', 'FINANCE', 'WAREHOUSE', 'PRODUCTION', 'RESTAURANT', 'AI_ANALYTICS', 'BAR', 'KITCHEN', 'WHATSAPP', 'ONLINE_ORDERS', 'GST'];
var BNX_STATUS_RE = /^(NEW|SEEN|READ|OPEN|DONE|CLOSED|REPLIED|CONTACTED|IN_PROGRESS|PENDING|REJECTED|SHORTLISTED|HIRED|SPAM)$/i;

function bnxSaConsole_(session, action, p) {
  p = p || {};
  var isSa = typeof bnxAdmIsSuper_ === 'function' ? bnxAdmIsSuper_(session) : /SUPER_ADMIN|DEVELOPER/i.test(String(session.ROLE || ''));
  try {
    switch (action) {
      case 'SUPPORT_MSG_SEND': return bnxSupportSend_(session, p);
      case 'SUPPORT_MSG_MY': return bnxSupportMy_(session);
      case 'CLIENT_FEATURES_GET': return { success: true, data: bnxFeaturesFor_(String(session.CLIENT_ID || '')) };
    }
    if (!isSa) return { success: false, error: 'Super Admin only' };
    switch (action) {
      case 'SA_INBOX_LIST': return bnxSaInboxList_(p);
      case 'SA_INBOX_SET': return bnxSaInboxSet_(session, p, false);
      case 'SA_INBOX_REPLY': return bnxSaInboxSet_(session, p, true);
      case 'SA_FEATURES_GET': return bnxSaFeaturesGet_();
      case 'SA_FEATURES_SAVE': return bnxSaFeaturesSave_(session, p);
    }
    return { success: false, error: 'Unknown action' };
  } catch (e) {
    return { success: false, error: String(e && e.message || e) };
  }
}

/* ───────── inbox ───────── */
function bnxSaSec_() { return SpreadsheetApp.openById(CLIENT_MASTER_DB_ID); }
function bnxSupportSheet_() {
  var ss = bnxSaSec_(), sh = ss.getSheetByName('SUPPORT_MESSAGES');
  if (!sh) { sh = ss.insertSheet('SUPPORT_MESSAGES'); sh.getRange(1, 1, 1, BNX_SUPPORT_H.length).setValues([BNX_SUPPORT_H]); sh.setFrozenRows(1); }
  return sh;
}
function bnxSaIso_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return v.toISOString();
  var t = String(v == null ? '' : v).trim(); if (!t) return '';
  var m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?/i);
  if (m) { var h = Number(m[4] || 0); if (m[7]) { h = h % 12; if (/pm/i.test(m[7])) h += 12; }
    var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], h, +(m[5] || 0), +(m[6] || 0)) - 330 * 60000); return isNaN(d.getTime()) ? '' : d.toISOString(); }
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) { var d2 = new Date(t); return isNaN(d2.getTime()) ? '' : d2.toISOString(); }
  return '';
}
/* website forms did not always write in header order — read each value by what it looks like */
function bnxSaNorm_(row, h, def) {
  var o = { fields: {} }, used = {}, i;
  h.forEach(function (k, j) { if (k) o.fields[k] = row[j] instanceof Date ? row[j].toISOString() : String(row[j] == null ? '' : row[j]); });
  for (i = 0; i < row.length; i++) {
    var v = row[i], t = v instanceof Date ? '' : String(v == null ? '' : v).trim();
    if (!o.id && /^(LEAD|DEMO|APP|JOB|MSG|ENQ)[-_][A-Z0-9]+$/i.test(t)) { o.id = t; used[i] = 1; continue; }
    if (!o.date && (v instanceof Date || /^\d{4}-\d{2}-\d{2}T/.test(t) || /^\d{1,2}\/\d{1,2}\/\d{4}/.test(t))) { o.date = bnxSaIso_(v); used[i] = 1; continue; }
    if (!o.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) { o.email = t; used[i] = 1; continue; }
    if (!o.mobile && /^\+?\d[\d\s-]{8,14}$/.test(t.replace(/\.0$/, ''))) { o.mobile = t.replace(/\.0$/, '').replace(/\D/g, '').slice(-10); used[i] = 1; continue; }
    if (!o.status && BNX_STATUS_RE.test(t)) { o.status = t.toUpperCase(); o.statusCol = i; used[i] = 1; continue; }
  }
  var hv = function (names) { for (var q = 0; q < names.length; q++) { var j = h.indexOf(names[q]); if (j >= 0 && !used[j]) { var t = String(row[j] == null ? '' : row[j]).trim(); if (t) return { j: j, t: t }; } } return null; };
  var NAME_RE = /^[A-Za-z][A-Za-z .']{1,40}$/, rest = [];
  for (i = 0; i < row.length; i++) { if (used[i]) continue; var s0 = row[i] instanceof Date ? '' : String(row[i] == null ? '' : row[i]).trim();
    if (s0 && !/^[A-Z][A-Z_]*$/.test(s0) && !/^[\d\s+().-]+$/.test(s0)) rest.push({ j: i, t: s0 }); }
  var nh = hv(['NAME', 'FULL_NAME', 'USER_NAME', 'CONTACT_NAME']);
  var nameCell = nh && NAME_RE.test(nh.t) && /\s/.test(nh.t) ? nh : rest.filter(function (x) { return NAME_RE.test(x.t) && /\s/.test(x.t); })[0] || (nh && NAME_RE.test(nh.t) ? nh : null) || rest.filter(function (x) { return NAME_RE.test(x.t) && x.t.length < 25; })[0] || null;
  if (nameCell) { o.name = nameCell.t; used[nameCell.j] = 1; }
  rest = rest.filter(function (x) { return !used[x.j]; });
  var longest = rest.slice().sort(function (x, y) { return y.t.length - x.t.length; })[0];
  var mh = hv(['MESSAGE', 'INTRODUCTION']);
  var textCell = mh && (!longest || mh.t.length >= longest.t.length || longest.t.length < 40) ? mh : longest;
  if (textCell) { o.text = textCell.t; used[textCell.j] = 1; }
  var ch = hv(['COMPANY', 'COMPANY_NAME', 'CURRENT_WORKPLACE']);
  if (ch && ch.t !== o.name && ch.t !== o.text) { o.company = ch.t; used[ch.j] = 1; }
  o.extra = rest.filter(function (x) { return !used[x.j] && x.t.length > 2 && x.t.length < 80 && !/^\d+(\.0)?$/.test(x.t); }).map(function (x) { return x.t; }).slice(0, 3).join(' · ');
  if (def.kind === 'JOB') o.extra = ['QUALIFICATION', 'SKILL', 'AREA', 'EXPERIENCE', 'ROLES_APPLIED', 'AVAILABILITY', 'WORK_TIME'].map(function (k) { return o.fields[k] ? k.toLowerCase().replace(/_/g, ' ') + ': ' + o.fields[k] : ''; }).filter(String).join(' · ');
  if (def.kind === 'DEMO') o.extra = ['INDUSTRY', 'BUSINESS_SIZE'].map(function (k) { return o.fields[k] || ''; }).filter(String).join(' · ');
  if (def.kind === 'CLIENT') { o.extra = ''; o.clientId = o.fields.CLIENT_ID || ''; o.company = o.fields.COMPANY_NAME || o.company; o.name = o.fields.USER_NAME || o.name; o.reply = o.fields.REPLY || ''; o.page = o.fields.PAGE || ''; o.id = o.fields.MSG_ID || o.id; }
  if (!o.status) { var sc = h.indexOf('STATUS'); o.status = sc >= 0 && String(row[sc] || '').trim() ? String(row[sc]).trim().toUpperCase() : 'NEW'; }
  delete o.fields.RESUME_FILE;
  return o;
}
function bnxSaSig_(o) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [o.id, o.date, o.email, o.mobile, o.name].join('|'))).slice(0, 10); }
function bnxSaInboxList_(p) {
  var ss = bnxSaSec_(), out = [], counts = {}, lim = Math.min(Number(p.limit) || 300, 1000);
  BNX_SA_INBOX_TABS.forEach(function (def) {
    var sh = def.kind === 'CLIENT' ? bnxSupportSheet_() : ss.getSheetByName(def.tab); if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getDataRange().getValues(), h = v[0].map(function (x) { return String(x || '').trim().toUpperCase(); });
    for (var r = v.length - 1; r >= 1; r--) {
      var row = v[r], txt = row.map(function (x) { return String(x == null ? '' : x).trim().toUpperCase(); });
      if (!txt.join('')) continue;
      if (txt.join('|') === h.join('|')) continue;                 /* a copied header row */
      var o = bnxSaNorm_(row, h, def);
      o.kind = def.kind; o.label = def.label; o.tab = def.tab; o.row = r + 1; o.key = def.tab + '|' + (r + 1) + '|' + bnxSaSig_(o);
      delete o.statusCol;
      counts[def.kind] = counts[def.kind] || { total: 0, open: 0 }; counts[def.kind].total++;
      if (/^(NEW|OPEN|PENDING|SEEN|READ)$/.test(o.status)) counts[def.kind].open++;
      out.push(o);
    }
  });
  out.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  return { success: true, data: { items: out.slice(0, lim), counts: counts, newest: out[0] ? out[0].date : '', at: new Date().toISOString() } };
}
function bnxSaInboxSet_(session, p, reply) {
  var m = String(p.key || '').match(/^([A-Z_]+)\|(\d+)\|([A-Za-z0-9_-]+)$/); if (!m) return { success: false, error: 'item key required' };
  var def = BNX_SA_INBOX_TABS.filter(function (d) { return d.tab === m[1]; })[0]; if (!def) return { success: false, error: 'unknown inbox' };
  var st = String(p.status || (reply ? 'REPLIED' : '')).toUpperCase(); if (st && !BNX_STATUS_RE.test(st)) return { success: false, error: 'status not allowed' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = def.kind === 'CLIENT' ? bnxSupportSheet_() : bnxSaSec_().getSheetByName(def.tab), r = Number(m[2]);
    if (!sh || r < 2 || r > sh.getLastRow()) return { success: false, error: 'item not found — refresh' };
    var w = sh.getLastColumn(), h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x || '').trim().toUpperCase(); }), row = sh.getRange(r, 1, 1, w).getValues()[0];
    var o = bnxSaNorm_(row, h, def);
    if (bnxSaSig_(o) !== m[3]) return { success: false, error: 'this list is out of date — refresh' };
    if (st) { var c = o.statusCol != null ? o.statusCol : h.indexOf('STATUS'); if (c < 0) { c = w; sh.getRange(1, c + 1).setValue('STATUS'); } sh.getRange(r, c + 1).setValue(st); }
    if (reply) {
      if (def.kind !== 'CLIENT') return { success: false, error: 'reply works for client messages — call / WhatsApp the others' };
      var put = function (k, v) { var j = h.indexOf(k); if (j >= 0) sh.getRange(r, j + 1).setValue(v); };
      put('REPLY', String(p.reply || '').slice(0, 2000)); put('REPLIED_BY', String(session.FULL_NAME || session.USER_ID || '')); put('REPLIED_AT', new Date());
    }
    if (typeof bnxAdmAudit_ === 'function') bnxAdmAudit_(session, reply ? 'INBOX_REPLY' : 'INBOX_STATUS', def.tab + ':' + r, st);
    return { success: true, data: { key: p.key, status: st } };
  } finally { lock.releaseLock(); }
}

/* ───────── client → super admin messages ───────── */
function bnxSupportSend_(session, p) {
  var msg = String(p.message || '').trim(); if (msg.length < 3) return { success: false, error: 'Type your message' };
  var cid = String(session.CLIENT_ID || ''), c = CacheService.getScriptCache(), k = 'supmsg_' + cid + '_' + session.USER_ID;
  var n = Number(c.get(k) || 0); if (n >= 10) return { success: false, error: 'Too many messages — please wait a few minutes' }; c.put(k, String(n + 1), 600);
  var name = ''; try { var cl = (bnxAdmClients_(session, {}).clients || []).filter(function (x) { return x.CLIENT_ID === cid; })[0]; name = cl ? cl.COMPANY_NAME : ''; } catch (e) {}
  var id = 'MSG-' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);
  var rec = { MSG_ID: id, CLIENT_ID: cid, COMPANY_NAME: name, USER_ID: String(session.USER_ID || ''), USER_NAME: String(session.FULL_NAME || ''), ROLE: String(session.ROLE || ''),
    PHONE: String(p.phone || '').replace(/\D/g, '').slice(-10), PAGE: String(p.page || '').slice(0, 80), MESSAGE: msg.slice(0, 2000), STATUS: 'NEW', CREATED_AT: new Date() };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var sh = bnxSupportSheet_(), h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (x) { return String(x || '').trim().toUpperCase(); });
    sh.appendRow(h.map(function (x) { return rec[x] === undefined ? '' : rec[x]; })); } finally { lock.releaseLock(); }
  return { success: true, data: { id: id } };
}
function bnxSupportMy_(session) {
  var sh = bnxSupportSheet_(), v = sh.getDataRange().getValues(), h = v[0].map(function (x) { return String(x || '').trim().toUpperCase(); }), out = [], cid = String(session.CLIENT_ID || '');
  for (var r = v.length - 1; r >= 1 && out.length < 30; r--) {
    if (String(v[r][h.indexOf('CLIENT_ID')]) !== cid) continue;
    var o = {}; ['MSG_ID', 'USER_NAME', 'MESSAGE', 'STATUS', 'CREATED_AT', 'REPLY', 'REPLIED_AT'].forEach(function (k) { var x = v[r][h.indexOf(k)]; o[k] = x instanceof Date ? x.toISOString() : String(x == null ? '' : x); });
    out.push(o);
  }
  return { success: true, data: { messages: out } };
}

/* ───────── modules on / off per client ───────── */
function bnxFeatureSheet_() {
  var ss = SpreadsheetApp.openById(CLIENT_DB_REGISTRY_SS_ID), sh = ss.getSheetByName('FEATURE_CONTROL_MASTER');
  if (!sh) { sh = ss.insertSheet('FEATURE_CONTROL_MASTER'); sh.getRange(1, 1, 1, 3 + BNX_FEATURE_KEYS.length + 1).setValues([['CLIENT_ID', 'BUSINESS_TYPE', 'ERP_LEVEL'].concat(BNX_FEATURE_KEYS, ['ACTIVE'])]); }
  var w = sh.getLastColumn(), h = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x || '').trim().toUpperCase(); });
  var miss = BNX_FEATURE_KEYS.filter(function (k) { return h.indexOf(k) < 0; });
  if (miss.length) { sh.getRange(1, w + 1, 1, miss.length).setValues([miss]); h = h.concat(miss); }   /* new switches go to the right */
  return { sh: sh, h: h };
}
function bnxFeatureRows_() {
  var F = bnxFeatureSheet_(), v = F.sh.getDataRange().getValues(), by = {};
  for (var r = 1; r < v.length; r++) { var id = String(v[r][F.h.indexOf('CLIENT_ID')] || '').trim(); if (!id) continue;
    var o = { _row: r + 1 }; F.h.forEach(function (k, j) { if (k) o[k] = String(v[r][j] == null ? '' : v[r][j]).trim(); }); by[id] = o; }
  return { F: F, by: by };
}
function bnxFeaturesFor_(cid) {
  var c = CacheService.getScriptCache(), ck = 'feat_' + cid, hit = c.get(ck); if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var o = bnxFeatureRows_().by[cid], out = { clientId: cid, off: [] };
  /* only an explicit NO turns a module off — a missing row or empty cell keeps everything on */
  if (o) BNX_FEATURE_KEYS.forEach(function (k) { if (/^(NO|N|FALSE|0|OFF)$/i.test(o[k] || '')) out.off.push(k); });
  try { c.put(ck, JSON.stringify(out), 600); } catch (e) {}
  return out;
}
function bnxSaFeaturesGet_() {
  var R = bnxFeatureRows_(), list = Object.keys(R.by).sort().map(function (id) { var o = R.by[id], f = {};
    BNX_FEATURE_KEYS.forEach(function (k) { f[k] = !/^(NO|N|FALSE|0|OFF)$/i.test(o[k] || ''); });
    return { clientId: id, type: o.BUSINESS_TYPE || '', level: o.ERP_LEVEL || '', on: f }; });
  return { success: true, data: { keys: BNX_FEATURE_KEYS, list: list } };
}
function bnxSaFeaturesSave_(session, p) {
  var cid = String(p.clientId || '').trim(); if (!/^CL\d{5,}$/.test(cid)) return { success: false, error: 'clientId required' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var R = bnxFeatureRows_(), F = R.F, o = R.by[cid], row = o ? o._row : F.sh.getLastRow() + 1, set = {};
    BNX_FEATURE_KEYS.forEach(function (k) { if (p.on && p.on[k] !== undefined) set[k] = p.on[k] ? 'YES' : 'NO'; });
    if (!o) { set.CLIENT_ID = cid; set.ACTIVE = 'YES'; BNX_FEATURE_KEYS.forEach(function (k) { if (set[k] === undefined) set[k] = 'YES'; }); }
    Object.keys(set).forEach(function (k) { var j = F.h.indexOf(k); if (j >= 0) F.sh.getRange(row, j + 1).setValue(set[k]); });
    try { CacheService.getScriptCache().remove('feat_' + cid); } catch (e) {}
    if (typeof bnxAdmAudit_ === 'function') bnxAdmAudit_(session, 'FEATURES_SAVE', cid, JSON.stringify(set));
    return { success: true, data: { clientId: cid, saved: set } };
  } finally { lock.releaseLock(); }
}
