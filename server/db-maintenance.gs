/* ═══ db-maintenance.gs — database clean-up + Swift duplicate fix   2026-12-04 ═══
   New file. No doGet/doPost. Run from the Apps Script editor (select function → Run). Always run the *_Check first.

   A) SWIFT SETTLEMENT DUPLICATES  (CL00010: 1,485 duplicate rows ≈ ₹65 lakh net settlement counted twice)
      Cause: the Swift file upload keyed rows by (Transaction ID | settlement date), the TransSweep sync by
      (Transaction ID | type | amount) — so each path added its own copy. The router now uses one key for both.
      RUN_SwiftDedupe_Check   – counts only
      RUN_SwiftDedupe_Now     – hidden backup tab first, then keeps ONE row per key (the fullest one, e.g. with Collection Date)
      Also reports Swift transactions marked SUCCESS that have no date (they are skipped by reconciliation).

   B) UNUSED SHEETS  (backups / one-time imports that no code reads)
      RUN_DbCleanup_Check     – lists them with rows
      RUN_DbCleanup_Now       – COPIES each into  <CLIENT>_ARCHIVE_SHEETS  (same Drive folder as the database), then removes
                                it from the live database. Nothing is lost; the live file gets smaller and faster.
   Change DBM_CLIENT below to run for another client. */

var DBM_CLIENT = 'CL00010';
/* sheets no code reads (checked against Code.gs, router, every dashboard page) + any *_BAK_* / OLD_* / *_BACKUP tab */
var DBM_UNUSED = {
  TRANSACTION: ['HR_PAYROLL_IMPORT_OCT26'],
  MASTER: ['OLD_DSR_ITEM_GROUP_DAILY', 'MENU_SYNC_REPORT']
};
var DBM_BAK_RE = /(_BAK(_|$)|_BACKUP|^OLD_|_OLD$|^COPY OF |^Copy of )/i;

function dbmOpen_(cid) { var ids = bnxGetClientDbIds_(cid); return { TRANSACTION: SpreadsheetApp.openById(ids.TRANSACTION), MASTER: SpreadsheetApp.openById(ids.MASTER) }; }
function dbmLock_() { var l = LockService.getScriptLock(); for (var i = 0; i < 6; i++) { if (l.tryLock(30000)) return l; Utilities.sleep(1000); } throw new Error('Busy — POS is saving; run again in a minute (nothing changed)'); }
function dbmNum_(v) { var n = Number(String(v == null ? '' : v).replace(/[,₹\s]/g, '')); return isFinite(n) ? n : 0; }
function dbmNorm_(h) { return String(h == null ? '' : h).toLowerCase().replace(/[^a-z0-9]/g, ''); }

/* ---------- A) Swift settlement duplicates ---------- */
function dbmSwift_(write) {
  var ss = dbmOpen_(DBM_CLIENT).TRANSACTION, out = [];
  var sh = ss.getSheetByName('Swift_Settlement Report');
  if (sh && sh.getLastRow() > 2) {
    var v = sh.getDataRange().getValues(), H = v[0].map(dbmNorm_);
    var iId = H.indexOf('transactionid'), iTy = H.indexOf('transactiontype'), iAm = H.indexOf('transactionamount'), iNet = H.indexOf('netsettlementamount');
    if (iId < 0) { out.push('Settlement: no Transaction ID column'); }
    else {
      var keep = {}, order = [], dup = 0, dupNet = 0;
      for (var r = 1; r < v.length; r++) {
        var id = String(v[r][iId] || '').trim(); if (!id) { order.push(r); continue; }
        var k = [id, String(iTy >= 0 ? v[r][iTy] : '').trim().toUpperCase(), Math.round(dbmNum_(iAm >= 0 ? v[r][iAm] : 0) * 100)].join('|');
        var fill = v[r].filter(function (c) { return c !== '' && c != null; }).length;
        if (keep[k] == null) { keep[k] = r; order.push(r); }
        else { dup++; dupNet += iNet >= 0 ? dbmNum_(v[r][iNet]) : 0;
          var cur = keep[k], cf = v[cur].filter(function (c) { return c !== '' && c != null; }).length;
          if (fill > cf) { order[order.indexOf(cur)] = r; keep[k] = r; } }
      }
      out.push('Settlement rows ' + (v.length - 1) + ' · duplicates ' + dup + ' · net settlement counted twice ₹' + Math.round(dupNet).toLocaleString('en-IN'));
      if (write && dup) {
        var lock = dbmLock_();
        try {
          var bn = sh.getName() + '_BAK_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd_HHmm');
          sh.copyTo(ss).setName(bn).hideSheet();
          var rows = order.sort(function (a, b) { return a - b; }).map(function (r) { return v[r]; });
          sh.getRange(2, 1, sh.getLastRow() - 1, v[0].length).clearContent();
          if (rows.length) sh.getRange(2, 1, rows.length, v[0].length).setValues(rows);
          out.push('  removed ' + dup + ' duplicates · backup tab: ' + bn + ' (hidden)');
          try { if (typeof bnxRecoBump_ === 'function') bnxRecoBump_(DBM_CLIENT); } catch (e) {}
        } finally { lock.releaseLock(); }
      }
    }
  }
  var tx = ss.getSheetByName('Swift_Transaction Report');
  if (tx && tx.getLastRow() > 1) {
    var t = tx.getDataRange().getValues(), T = t[0].map(dbmNorm_), sI = T.indexOf('transactionstatus'), dI = T.indexOf('transactiondatetime'), idI = T.indexOf('transactionid');
    var nod = [], seen = {}, dupT = 0;
    for (var q = 1; q < t.length; q++) { var tid = String(t[q][idI] || '').trim(); if (tid) { if (seen[tid]) dupT++; seen[tid] = 1; }
      if (String(t[q][sI]).toUpperCase() === 'SUCCESS' && !t[q][dI]) nod.push(q + 1); }
    out.push('Transactions rows ' + (t.length - 1) + ' · duplicate Transaction IDs ' + dupT + ' · SUCCESS rows without date: ' + nod.length + (nod.length ? ' (rows ' + nod.slice(0, 12).join(', ') + ') — open the Swift portal, download that day again and upload it; the date fills in' : ''));
  }
  Logger.log((write ? 'DONE\n' : 'CHECK (nothing changed)\n') + out.join('\n')); return out;
}
function RUN_SwiftDedupe_Check() { return dbmSwift_(false); }
function RUN_SwiftDedupe_Now() { return dbmSwift_(true); }

/* ---------- B) unused sheets → archive file ---------- */
function dbmUnused_(dbs) {
  var list = [];
  ['TRANSACTION', 'MASTER'].forEach(function (k) {
    dbs[k].getSheets().forEach(function (sh) {
      var n = sh.getName();
      if ((DBM_UNUSED[k] || []).indexOf(n) >= 0 || DBM_BAK_RE.test(n)) list.push({ db: k, sheet: sh, name: n, rows: Math.max(0, sh.getLastRow() - 1), cells: sh.getMaxRows() * sh.getMaxColumns() });
    });
  });
  return list;
}
function dbmArchiveFile_(dbs) {
  var name = DBM_CLIENT + '_ARCHIVE_SHEETS', parent = DriveApp.getFileById(dbs.TRANSACTION.getId()).getParents();
  var folder = parent.hasNext() ? parent.next() : DriveApp.getRootFolder(), it = folder.getFilesByName(name);
  if (it.hasNext()) return SpreadsheetApp.open(it.next());
  var ss = SpreadsheetApp.create(name); DriveApp.getFileById(ss.getId()).moveTo(folder); return ss;
}
function dbmCleanup_(write) {
  var dbs = dbmOpen_(DBM_CLIENT), list = dbmUnused_(dbs), out = [];
  list.forEach(function (x) { out.push(x.db + ' · ' + x.name + ' · ' + x.rows + ' rows · ' + x.cells.toLocaleString('en-IN') + ' cells'); });
  if (!list.length) out.push('Nothing to clean.');
  if (write && list.length) {
    var arc = dbmArchiveFile_(dbs), lock = dbmLock_();
    try {
      list.forEach(function (x) {
        var nm = (x.db === 'MASTER' ? 'M_' : 'T_') + x.name + '_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd');
        var c = x.sheet.copyTo(arc); c.setName(nm.slice(0, 99));
        if (dbs[x.db].getSheets().length > 1) dbs[x.db].deleteSheet(x.sheet);
        out.push('  archived + removed: ' + x.name);
      });
      var blank = arc.getSheetByName('Sheet1'); if (blank && arc.getSheets().length > 1 && blank.getLastRow() === 0) arc.deleteSheet(blank);
      out.push('Archive file: ' + arc.getUrl());
    } finally { lock.releaseLock(); }
  }
  Logger.log((write ? 'DONE\n' : 'CHECK (nothing changed)\n') + out.join('\n')); return out;
}
function RUN_DbCleanup_Check() { return dbmCleanup_(false); }
function RUN_DbCleanup_Now() { return dbmCleanup_(true); }
