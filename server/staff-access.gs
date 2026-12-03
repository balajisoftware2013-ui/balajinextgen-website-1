/* ═══ staff-access.gs — restaurant ADMIN manages own staff logins   2026-12-04 ═══
   New file. Does not change Code.gs. Router (zz_FINAL_ROUTER) answers STAFF_ACCESS_LIST / STAFF_ACCESS_UPDATE.
   Settings › Staff & Roles › "🔑 Login access":
     · lock / unlock a staff login (STATUS = SUSPENDED / ACTIVE, open login is closed at once)
     · change role (STEWARD → CASHIER → MANAGER → ADMIN …)
   Rules (checked here, on the server):
     · only OWNER / ADMIN / MANAGER (and SUPER_ADMIN / DEVELOPER) may use it
     · only users of the caller's own CLIENT_ID
     · never your own login
     · nobody here can create or touch SUPER_ADMIN / DEVELOPER
     · you can change logins BELOW your role, and give roles up to your own level:
       OWNER: everyone except other owners · ADMIN: managers + staff, can make a steward ADMIN · MANAGER: staff
   Uses the same USER_MASTER (USER_SECURITY_MASTER_DB) and the same update as Super Admin › User Control. */

var BNX_SA_TOP = { SUPER_ADMIN: 1, DEVELOPER: 1 };
var BNX_SA_RANK = { OWNER: 5, MD: 5, CEO: 5, ADMIN: 4, MANAGER: 3 };
var BNX_SA_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'ACCOUNTANT', 'CASHIER', 'CAPTAIN', 'STEWARD', 'WAITER', 'CHEF', 'ASSISTANT_CHEF', 'KITCHEN', 'BAR', 'BAR_STAFF',
  'STORE_MANAGER', 'PURCHASE', 'HR', 'RECEPTIONIST', 'SUPERVISOR', 'SOCIAL_MEDIA_MANAGER', 'MARKETING', 'STAFF', 'PARTTIME'];

function bnxSaRole_(r) { return String(r || '').trim().toUpperCase().replace(/[\s-]+/g, '_'); }
function bnxSaMyRank_(s) { var r = bnxSaRole_(s && (s.ROLE || s.USER_ROLE)); return BNX_SA_TOP[r] ? 9 : (BNX_SA_RANK[r] || 0); }
function bnxSaRankOf_(role) { var r = bnxSaRole_(role); return BNX_SA_TOP[r] ? 9 : (BNX_SA_RANK[r] || 1); }

function bnxStaffAccessList_(s, p) {
  try {
    if (bnxSaMyRank_(s) < 3) return { success: false, error: 'Only Owner / Admin / Manager can manage logins' };
    var cid = String(s.CLIENT_ID || ''), t = bnxAdmTable_(bnxAdmSheet_('USER_MASTER'));
    var cc = t.c('CLIENT_ID'), cu = t.c('USER_ID', 'EMP_ID'), cn = t.c('FULL_NAME', 'NAME'), ck = t.c('USER_CODE', 'USERNAME'), cr = t.c('ROLE', 'USER_ROLE'),
        cs = t.c('STATUS'), ca = t.c('IS_ACTIVE'), cl = t.c('LAST_LOGIN', 'LAST_LOGIN_AT', 'LOGIN_TIME', 'LAST_LOGIN_TIME'), ct = t.c('SESSION', 'SESSION_TOKEN', 'ERP_SESSION');
    var me = String(s.USER_ID || ''), mine = bnxSaMyRank_(s), users = [];
    for (var r = 1; r < t.v.length; r++) {
      var row = t.v[r]; if (String(row[cc] || '').trim() !== cid) continue;
      var uid = String(row[cu] || '').trim(); if (!uid) continue;
      var role = bnxSaRole_(row[cr]), st = cs >= 0 ? String(row[cs] || '').toUpperCase() : '';
      if (!st) st = (ca >= 0 && (row[ca] === false || String(row[ca]).toUpperCase() === 'FALSE')) ? 'INACTIVE' : 'ACTIVE';
      if (st === 'DELETED') continue;
      var ll = cl >= 0 ? row[cl] : ''; if (ll instanceof Date) ll = Utilities.formatDate(ll, 'Asia/Kolkata', 'dd-MM-yyyy HH:mm');
      users.push({ id: uid, name: String(row[cn] || ''), code: String(row[ck] || ''), role: role, status: st, lastLogin: String(ll || ''),
        online: ct >= 0 && !!String(row[ct] || '').trim(), me: uid === me, canEdit: uid !== me && !BNX_SA_TOP[role] && (mine === 9 || bnxSaRankOf_(role) < mine) });
    }
    users.sort(function (a, b) { return a.name.localeCompare(b.name); });
    var roles = BNX_SA_ROLES.filter(function (x) { return mine === 9 || bnxSaRankOf_(x) <= mine; });
    return { success: true, data: { users: users, roles: roles, myRole: bnxSaRole_(s.ROLE || s.USER_ROLE) } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}

/* p: { userId, status?: 'ACTIVE' | 'LOCKED', role?: 'CASHIER' ... } */
function bnxStaffAccessUpdate_(s, p) {
  try {
    p = p || {};
    var mine = bnxSaMyRank_(s); if (mine < 3) return { success: false, error: 'Only Owner / Admin / Manager can manage logins' };
    var cid = String(s.CLIENT_ID || ''), uid = String(p.userId || '').trim();
    if (!uid) return { success: false, error: 'User missing' };
    if (uid === String(s.USER_ID || '')) return { success: false, error: 'You cannot change your own login' };
    var t = bnxAdmTable_(bnxAdmSheet_('USER_MASTER')), rows = bnxAdmFindUser_(t, uid, cid);
    if (!rows.length) return { success: false, error: 'This user is not in your company' };
    var cur = bnxSaRole_(t.v[rows[0]][t.c('ROLE', 'USER_ROLE')]);
    if (BNX_SA_TOP[cur]) return { success: false, error: 'Super Admin logins cannot be changed here' };
    if (mine !== 9 && bnxSaRankOf_(cur) >= mine) return { success: false, error: 'Only a higher role can change a ' + cur + ' login' };
    var upd = { USER_ID: uid, CLIENT_ID: cid };
    if (p.role) {
      var nr = bnxSaRole_(p.role);
      if (BNX_SA_TOP[nr]) return { success: false, error: 'Super Admin role cannot be given here' };
      if (BNX_SA_ROLES.indexOf(nr) < 0) return { success: false, error: 'Unknown role ' + nr };
      if (mine !== 9 && bnxSaRankOf_(nr) > mine) return { success: false, error: 'You cannot give the ' + nr + ' role' };
      upd.ROLE = nr;
    }
    if (p.status) {
      var st = String(p.status).toUpperCase();
      if (st === 'LOCKED' || st === 'LOCK') st = 'SUSPENDED';
      if (st !== 'ACTIVE' && st !== 'SUSPENDED') return { success: false, error: 'Status must be ACTIVE or LOCKED' };
      upd.STATUS = st;
    }
    if (!upd.ROLE && !upd.STATUS) return { success: false, error: 'Nothing to change' };
    var r = bnxAdmUserUpdate_(s, upd);
    if (r && r.success !== false) {
      try { CacheService.getScriptCache().put('staffgen_' + cid, String(Date.now()), 21600); } catch (e) {}   /* staff lists refresh at once */
      try { if (typeof bnxCreateAuditLog === 'function') bnxCreateAuditLog(cid, { MODULE: 'STAFF_ACCESS', ACTION: upd.STATUS ? (upd.STATUS === 'ACTIVE' ? 'UNLOCK' : 'LOCK') : 'ROLE_CHANGE', RECORD_TYPE: 'USER_MASTER', SOURCE_ID: uid, NEW_VALUE: JSON.stringify({ role: upd.ROLE || '', status: upd.STATUS || '' }), USER_ID: s.USER_ID || '' }); } catch (e) {}
    }
    return r;
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}

/* ═══ PER-STAFF RIGHTS with expiry (2026-12-04) ═══
   Stored per client in Script Property BNX_UACC_<CLIENT_ID> = { "<USER_ID>": { pages: { "<page or right>": { m: "allow"|"deny", u: "YYYY-MM-DD" } }, login: "YYYY-MM-DD" } }
   · pages : open a screen the role normally can't (allow) or block one it can (deny) — optional "until" date
   · rights: bill-edit · bill-cancel · paymode-change · item-edit · receipt-edit  (allowed by default, "deny" removes)
   · login : login valid until that day; after it the login is locked (on the user's next open, and by the nightly check)
   STAFF_ACCESS_RIGHTS_GET / STAFF_ACCESS_RIGHTS_SAVE (admin, same rank rules as above) · MY_ACCESS (every user, own rights) */
function bnxUaccKey_(cid) { return 'BNX_UACC_' + cid; }
function bnxUaccAll_(cid) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(bnxUaccKey_(cid)) || '{}') || {}; } catch (e) { return {}; } }
function bnxUaccToday_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'); }
function bnxUaccClean_(o) {
  var t = bnxUaccToday_(), out = { pages: {}, login: '' };
  var pg = (o && o.pages) || {};
  Object.keys(pg).forEach(function (k) {
    var x = pg[k] || {}, m = String(x.m || '').toLowerCase(), u = String(x.u || '').slice(0, 10);
    if (!/^[a-z0-9\-]{2,40}$/.test(k) || (m !== 'allow' && m !== 'deny')) return;
    if (u && !/^\d{4}-\d{2}-\d{2}$/.test(u)) u = '';
    if (u && u < t) return;                                   /* already over */
    out.pages[k] = { m: m, u: u };
  });
  var l = String((o && o.login) || '').slice(0, 10); if (/^\d{4}-\d{2}-\d{2}$/.test(l)) out.login = l;
  return out;
}
function bnxStaffRightsGet_(s, p) {
  try {
    if (bnxSaMyRank_(s) < 3) return { success: false, error: 'Only Owner / Admin / Manager can manage access' };
    var cid = String(s.CLIENT_ID || ''), uid = String((p && p.userId) || '');
    return { success: true, data: bnxUaccClean_(bnxUaccAll_(cid)[uid] || {}) };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
function bnxStaffRightsSave_(s, p) {
  var lock = LockService.getScriptLock();
  try {
    p = p || {};
    var mine = bnxSaMyRank_(s); if (mine < 3) return { success: false, error: 'Only Owner / Admin / Manager can manage access' };
    var cid = String(s.CLIENT_ID || ''), uid = String(p.userId || '').trim();
    if (!uid || uid === String(s.USER_ID || '')) return { success: false, error: 'You cannot change your own access' };
    var t = bnxAdmTable_(bnxAdmSheet_('USER_MASTER')), rows = bnxAdmFindUser_(t, uid, cid);
    if (!rows.length) return { success: false, error: 'This user is not in your company' };
    var cur = bnxSaRole_(t.v[rows[0]][t.c('ROLE', 'USER_ROLE')]);
    if (BNX_SA_TOP[cur] || (mine !== 9 && bnxSaRankOf_(cur) >= mine)) return { success: false, error: 'Only a higher role can change a ' + cur + ' login' };
    if (!lock.tryLock(15000)) return { success: false, error: 'Busy — try again' };
    var all = bnxUaccAll_(cid), clean = bnxUaccClean_(p);
    if (!Object.keys(clean.pages).length && !clean.login) delete all[uid]; else all[uid] = clean;
    var json = JSON.stringify(all); if (json.length > 8500) return { success: false, error: 'Too many special rights for this company — remove old ones' };
    PropertiesService.getScriptProperties().setProperty(bnxUaccKey_(cid), json);
    /* login date already over → lock now */
    if (clean.login && clean.login < bnxUaccToday_()) bnxAdmUserUpdate_({ USER_ID: 'SYSTEM' }, { USER_ID: uid, CLIENT_ID: cid, STATUS: 'SUSPENDED' });
    try { if (typeof bnxCreateAuditLog === 'function') bnxCreateAuditLog(cid, { MODULE: 'STAFF_ACCESS', ACTION: 'RIGHTS', RECORD_TYPE: 'USER_MASTER', SOURCE_ID: uid, NEW_VALUE: JSON.stringify(clean).slice(0, 2000), USER_ID: s.USER_ID || '' }); } catch (e) {}
    return { success: true, data: clean };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
  finally { try { lock.releaseLock(); } catch (e) {} }
}
/* every user: own rights; an expired login is locked here and the page signs out */
function bnxMyAccess_(s, p) {
  try {
    var cid = String(s.CLIENT_ID || ''), uid = String(s.USER_ID || ''), mine = bnxUaccClean_(bnxUaccAll_(cid)[uid] || {});
    if (mine.login && mine.login < bnxUaccToday_() && bnxSaMyRank_(s) < 9) {
      try { bnxAdmUserUpdate_({ USER_ID: 'SYSTEM' }, { USER_ID: uid, CLIENT_ID: cid, STATUS: 'SUSPENDED' }); } catch (e) {}
      return { success: true, data: { expired: true, login: mine.login, pages: {} } };
    }
    return { success: true, data: mine };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
/* nightly: lock every login whose "valid until" day is over.  Run RUN_StaffAccess_InstallNightly once. */
function RUN_StaffAccess_ExpireNow() {
  var sp = PropertiesService.getScriptProperties().getProperties(), t = bnxUaccToday_(), n = 0;
  Object.keys(sp).forEach(function (k) {
    if (k.indexOf('BNX_UACC_') !== 0) return; var cid = k.slice(9), all = {}; try { all = JSON.parse(sp[k]) || {}; } catch (e) {}
    Object.keys(all).forEach(function (uid) { var l = all[uid] && all[uid].login; if (l && l < t) { try { var r = bnxAdmUserUpdate_({ USER_ID: 'SYSTEM' }, { USER_ID: uid, CLIENT_ID: cid, STATUS: 'SUSPENDED' }); if (r && r.success) n++; } catch (e) {} } });
  });
  Logger.log('Expired logins locked: ' + n); return n;
}
function RUN_StaffAccess_InstallNightly() {
  ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === 'RUN_StaffAccess_ExpireNow') ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger('RUN_StaffAccess_ExpireNow').timeBased().atHour(0).nearMinute(20).everyDays(1).inTimezone('Asia/Kolkata').create();
  Logger.log('Nightly login-expiry check installed (about 00:20 IST)');
}
