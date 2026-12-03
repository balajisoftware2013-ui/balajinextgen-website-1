/* ============================================================================
 * OFFICE QR ATTENDANCE  (office-attendance.gs)            build OFFICE-ATT-2026.12.03-v1
 *
 * One scanner device stays in the office. Staff show their QR badge to it →
 * first scan of the day = IN, next scan = OUT. Staff do NOT log in.
 *
 *  - The scanner device is set up once by the owner / manager (ERP login) while
 *    standing in the office. It gets its own long key (stored hashed here).
 *  - Every scan is checked: scanner key valid, badge signed by this server
 *    (HMAC, secret in Script Properties), staff active, scanner inside the office.
 *  - Writes the same ATTENDANCE_MASTER sheet as MARK_ATTENDANCE / steward app,
 *    so HR, payroll and hr-live-connect see it at once.
 *
 * Router: Code.gs sends every ATT_KIOSK_* / ATT_BADGES action here BEFORE the
 * login check (the scanner has no login; admin actions check the login below).
 * ========================================================================== */
var BNX_ATT_BUILD = 'OFFICE-ATT-2026.12.03-v1';
var BNX_ATT_ADMIN_RE = /OWNER|ADMIN|SUPER|DEVELOPER|MANAGER|\bHR\b|HR_|MD|CEO/i;
var BNX_ATT_NO_BADGE_ROLE_RE = /^(SUPER_ADMIN|DEVELOPER)$/i;

function bnxAttOffice_(action, p) {
  try {
    p = p || {};
    if (action === 'ATT_KIOSK_PUNCH') return bnxAttPunch_(p);
    if (action === 'ATT_KIOSK_PING') return bnxAttPing_(p);
    if (/^ATT_(KIOSK_(PAIR|UNPAIR|LIST|RULES|TODAY)|BADGES)$/.test(action)) return bnxAttAdmin_(action, p);
    return { success: false, error: 'Unknown attendance action' };
  } catch (e) {
    try { if (typeof bnxLogError === 'function') bnxLogError(String(p && p.clientId || ''), 'office attendance ' + action + ': ' + (e && e.message), {}); } catch (x) {}
    return { success: false, error: String(e && e.message || e) };
  }
}

/* ───────────── small helpers ───────────── */
function bnxAttTz_() { return Session.getScriptTimeZone() || 'Asia/Kolkata'; }
function bnxAttHex_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function bnxAttSecret_() {
  var sp = PropertiesService.getScriptProperties(), s = sp.getProperty('BNX_ATT_BADGE_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); sp.setProperty('BNX_ATT_BADGE_SECRET', s); }
  return s;
}
function bnxAttSig_(cid, key) {
  var b = Utilities.computeHmacSha256Signature(String(cid).toUpperCase() + '|' + String(key), bnxAttSecret_());
  return Utilities.base64EncodeWebSafe(b).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
}
function bnxAttClean_(s, n) { return String(s == null ? '' : s).replace(/[|\r\n]/g, ' ').trim().slice(0, n || 40); }
function bnxAttBadgeText_(cid, emp) { return 'BNXATT1|' + cid + '|' + emp.key + '|' + bnxAttSig_(cid, emp.key) + '|' + bnxAttClean_(emp.name, 40); }
function bnxAttParseBadge_(raw) {
  var t = String(raw || '').trim(), p = t.split('|');
  if (p[0] === 'BNXATT1' && p.length >= 4 && p[1] && p[2] && p[3]) return { cid: String(p[1]).toUpperCase(), key: p[2], sig: p[3], name: p[4] || '' };
  if (/^ATT\|/.test(t)) return { err: 'Old QR badge — ask the manager to print your new badge' };
  return { err: 'This is not a staff attendance QR' };
}
function bnxAttOver_(key, max, sec) {
  var c = CacheService.getScriptCache(), n = Number(c.get(key) || 0);
  if (n >= max) return true;
  c.put(key, String(n + 1), sec); return false;
}
function bnxAttLock_(cid) {
  if (typeof bnxSoftLock_ === 'function') return bnxSoftLock_('att_' + cid, 15000);
  var l = LockService.getScriptLock();
  if (!l.tryLock(15000)) return { got: false, release: function () {} };
  return { got: true, release: function () { l.releaseLock(); } };
}
function bnxAttDist_(a, b, c, d) {
  var r = Math.PI / 180, h = Math.pow(Math.sin((c - a) * r / 2), 2) + Math.cos(a * r) * Math.cos(c * r) * Math.pow(Math.sin((d - b) * r / 2), 2);
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function bnxAttDay_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, bnxAttTz_(), 'yyyy-MM-dd');
  var s = String(v || '').trim(), m = s.match(/^(\d{2})[-\/](\d{2})[-\/](\d{4})/);
  return m ? m[3] + '-' + m[2] + '-' + m[1] : s.slice(0, 10);
}
function bnxAttTime_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, bnxAttTz_(), 'HH:mm:ss');
  var s = String(v || '').trim(), m = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  return m ? ('0' + m[1]).slice(-2) + ':' + m[2] + ':' + (m[3] || '00') : '';
}
function bnxAttMin_(hhmm) { var p = String(hhmm || '0:0').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }

/* ───────────── settings in Script Properties ───────────── */
function bnxAttRules_(cid) {
  var r = { shift: '10:00', grace: 15, gapMin: 2, halfHrs: 4 };
  try { var s = PropertiesService.getScriptProperties().getProperty('BNX_ATT_RULES_' + cid); if (s) Object.keys(r).forEach(function (k) { var v = JSON.parse(s)[k]; if (v !== undefined && v !== '') r[k] = v; }); } catch (e) {}
  return r;
}
function bnxAttKioskList_(cid) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('BNX_ATT_KIOSKS_' + cid) || '[]') || []; } catch (e) { return []; }
}
function bnxAttKioskGet_(token) {
  token = String(token || '');
  if (!/^[A-Za-z0-9]{40,80}$/.test(token)) return null;
  var id = bnxAttHex_(token).slice(0, 32), c = CacheService.getScriptCache(), hit = c.get('attk_' + id);
  if (hit === 'X') return null;
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var raw = PropertiesService.getScriptProperties().getProperty('BNX_ATT_KIOSK_' + id), k = null;
  try { k = raw ? JSON.parse(raw) : null; } catch (e) { k = null; }
  c.put('attk_' + id, k ? JSON.stringify(k) : 'X', 300);
  return k;
}

/* ───────────── staff list (USER_MASTER = same people who log in to steward / POS) ───────────── */
function bnxAttStaff_(cid, fresh) {
  var c = CacheService.getScriptCache(), ck = 'att_staff_' + cid;
  if (!fresh) { var hit = c.get(ck); if (hit) { try { return JSON.parse(hit); } catch (e) {} } }
  var v = bnxClientSheet(cid, SHEETS.USER_MASTER).getDataRange().getValues(), h = v[0] || [], m = {};
  for (var r = 1; r < v.length; r++) {
    var o = bnxRowToObject(v[r], h);
    if (o.CLIENT_ID && String(o.CLIENT_ID).toUpperCase() !== cid) continue;
    var key = bnxAttClean_(o.USER_ID || o.EMP_ID || o.USER_CODE || o.USERNAME, 40);
    if (!key) continue;
    m[key] = {
      key: key, userId: String(o.USER_ID || ''), code: String(o.USERNAME || o.USER_CODE || ''),
      name: bnxAttClean_(o.FULL_NAME || o.NAME || o.USERNAME || key, 60), role: String(o.ROLE || o.ROLE_ID || o.STAFF_TYPE || '').toUpperCase(),
      mobile: String(o.PHONE || o.MOBILE_NO || o.MOBILE || ''), dept: String(o.DEPARTMENT || ''),
      active: !(o.IS_ACTIVE === false || String(o.IS_ACTIVE).toUpperCase() === 'FALSE')
    };
  }
  /* 2026-12-03: every employee on the payroll gets a badge, not only staff with a POS / steward login.
     An employee linked to a login (USER_ID) keeps that login's badge; the employee id is written with each scan. */
  try {
    var ss = bnxPqDb_(cid, 'MASTER'), hs = null;
    ['HR_EMPLOYEE_MASTER', 'HR_EMPLOYEE_IMPORT_OCT26'].some(function (n) { hs = ss.getSheetByName(n); return !!hs; });
    if (hs && hs.getLastRow() > 1) {
      var ev = hs.getDataRange().getValues(), eh = ev[0].map(function (x) { return String(x || '').trim().toUpperCase(); });
      for (var q = 1; q < ev.length; q++) {
        var e = {}; eh.forEach(function (k, j) { if (k) e[k] = ev[q][j]; });
        var eid = bnxAttClean_(e.EMPLOYEE_ID, 40); if (!eid) continue;
        if (e.CLIENT_ID && String(e.CLIENT_ID).toUpperCase() !== cid) continue;
        var st = String(e.STATUS || '').toUpperCase(), on = st ? st === 'ACTIVE' : !/LEFT|INACTIVE|NOT_IN/i.test(String(e.REVIEW_STATUS || ''));
        var uid = String(e.USER_ID || '').trim();
        if (uid && m[uid]) { m[uid].empId = eid; if (!m[uid].dept) m[uid].dept = String(e.DEPARTMENT || ''); continue; }
        m[eid] = { key: eid, empId: eid, userId: '', code: String(e.EMP_CODE || eid.replace(/^EMP-/, '')), name: bnxAttClean_(e.EMPLOYEE_NAME || eid, 60),
          role: String(e.DESIGNATION || e.DEPARTMENT || 'STAFF').toUpperCase(), mobile: String(e.MOBILE || ''), dept: String(e.DEPARTMENT || ''), active: on };
      }
    }
  } catch (hrErr) {}
  try { c.put(ck, JSON.stringify(m), 300); } catch (e) {}
  return m;
}

/* ───────────── attendance sheet ───────────── */
var BNX_ATT_COLS = ['CLIENT_ID', 'LOCATION_ID', 'ATTENDANCE_ID', 'EMP_ID', 'USER_ID', 'USER_CODE', 'FULL_NAME', 'ROLE', 'ATTENDANCE_DATE', 'STATUS',
  'IN_TIME', 'OUT_TIME', 'WORK_HOURS', 'LATE', 'SOURCE', 'KIOSK_NAME', 'IN_AT', 'OUT_AT', 'GPS_LAT', 'GPS_LNG', 'GPS_ACCURACY', 'PHOTO_IN', 'PHOTO_OUT',
  'MARKED_BY', 'CREATED_AT', 'UPDATED_AT'];
function bnxAttSheet_(cid) {
  var sh = bnxClientSheet(cid, SHEETS.ATTENDANCE_MASTER), w = Math.max(sh.getLastColumn(), 1);
  var head = sh.getRange(1, 1, 1, w).getValues()[0].map(function (x) { return String(x || '').trim(); });
  if (head.length === 1 && !head[0]) head = [];
  var miss = BNX_ATT_COLS.filter(function (c) { return head.indexOf(c) < 0; });
  if (miss.length) {   /* new columns go to the right; existing columns never move */
    sh.getRange(1, head.length + 1, 1, miss.length).setValues([miss]);
    head = head.concat(miss);
    try { if (typeof bnxOp28ForgetHeaders_ === 'function') bnxOp28ForgetHeaders_(sh); } catch (e) {}
  }
  return { sh: sh, head: head };
}
function bnxAttFindToday_(S, cid, emp, date) {
  var last = S.sh.getLastRow(); if (last < 2) return null;
  var n = Math.min(1500, last - 1), start = last - n + 1, rows = S.sh.getRange(start, 1, n, S.head.length).getValues();
  var ix = function (c) { return S.head.indexOf(c); };
  var iC = ix('CLIENT_ID'), iD = ix('ATTENDANCE_DATE'), iDt = ix('DATE'), ids = ['EMP_ID', 'USER_ID', 'EMPLOYEE_ID', 'USER_CODE'].map(ix);
  var want = [emp.key, emp.empId, emp.userId, emp.code].filter(Boolean).map(function (x) { return String(x).toLowerCase(); });
  for (var r = rows.length - 1; r >= 0; r--) {
    var row = rows[r];
    if (iC >= 0 && row[iC] && String(row[iC]).toUpperCase() !== cid) continue;
    if (bnxAttDay_(iD >= 0 ? row[iD] : (iDt >= 0 ? row[iDt] : '')) !== date) continue;
    if (!ids.some(function (i) { return i >= 0 && row[i] !== '' && want.indexOf(String(row[i]).toLowerCase()) >= 0; })) continue;
    return { rowNo: start + r, row: row };
  }
  return null;
}

/* ───────────── the scan ───────────── */
function bnxAttPunch_(p) {
  var k = bnxAttKioskGet_(p.kioskToken);
  if (!k) return { success: false, code: 'KIOSK', error: 'This scanner is not set up any more. Ask the manager to set it up again.' };
  var cid = k.cid;
  if (bnxAttOver_('attr_' + k.id, 90, 60)) return { success: false, error: 'Too many scans - wait one minute' };
  /* the same scan sent twice (slow internet, retry) gets the same answer, never a second punch */
  var pid = /^[A-Za-z0-9-]{8,64}$/.test(String(p.punchId || '')) ? 'attp_' + k.id + '_' + p.punchId : '';
  if (pid) { var done = CacheService.getScriptCache().get(pid); if (done) { try { var o = JSON.parse(done); o.repeat = true; return o; } catch (e) {} } }

  var b = bnxAttParseBadge_(p.badge);
  if (b.err) return { success: false, error: b.err };
  if (b.cid !== cid) return { success: false, error: 'This badge is for another company' };
  if (b.sig !== bnxAttSig_(cid, b.key)) return { success: false, error: 'Badge not valid - ask the manager for a new badge' };

  var now = new Date(), at = now, q = Number(p.queuedAt || 0);
  if (q && q <= now.getTime() + 60000 && now.getTime() - q <= 12 * 3600000) at = new Date(Math.min(q, now.getTime()));   /* saved while offline */

  var gps = {};
  if (k.requireGps !== false) {
    var lat = Number(p.lat), lng = Number(p.lng), acc = Number(p.acc), fix = Number(p.fixAt || 0);
    if (!isFinite(lat) || !isFinite(lng) || !isFinite(acc) || !fix) return { success: false, code: 'GPS', error: 'Scanner location not ready - wait for the green location tick' };
    if (Math.abs(at.getTime() - fix) > 20 * 60000) return { success: false, code: 'GPS', error: 'Scanner location is old - keep location on for this page' };
    if (acc > Number(k.maxAcc || 100)) return { success: false, code: 'GPS', error: 'Scanner GPS too weak (±' + Math.round(acc) + ' m) - keep the scanner near a window' };
    var d = bnxAttDist_(lat, lng, Number(k.lat), Number(k.lng));
    if (d > Number(k.radius || 100)) return { success: false, code: 'GPS', error: 'Scanner is ' + Math.round(d) + ' m away from ' + k.name + '. Attendance works only in the office.' };
    gps = { lat: lat, lng: lng, acc: Math.round(acc) };
  }

  var emp = bnxAttStaff_(cid)[b.key] || bnxAttStaff_(cid, true)[b.key];
  if (!emp) return { success: false, error: (b.name || 'This person') + ' is not in the staff list' };
  if (!emp.active) return { success: false, error: emp.name + ' is not active - ask the manager' };

  var photo = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(String(p.photo || '')) && String(p.photo).length < 20000 ? String(p.photo) : '';
  var lock = bnxAttLock_(cid);
  if (lock.got === false) return { success: false, retry: true, error: 'Server busy - scan again' };
  var out;
  try { out = bnxAttWrite_(cid, emp, at, k, gps, photo); }
  finally { try { lock.release(); } catch (e) {} }
  if (pid && out.success) { try { CacheService.getScriptCache().put(pid, JSON.stringify(out), 21600); } catch (e) {} }
  return out;
}

function bnxAttWrite_(cid, emp, at, k, gps, photo) {
  var tz = bnxAttTz_(), date = bnxBusinessDateKey_(at), time = Utilities.formatDate(at, tz, 'HH:mm:ss'), iso = at.toISOString();
  var rules = bnxAttRules_(cid), S = bnxAttSheet_(cid), hit = bnxAttFindToday_(S, cid, emp, date);
  var ix = function (c) { return S.head.indexOf(c); };
  var base = { success: true, name: emp.name, key: emp.key, date: date, time: time.slice(0, 5) };

  if (!hit) {
    var late = bnxAttMin_(time) > bnxAttMin_(rules.shift) + Number(rules.grace || 0);
    var data = {
      CLIENT_ID: cid, LOCATION_ID: k.locationId || '', ATTENDANCE_ID: (typeof generateShortId_ === 'function' ? generateShortId_(cid, 'ATTENDANCE_ID') : 'ATT' + at.getTime()),
      EMP_ID: emp.empId || emp.key, USER_ID: emp.userId, USER_CODE: emp.code, FULL_NAME: emp.name, ROLE: emp.role, ATTENDANCE_DATE: date, STATUS: 'PRESENT',
      IN_TIME: time, OUT_TIME: '', WORK_HOURS: '', LATE: late ? 'YES' : '', SOURCE: 'OFFICE_QR', KIOSK_NAME: k.name, IN_AT: iso, OUT_AT: '',
      GPS_LAT: gps.lat == null ? '' : gps.lat, GPS_LNG: gps.lng == null ? '' : gps.lng, GPS_ACCURACY: gps.acc == null ? '' : gps.acc,
      PHOTO_IN: photo, PHOTO_OUT: '', MARKED_BY: 'SCANNER: ' + k.name, CREATED_AT: iso, UPDATED_AT: iso
    };
    var row = S.head.map(function (h) { return data[h] === undefined ? '' : data[h]; });
    var r = S.sh.getLastRow() + 1, rng = S.sh.getRange(r, 1, 1, row.length);
    rng.setNumberFormat('@'); rng.setValues([row.map(function (v) { return v === '' ? '' : String(v); })]);
    return Object.assign(base, { type: 'IN', late: late });
  }

  var row0 = hit.row, inT = bnxAttTime_(row0[ix('IN_TIME')]), outT = bnxAttTime_(row0[ix('OUT_TIME')]);
  if (outT) return Object.assign(base, { success: true, type: 'DONE', dup: true, inTime: inT.slice(0, 5), outTime: outT.slice(0, 5) });
  var inAt = ix('IN_AT') >= 0 && row0[ix('IN_AT')] ? new Date(row0[ix('IN_AT')]) : null;
  if (!inAt || isNaN(inAt.getTime())) {
    inAt = inT ? Utilities.parseDate(date + ' ' + inT, tz, 'yyyy-MM-dd HH:mm:ss') : null;
    if (inAt && inAt.getTime() > at.getTime() + 60000) inAt = new Date(inAt.getTime() - 86400000);
  }
  if (!inT || !inAt) {   /* a row exists (e.g. marked absent / leave) but has no IN time: this scan is the IN */
    var setIn = { IN_TIME: time, IN_AT: iso, STATUS: 'PRESENT', SOURCE: 'OFFICE_QR', KIOSK_NAME: k.name, PHOTO_IN: photo, UPDATED_AT: iso };
    Object.keys(setIn).forEach(function (c) { var i = ix(c); if (i >= 0) S.sh.getRange(hit.rowNo, i + 1).setNumberFormat('@').setValue(String(setIn[c])); });
    return Object.assign(base, { type: 'IN', late: bnxAttMin_(time) > bnxAttMin_(rules.shift) + Number(rules.grace || 0) });
  }
  var gapMin = (at.getTime() - inAt.getTime()) / 60000;
  if (gapMin < Number(rules.gapMin || 2)) return Object.assign(base, { type: 'IN', dup: true, inTime: inT.slice(0, 5) });
  var hrs = Math.round(gapMin / 60 * 100) / 100, half = hrs < Number(rules.halfHrs || 0);
  var set = { OUT_TIME: time, OUT_AT: iso, WORK_HOURS: String(hrs), STATUS: half ? 'HALF_DAY' : 'PRESENT', PHOTO_OUT: photo, UPDATED_AT: iso };
  Object.keys(set).forEach(function (c) { var i = ix(c); if (i >= 0) S.sh.getRange(hit.rowNo, i + 1).setNumberFormat('@').setValue(set[c]); });
  return Object.assign(base, { type: 'OUT', inTime: inT.slice(0, 5), hours: hrs, half: half });
}

/* scanner start-up: is my key still valid, which office, which company */
function bnxAttPing_(p) {
  var k = bnxAttKioskGet_(p.kioskToken);
  if (!k) return { success: false, code: 'KIOSK', error: 'This scanner is not set up any more' };
  return { success: true, build: BNX_ATT_BUILD, kiosk: { id: k.id, name: k.name, cid: k.cid, company: k.company || '', lat: k.lat, lng: k.lng, radius: k.radius, maxAcc: k.maxAcc, requireGps: k.requireGps !== false }, rules: bnxAttRules_(k.cid) };
}

/* ───────────── owner / manager actions (ERP login required) ───────────── */
function bnxAttAdmin_(action, p) {
  var s = bnxVerifySession(p.sessionToken || '', p.clientId || '');
  if (s && s.__transient) return { success: false, retry: true, error: 'Server busy - please retry' };
  if (!s) return { success: false, code: 'LOGIN', error: 'Please log in to the ERP first' };
  var cid = String(s.CLIENT_ID || '').toUpperCase(), role = String(s.ROLE || s.ROLE_NAME || '');
  if (p.clientId && String(p.clientId).toUpperCase() !== cid) return { success: false, error: 'Wrong company' };
  if (!BNX_ATT_ADMIN_RE.test(role)) return { success: false, error: 'Only owner / manager / HR can do this' };
  var sp = PropertiesService.getScriptProperties();

  if (action === 'ATT_KIOSK_PAIR') {
    var req = p.requireGps !== false, lat = Number(p.lat), lng = Number(p.lng), acc = Number(p.acc);
    if (req) {
      if (!isFinite(lat) || !isFinite(lng) || !isFinite(acc)) return { success: false, error: 'Location needed - allow location and stand inside the office' };
      if (acc > 150) return { success: false, error: 'GPS too weak (±' + Math.round(acc) + ' m) - move near a window and try again' };
    }
    var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), id = bnxAttHex_(token).slice(0, 32);
    var k = {
      id: id, cid: cid, name: bnxAttClean_(p.name || 'Office', 40) || 'Office', company: bnxAttClean_(p.company || '', 60),
      lat: req ? lat : '', lng: req ? lng : '', radius: Math.min(1000, Math.max(30, Number(p.radius) || 100)),
      maxAcc: Math.min(200, Math.max(20, Number(p.maxAcc) || 100)), requireGps: req, locationId: String(s.LOCATION_ID || ''),
      by: String(s.FULL_NAME || s.USER_ID || ''), at: new Date().toISOString()
    };
    sp.setProperty('BNX_ATT_KIOSK_' + id, JSON.stringify(k));
    var list = bnxAttKioskList_(cid).filter(function (x) { return x.id !== id; });
    list.push({ id: id, name: k.name, by: k.by, at: k.at, requireGps: req, radius: k.radius });
    sp.setProperty('BNX_ATT_KIOSKS_' + cid, JSON.stringify(list.slice(-20)));
    CacheService.getScriptCache().remove('attk_' + id);
    return { success: true, token: token, kiosk: k, rules: bnxAttRules_(cid) };
  }
  if (action === 'ATT_KIOSK_UNPAIR') {
    var kid = String(p.id || '');
    sp.deleteProperty('BNX_ATT_KIOSK_' + kid);
    sp.setProperty('BNX_ATT_KIOSKS_' + cid, JSON.stringify(bnxAttKioskList_(cid).filter(function (x) { return x.id !== kid; })));
    CacheService.getScriptCache().put('attk_' + kid, 'X', 300);
    return { success: true };
  }
  if (action === 'ATT_KIOSK_LIST') return { success: true, kiosks: bnxAttKioskList_(cid), rules: bnxAttRules_(cid), build: BNX_ATT_BUILD };
  if (action === 'ATT_KIOSK_RULES') {
    if (p.save) {
      var r = {
        shift: /^\d{1,2}:\d{2}$/.test(String(p.shift || '')) ? String(p.shift) : '10:00',
        grace: Math.min(180, Math.max(0, Number(p.grace) || 0)), gapMin: Math.min(120, Math.max(1, Number(p.gapMin) || 2)),
        halfHrs: Math.min(12, Math.max(0, Number(p.halfHrs) || 0))
      };
      sp.setProperty('BNX_ATT_RULES_' + cid, JSON.stringify(r));
    }
    return { success: true, rules: bnxAttRules_(cid) };
  }
  if (action === 'ATT_BADGES') {
    var m = bnxAttStaff_(cid, true), out = [];
    Object.keys(m).forEach(function (key) {
      var e = m[key]; if (!e.active || BNX_ATT_NO_BADGE_ROLE_RE.test(e.role)) return;
      out.push({ key: e.key, name: e.name, role: e.role, dept: e.dept, mobile: e.mobile, code: e.code, badge: bnxAttBadgeText_(cid, e) });
    });
    out.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return { success: true, staff: out };
  }
  if (action === 'ATT_KIOSK_TODAY') {
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? String(p.date) : bnxBusinessDateKey_(new Date());
    var S = bnxAttSheet_(cid), last = S.sh.getLastRow(), rows = [], seen = {};
    if (last >= 2) {
      var n = Math.min(3000, last - 1), v = S.sh.getRange(last - n + 1, 1, n, S.head.length).getValues();
      var ix = function (c) { return S.head.indexOf(c); };
      v.forEach(function (row) {
        if (ix('CLIENT_ID') >= 0 && row[ix('CLIENT_ID')] && String(row[ix('CLIENT_ID')]).toUpperCase() !== cid) return;
        if (bnxAttDay_(row[ix('ATTENDANCE_DATE')]) !== date) return;
        var key = String(row[ix('EMP_ID')] || row[ix('USER_ID')] || '');
        seen[key] = 1;
        rows.push({ key: key, name: String(row[ix('FULL_NAME')] || key), inTime: bnxAttTime_(row[ix('IN_TIME')]).slice(0, 5), outTime: bnxAttTime_(row[ix('OUT_TIME')]).slice(0, 5),
          hours: ix('WORK_HOURS') >= 0 ? String(row[ix('WORK_HOURS')] || '') : '', late: ix('LATE') >= 0 && String(row[ix('LATE')]) === 'YES',
          status: String(row[ix('STATUS')] || ''), source: ix('SOURCE') >= 0 ? String(row[ix('SOURCE')] || '') : '', kiosk: ix('KIOSK_NAME') >= 0 ? String(row[ix('KIOSK_NAME')] || '') : '' });
      });
    }
    var staff = bnxAttStaff_(cid), notIn = [];
    Object.keys(staff).forEach(function (key) { var e = staff[key]; if (e.active && !seen[key] && !(e.userId && seen[e.userId]) && !(e.empId && seen[e.empId]) && !BNX_ATT_NO_BADGE_ROLE_RE.test(e.role)) notIn.push(e.name); });
    rows.sort(function (a, b) { return String(a.inTime).localeCompare(String(b.inTime)); });
    return { success: true, date: date, rows: rows, notIn: notIn.sort() };
  }
  return { success: false, error: 'Unknown action' };
}
