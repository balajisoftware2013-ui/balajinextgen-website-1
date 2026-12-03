/* ═══ DRIVE ORGANIZER (2026-12-03) — every client folder kept clean, automatically, without breaking anything ═══
 *
 * WHAT IT DOES (for every client in CLIENT_DATABASE_REGISTRY, using its FOLDER_ID):
 *   CL00010 - <name>/
 *     CL00010_MASTER_DB, _TRANSACTION_DB, _REPORT_DB      LIVE databases — never moved (they open by ID anyway)
 *     *_dashboard_config.json                               stays
 *     Purchase Invoice, Ledger, QR_PROMO, MENU_CARDS, assets, Branding, ...   working folders — NEVER moved
 *                                                           (uploads find them by name; moving would create duplicates)
 *     _BACKUPS/
 *        Daily/2026-12/   CL00010_TRANSACTION_DB · 2026-12-03 ...   (made every night by this file)
 *        Before fixes/2026_11_NOVEMBER/   every "... BACKUP before ..." copy, filed by the month it was made
 *     _ARCHIVE/FY_2026_2027/2026_11_NOVEMBER/   every "... ARCHIVE ..." copy (old data kept when a format changed), month-wise
 *     _OTHER SHEETS/     old imports / legacy sheets that are not a live database (kept, not deleted)
 *     assets/            loose photos / PDFs (Floor maps ...)
 *
 * SAFE BY DESIGN
 *   • Only FILES are moved. A moved file keeps its ID, so every openById / registry link keeps working.
 *   • Live databases = every Drive ID found in the registry row, Script Properties and known constants → never touched.
 *   • Nothing is deleted. The only thing ever put in the Bin is an old DAILY backup made by this file
 *     (older than BNX_DO.KEEP_DAILY_DAYS; the first backup of every month is kept for ever). Bin = recoverable 30 days.
 *   • First run with RUN_DriveOrganize_DryRun: it only lists what it WOULD do.
 *
 * RUN (Apps Script editor → choose function → Run):
 *   RUN_DriveOrganize_DryRun        list planned moves for all clients (changes nothing)
 *   RUN_DriveOrganize_Now           do it now (moves + today's backup)
 *   RUN_DriveOrganize_InstallDaily  every night ~2:30 AM IST: tidy new loose files + daily backup + old daily backups to Bin
 *   RUN_DriveOrganize_RemoveDaily   stop the nightly run
 *   RUN_DriveOrganize_LastReport    show the last report
 * New clients are covered automatically (the nightly run reads the registry every time).
 * This file declares NO doGet/doPost, so zz_FINAL_ROUTER stays the router.
 */
var BNX_DO = {
  BACKUPS: '_BACKUPS', DAILY: 'Daily', BEFORE: 'Before fixes',
  ARCHIVE: '_ARCHIVE', OTHER: '_OTHER SHEETS', ASSETS: 'assets',
  KEEP_DAILY_DAYS: 30,                    // daily backups kept this many days; 1st of each month kept for ever
  BACKUP_DBS: ['MASTER', 'TRANSACTION', 'REPORT'],
  TIME_BUDGET_MS: 4.5 * 60 * 1000,        // stop before Apps Script's 6-minute limit and continue in a follow-up run
  TZ: 'Asia/Kolkata'
};

function RUN_DriveOrganize_DryRun() { return bnxDoRun_({ dry: true, backup: false }); }
function RUN_DriveOrganize_Now() { return bnxDoRun_({ dry: false, backup: true }); }
function RUN_DriveOrganize_LastReport() { var r = PropertiesService.getScriptProperties().getProperty('BNX_DO_LAST_REPORT') || 'No report yet'; Logger.log(r); return r; }

function RUN_DriveOrganize_InstallDaily() {
  RUN_DriveOrganize_RemoveDaily();
  ScriptApp.newTrigger('bnxDoNightly_').timeBased().atHour(2).nearMinute(30).everyDays(1).inTimezone(BNX_DO.TZ).create();
  Logger.log('Nightly Drive organizer installed (about 2:30 AM IST).');
}
function RUN_DriveOrganize_RemoveDaily() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var f = t.getHandlerFunction(); if (f === 'bnxDoNightly_' || f === 'bnxDoContinue_') ScriptApp.deleteTrigger(t);
  });
}
function bnxDoNightly_() { PropertiesService.getScriptProperties().deleteProperty('BNX_DO_CURSOR'); bnxDoRun_({ dry: false, backup: true, nightly: true }); }
function bnxDoContinue_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'bnxDoContinue_') ScriptApp.deleteTrigger(t); });
  bnxDoRun_({ dry: false, backup: true, nightly: true, resume: true });
}

/* ---------- main ---------- */
function bnxDoRun_(opt) {
  var t0 = Date.now(), P = PropertiesService.getScriptProperties();
  /* NOT LockService.getScriptLock(): the restaurant save locks briefly use that same lock, and a long Drive job holding it
     would block every bill save. A short cache flag is enough to stop two organizer runs at once. */
  var C = CacheService.getScriptCache(); if (C.get('bnx_do_running')) { Logger.log('Organizer already running'); return 'busy'; }
  C.put('bnx_do_running', '1', 600);
  var lock = { releaseLock: function () { try { C.remove('bnx_do_running'); } catch (e) {} } };
  var lines = [(opt.dry ? 'DRY RUN (nothing changed) ' : 'RUN ') + Utilities.formatDate(new Date(), BNX_DO.TZ, 'yyyy-MM-dd HH:mm')];
  try {
    var reg = bnxDoRegistry_(), keep = bnxDoProtectedIds_(reg);
    var start = opt.resume ? Number(P.getProperty('BNX_DO_CURSOR') || 0) : 0;
    for (var i = start; i < reg.length; i++) {
      if (Date.now() - t0 > BNX_DO.TIME_BUDGET_MS) {          // continue in 1 minute, same night
        P.setProperty('BNX_DO_CURSOR', String(i));
        if (!opt.dry) ScriptApp.newTrigger('bnxDoContinue_').timeBased().after(60 * 1000).create();
        lines.push('… paused at client ' + (i + 1) + ' of ' + reg.length + ', continuing in 1 minute');
        break;
      }
      try { lines = lines.concat(bnxDoClient_(reg[i], keep, opt)); }
      catch (e) { lines.push('✗ ' + reg[i].cid + ': ' + e.message); }
      if (i === reg.length - 1) P.deleteProperty('BNX_DO_CURSOR');
    }
  } finally { lock.releaseLock(); }
  var rep = lines.join('\n'); Logger.log(rep);
  try { P.setProperty('BNX_DO_LAST_REPORT', rep.slice(0, 8500)); } catch (e) {}
  return rep;
}

/* registry: one entry per client with its folder + database IDs + every ID-looking value in the row */
function bnxDoRegistry_() {
  var sh = SpreadsheetApp.openById(CLIENT_DB_REGISTRY_SS_ID).getSheetByName(CLIENT_DB_REGISTRY_TAB);
  var v = sh.getDataRange().getValues(), h = v[0].map(function (x) { return String(x || '').trim().toUpperCase(); }), out = [];
  var col = function (n) { return h.indexOf(n); };
  for (var r = 1; r < v.length; r++) {
    var cid = String(v[r][col('CLIENT_ID')] || '').trim(); if (!cid) continue;
    var st = col('STATUS') >= 0 ? String(v[r][col('STATUS')] || '').toUpperCase() : '';
    if (/DELETED|CLOSED/.test(st)) continue;
    var ids = {}; v[r].forEach(function (x) { bnxDoIdsIn_(String(x || '')).forEach(function (id) { ids[id] = 1; }); });
    out.push({ cid: cid, name: String(v[r][col('COMPANY_NAME')] || cid), folder: String(v[r][col('FOLDER_ID')] || '').trim(),
      db: { MASTER: String(v[r][col('MASTER_DB_ID')] || '').trim(), TRANSACTION: String(v[r][col('TRANSACTION_DB_ID')] || '').trim(),
            REPORT: String(v[r][col('REPORT_DB_ID')] || '').trim() }, ids: ids });
  }
  return out;
}
function bnxDoIdsIn_(s) { var m = String(s).match(/[A-Za-z0-9_-]{25,60}/g) || []; return m.filter(function (x) { return /[0-9]/.test(x) && /[A-Za-z]/.test(x); }); }

/* every ID the system uses: all registry rows, every Script Property value, known constants */
function bnxDoProtectedIds_(reg) {
  var keep = {};
  reg.forEach(function (c) { Object.keys(c.ids).forEach(function (id) { keep[id] = 1; }); });
  var props = PropertiesService.getScriptProperties().getProperties();
  Object.keys(props).forEach(function (k) { if (/PRIVATE_KEY|CERT|TOKEN|SECRET/i.test(k)) return; bnxDoIdsIn_(props[k]).forEach(function (id) { keep[id] = 1; }); });
  try { if (typeof CLIENT_MASTER_DB_ID !== 'undefined' && CLIENT_MASTER_DB_ID) keep[String(CLIENT_MASTER_DB_ID)] = 1; } catch (e) {}
  try { if (typeof CLIENT_DB_REGISTRY_SS_ID !== 'undefined' && CLIENT_DB_REGISTRY_SS_ID) keep[String(CLIENT_DB_REGISTRY_SS_ID)] = 1; } catch (e) {}
  try { if (typeof BNX_BILL_TIME_FIX_SS_ID !== 'undefined' && BNX_BILL_TIME_FIX_SS_ID) keep[String(BNX_BILL_TIME_FIX_SS_ID)] = 1; } catch (e) {}
  return keep;
}

/* one client */
function bnxDoClient_(c, keep, opt) {
  var L = [], moved = 0, dry = opt.dry;
  if (!c.folder) return ['• ' + c.cid + ': no FOLDER_ID in the registry — skipped (nothing changed)'];
  var root; try { root = DriveApp.getFolderById(c.folder); } catch (e) { return ['• ' + c.cid + ': folder ' + c.folder + ' not reachable — skipped']; }
  L.push('• ' + c.cid + ' — ' + root.getName());
  var cache = {};
  function sub(path) {                                    // get / create a sub-folder path (created only when really moving)
    var key = path.join('/'); if (cache[key]) return cache[key];
    var f = root;
    for (var i = 0; i < path.length; i++) {
      var it = f.getFoldersByName(path[i]);
      if (it.hasNext()) f = it.next(); else if (dry) return (cache[key] = null); else f = f.createFolder(path[i]);
    }
    return (cache[key] = f);
  }
  function move(file, path, why) {
    L.push('   → ' + path.join(' / ') + '   ' + file.getName() + (why ? '  (' + why + ')' : ''));
    moved++; if (dry) return;
    try { file.moveTo(sub(path)); } catch (e) { L.push('     ✗ ' + e.message); }
  }

  /* 1) tidy loose files at the top of the client folder */
  var list = [], it = root.getFiles(); while (it.hasNext()) list.push(it.next());   // list first, then move
  for (var q = 0; q < list.length; q++) {
    var f = list[q], id = f.getId(), name = f.getName(), mime = f.getMimeType(), up = name.toUpperCase();
    if (keep[id]) continue;                                               // live database / referenced file
    if (/\.json$/i.test(name) || /CONFIG/i.test(name)) continue;          // config stays where the app expects it
    var created = f.getDateCreated();
    if (/BACKUP/.test(up)) { move(f, [BNX_DO.BACKUPS, BNX_DO.BEFORE, bnxDoMonth_(created)], 'backup copy'); continue; }
    if (/ARCHIVE/.test(up)) { move(f, [BNX_DO.ARCHIVE, bnxDoFy_(created), bnxDoMonth_(created)], 'archive'); continue; }
    if (mime === MimeType.GOOGLE_SHEETS || /spreadsheet|excel|csv/i.test(mime)) { move(f, [BNX_DO.OTHER], 'not a live database'); continue; }
    if (/^image\/|pdf/i.test(mime)) { move(f, [BNX_DO.ASSETS], 'photo / document'); continue; }
  }
  /* an old "Backup" folder with loose backup copies: move its FILES into _BACKUPS/Before fixes (the folder itself stays) */
  var bf = root.getFoldersByName('Backup');
  while (bf.hasNext()) { var bl = [], fit = bf.next().getFiles(); while (fit.hasNext()) bl.push(fit.next());
    bl.forEach(function (b) { if (!keep[b.getId()]) move(b, [BNX_DO.BACKUPS, BNX_DO.BEFORE, bnxDoMonth_(b.getDateCreated())], 'from old Backup folder'); }); }
  /* 2026-12-03 month-wise: older runs put copies straight into _BACKUPS/Before fixes and _ARCHIVE/FY_x — file them by month too */
  [[BNX_DO.BACKUPS, BNX_DO.BEFORE]].forEach(function (pth) {
    var fo = root.getFoldersByName(pth[0]); if (!fo.hasNext()) return; var sb = fo.next().getFoldersByName(pth[1]); if (!sb.hasNext()) return;
    var l2 = [], it2 = sb.next().getFiles(); while (it2.hasNext()) l2.push(it2.next());
    l2.forEach(function (x) { move(x, pth.concat([bnxDoMonth_(x.getDateCreated())]), 'month-wise'); });
  });
  var ar = root.getFoldersByName(BNX_DO.ARCHIVE);
  if (ar.hasNext()) { var fys = ar.next().getFolders(); while (fys.hasNext()) { var fy = fys.next(), l3 = [], it3 = fy.getFiles(); while (it3.hasNext()) l3.push(it3.next());
    l3.forEach(function (x) { move(x, [BNX_DO.ARCHIVE, fy.getName(), bnxDoMonth_(x.getDateCreated())], 'month-wise'); }); } }

  /* 2) nightly backup of the live databases (server-side copy, no download) */
  if (opt.backup && !dry) {
    var day = Utilities.formatDate(new Date(), BNX_DO.TZ, 'yyyy-MM-dd'), month = day.slice(0, 7), dest = sub([BNX_DO.BACKUPS, BNX_DO.DAILY, month]);
    BNX_DO.BACKUP_DBS.forEach(function (k) {
      var dbId = c.db[k]; if (!dbId) return;
      var nm = c.cid + '_' + k + '_DB · ' + day;
      if (dest.getFilesByName(nm).hasNext()) return;                      // already backed up today
      try { DriveApp.getFileById(dbId).makeCopy(nm, dest); L.push('   ✓ backup ' + nm); }
      catch (e) { L.push('   ✗ backup ' + k + ': ' + e.message); }
    });
    L = L.concat(bnxDoRetention_(sub([BNX_DO.BACKUPS, BNX_DO.DAILY])));
  }
  if (!moved) L.push('   already clean');
  return L;
}

/* daily backups older than KEEP_DAILY_DAYS go to the Bin, except the first backup of each month (kept for ever) */
function bnxDoRetention_(dailyRoot) {
  var L = [], cut = Utilities.formatDate(new Date(Date.now() - BNX_DO.KEEP_DAILY_DAYS * 864e5), BNX_DO.TZ, 'yyyy-MM-dd');
  var months = dailyRoot.getFolders();
  while (months.hasNext()) {
    var m = months.next(), files = [], it = m.getFiles();
    while (it.hasNext()) { var f = it.next(), d = (f.getName().match(/· (\d{4}-\d{2}-\d{2})$/) || [])[1]; if (d) files.push({ f: f, d: d }); }
    if (!files.length) continue;
    var first = files.reduce(function (a, x) { return x.d < a ? x.d : a; }, '9999');   // first day backed up in this month
    files.forEach(function (x) {
      if (x.d >= cut || x.d === first) return;
      try { x.f.setTrashed(true); L.push('   🗑 old daily backup to Bin: ' + x.f.getName()); } catch (e) {}
    });
  }
  return L;
}
function bnxDoMonth_(d) { var M = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  var s = Utilities.formatDate(d, BNX_DO.TZ, 'yyyy-MM'); return s.replace('-', '_') + '_' + M[Number(s.slice(5, 7)) - 1]; }
function bnxDoFy_(d) { var y = d.getFullYear(), m = d.getMonth() + 1, s = m >= 4 ? y : y - 1; return 'FY_' + s + '_' + (s + 1); }
