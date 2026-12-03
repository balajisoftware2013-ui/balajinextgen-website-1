/* ═══ BANK SYNC PLUS (2026-12-03) — client bank sheets → client TRANSACTION DB automatically, then one click to Tally ═══
   Uses the bank sync already in zz_FINAL_ROUTER.gs (BANK_SYNC_CFG / BANK_SYNC_RUN: BANK_TXN_REGISTER, duplicate check by
   Tran Id + date + amount, and by date + amount + narration against rows uploaded from files).
   Adds:
     BSYNC2_GET    settings + the Google account to share the sheet with + auto-sync state + last result + pending counts
     BSYNC2_SAVE   settings (bank tabs with their Tally bank ledger, Swift tabs, sync-from date, auto on/off, e-mail)
     BSYNC2_RUN    sync now (bank tabs + Swift transaction / settlement tabs)
     BSYNC2_PENDING  rows of one account not yet posted to Tally (for TallySync Pro)
     BSYNC2_MARK   mark rows posted / not posted in Tally (BANK_TALLY_STATUS in the TRANSACTION DB)
   Auto sync: every hour for every client whose Auto sync is ON (one trigger for all clients, made on first switch-on).
   Swift tabs (Vanns): a "transactions" tab → Swift_Transaction Report, a "settlement" tab → Swift_Settlement Report,
   new rows only (Transaction ID / RRN + amount; else the whole row). */
var BNX_BS2_DEFAULTS = {
  CL00010: { swift: { id: '1vzVx0RykYcrylyZNJnxxV5FkaalPF9gyR2tSNBhyz9g', trn: 'VasnnSwifttrn', set: 'VasnnSwiftsettlem' } },
  CL00011: { swift: null }
};
var BNX_BS2_TALLY_H = ['TXN_KEY', 'ACCOUNT', 'TXN_DATE', 'AMOUNT', 'STATUS', 'TALLY_LEDGER', 'VOUCHER', 'NOTE', 'UPDATED_AT', 'UPDATED_BY'];

function bnxBs2_(session, action, p) {
  p = p || {};
  if (typeof bnxBsCfg_ !== 'function') return { success: false, error: 'Bank sync (zz_FINAL_ROUTER.gs) is not in this Apps Script project' };
  var role = String(session.ROLE || '').toUpperCase();
  if (!/ADMIN|OWNER|MANAGER|ACCOUNT|DEVELOPER|SUPER|CASHIER/.test(role)) return { success: false, statusCode: 403, error: 'Accounts / Manager login needed' };
  var cid = String(session.CLIENT_ID || '');
  try {
    switch (action) {
      case 'BSYNC2_GET': return { success: true, data: bnxBs2State_(cid) };
      case 'BSYNC2_SAVE':
        if (!/ADMIN|OWNER|ACCOUNT|DEVELOPER|SUPER/.test(role)) return { success: false, statusCode: 403, error: 'Only Owner / Admin / Accounts can change bank sync settings' };
        return bnxBs2Save_(session, cid, p);
      case 'BSYNC2_RUN': return { success: true, data: bnxBs2Run_(session, cid, p.what || 'all') };
      case 'BSYNC2_PENDING': return { success: true, data: bnxBs2Pending_(cid, p) };
      case 'BSYNC2_MARK': return bnxBs2Mark_(session, cid, p);
    }
    return { success: false, error: 'Unknown action' };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}

/* ───────── settings ───────── */
function bnxBs2Extra_(cid) {
  var o = null; try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty('BNX_BS2_' + cid) || 'null'); } catch (e) {}
  if (!o) o = JSON.parse(JSON.stringify(BNX_BS2_DEFAULTS[cid] || { swift: null }));
  o.auto = !!o.auto; o.email = String(o.email || ''); o.ledgers = o.ledgers || {};
  return o;
}
function bnxBs2Me_() { try { return Session.getEffectiveUser().getEmail() || ''; } catch (e) { return ''; } }
function bnxBs2State_(cid) {
  var cfg = bnxBsCfg_(cid), x = bnxBs2Extra_(cid), last = {};
  try { last = JSON.parse(PropertiesService.getScriptProperties().getProperty('BNX_BS2_LAST_' + cid) || PropertiesService.getScriptProperties().getProperty('BNX_BSYNC_LAST_' + cid) || '{}'); } catch (e) {}
  var pend = {}; try { pend = bnxBs2CountsCached_(cid, cfg.since); } catch (e) {}
  return { cfg: cfg, extra: x, shareWith: bnxBs2Me_(), autoRunning: bnxBs2TrigFlag_(), last: last, pending: pend, saved: bnxBs2Where_(cid) };
}
/* where the bank entries are kept: the client's own TRANSACTION DB (no spreadsheet is opened for this) */
function bnxBs2Where_(cid) {
  var id = ''; try { id = (bnxGetClientDbIds_(cid) || {}).TRANSACTION || ''; } catch (e) {}
  return { db: 'TRANSACTION', id: id, url: id ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '', register: 'BANK_TXN_REGISTER', posted: 'BANK_TALLY_STATUS', swift: ['Swift_Transaction Report', 'Swift_Settlement Report'] };
}
/* speed: the waiting-to-post count reads the whole register, so it is kept for 10 min and cleared on sync / save / post */
function bnxBs2CountsCached_(cid, since) {
  var c = CacheService.getScriptCache(), k = 'bs2cnt_' + cid + '_' + since, v = c.get(k);
  if (v) { try { return JSON.parse(v); } catch (e) {} }
  var r = bnxBs2Counts_(cid, since); try { c.put(k, JSON.stringify(r), 600); } catch (e) {}
  return r;
}
function bnxBs2CountsDrop_(cid) { try { CacheService.getScriptCache().remove('bs2cnt_' + cid + '_' + bnxBsCfg_(cid).since); } catch (e) {} }
/* speed: getProjectTriggers() is slow; remember the answer for 6 h */
function bnxBs2TrigFlag_() {
  var c = CacheService.getScriptCache(), v = c.get('bs2trig');
  if (v) return v === '1';
  var on = bnxBs2TriggerOn_(false); try { c.put('bs2trig', on ? '1' : '0', 21600); } catch (e) {}
  return on;
}
function bnxBs2Save_(session, cid, p) {
  var c = p.cfg || {};
  /* the bank tabs / sweep / since go through the existing BANK_SYNC_CFG save (it tests every tab first) */
  var base = { since: c.since, bank: (c.bank || []).map(function (b) { return { id: b.id || b.link, tab: b.tab, account: b.account || b.tab, mirror: b.mirror || '' }; }), sweep: c.sweep || null };
  var r = bnxBsCfgAction_(session, { op: 'SAVE', cfg: base });
  if (!r.success) return r;
  var x = bnxBs2Extra_(cid), errs = [];
  x.ledgers = {}; (c.bank || []).forEach(function (b) { if (b.ledger) x.ledgers[String(b.account || b.tab)] = String(b.ledger).slice(0, 120); });
  x.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email || '').trim()) ? String(c.email).trim() : '';
  x.swift = null;
  if (c.swift && (c.swift.trn || c.swift.set)) {
    var sid = bnxBsSheetId_(c.swift.id || c.swift.link || (base.bank[0] && base.bank[0].id) || '');
    x.swift = { id: sid, trn: String(c.swift.trn || '').trim(), set: String(c.swift.set || '').trim() };
    try { var ss = SpreadsheetApp.openById(sid); if (x.swift.trn && !bnxBs2Tab_(ss, x.swift.trn)) errs.push('Swift transactions tab "' + x.swift.trn + '" not found'); if (x.swift.set && !bnxBs2Tab_(ss, x.swift.set)) errs.push('Swift settlement tab "' + x.swift.set + '" not found'); }
    catch (e) { errs.push('Swift sheet: no access — share it with ' + bnxBs2Me_()); }
  }
  if (errs.length) return { success: false, error: errs.join(' · ') };
  x.auto = !!c.auto;
  x.company = String(c.company || '').trim().slice(0, 120);   /* this client's company name in the accounting software */
  PropertiesService.getScriptProperties().setProperty('BNX_BS2_' + cid, JSON.stringify(x));
  if (x.auto) bnxBs2TriggerOn_(true);
  bnxBs2CountsDrop_(cid);
  return { success: true, data: bnxBs2State_(cid) };
}
function bnxBs2TriggerOn_(make) {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'bnxBs2Tick_'; });
  if (!has && make) { ScriptApp.newTrigger('bnxBs2Tick_').timeBased().everyHours(1).create(); has = true; }
  try { CacheService.getScriptCache().put('bs2trig', has ? '1' : '0', 21600); } catch (e) {}
  return has;
}
/* find a tab by name; small spelling differences allowed ("VasnnSwifttrn" = "VannsSwiftTrn") */
function bnxBs2Tab_(ss, name) {
  var sh = ss.getSheetByName(name); if (sh) return sh;
  var n = String(name).toLowerCase().replace(/[^a-z0-9]/g, ''), all = ss.getSheets(), best = null, bd = 99;
  all.forEach(function (s) { var m = s.getName().toLowerCase().replace(/[^a-z0-9]/g, ''), d = (m.indexOf(n) === 0 || n.indexOf(m) === 0) && Math.min(m.length, n.length) >= 6 ? 1 : bnxBs2Lev_(n, m); if (d < bd) { bd = d; best = s; } });
  return bd <= Math.max(2, Math.floor(n.length / 3)) ? best : null;
}
function bnxBs2Lev_(a, b) {
  if (Math.abs(a.length - b.length) > 4) return 99;
  var p = []; for (var j = 0; j <= b.length; j++) p[j] = j;
  for (var i = 1; i <= a.length; i++) { var q = [i]; for (var k = 1; k <= b.length; k++) q[k] = Math.min(p[k] + 1, q[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}

/* ───────── sync ───────── */
function bnxBs2Run_(session, cid, what) {
  var out = { at: new Date().toISOString() };
  var r = bnxBsRunAction_(session, { what: what === 'swift' ? 'sweep' : (what || 'all') });
  out.bank = r.data && r.data.bank; out.sweep = r.data && r.data.sweep;
  var x = bnxBs2Extra_(cid);
  if (x.swift && what !== 'bank') { try { out.swift = bnxBs2Swift_(cid, x.swift, bnxBsCfg_(cid).since); } catch (e) { out.swift = { errors: [String(e.message || e)] }; } }
  try { bnxBs2CountsDrop_(cid); out.pending = bnxBs2CountsCached_(cid, bnxBsCfg_(cid).since); } catch (e) {}
  try { PropertiesService.getScriptProperties().setProperty('BNX_BS2_LAST_' + cid, JSON.stringify(out).slice(0, 8000)); } catch (e) {}
  return out;
}
function bnxBs2Tick_() {
  var t0 = Date.now(), ids = typeof bnxBsCids_ === 'function' ? bnxBsCids_() : [];
  ids.forEach(function (cid) {
    if (Date.now() - t0 > 4.5 * 6e4) return;
    var x = bnxBs2Extra_(cid); if (!x.auto) return;
    try {
      __bnxReqCid_ = cid;
      var r = bnxBs2Run_({ CLIENT_ID: cid, ROLE: 'ADMIN', USER_ID: 'AUTO_SYNC' }, cid, 'all');
      var added = (r.bank && r.bank.added || 0) + (r.swift ? (r.swift.trnAdded || 0) + (r.swift.setAdded || 0) : 0);
      if (x.email && added) {
        var lines = ((r.bank && r.bank.accounts) || []).map(function (a) { return a.account + ': ' + a.added + ' new' + (a.error ? ' (' + a.error + ')' : ''); });
        if (r.swift) lines.push('Swift: ' + (r.swift.trnAdded || 0) + ' transactions, ' + (r.swift.setAdded || 0) + ' settlements');
        var pend = r.pending || {}; lines.push(''); lines.push('Waiting to post in Tally: ' + Object.keys(pend).map(function (k) { return k + ' ' + pend[k]; }).join(', '));
        MailApp.sendEmail(x.email, 'Bank sync ' + cid + ': ' + added + ' new entries', lines.join('\n') + '\n\nOpen ERP › Accounts › Post to Tally to post them.');
      }
    } catch (e) { console.warn('[bs2 tick] ' + cid + ': ' + e.message); } finally { __bnxReqCid_ = ''; }
  });
}

/* Swift tabs → Swift_Transaction Report / Swift_Settlement Report (new rows only, columns matched by name) */
function bnxBs2Swift_(cid, sw, since) {
  var src = SpreadsheetApp.openById(sw.id), db = bnxPqDb_(cid, 'TRANSACTION'), res = { trnAdded: 0, setAdded: 0, errors: [] };
  var lock = bnxTenantLock_(); if (!lock.tryLock(60000)) { res.errors.push('Busy — retry'); return res; }
  try {
    [['trn', 'transactions', 'trnAdded'], ['set', 'settlements', 'setAdded']].forEach(function (k) {
      if (!sw[k[0]]) return;
      var sh = bnxBs2Tab_(src, sw[k[0]]); if (!sh) { res.errors.push(sw[k[0]] + ': tab not found'); return; }
      var v = sh.getDataRange().getValues(), hr = -1;
      for (var r = 0; r < Math.min(15, v.length); r++) { var nn = v[r].map(bnxBsNorm_); if (nn.filter(String).length >= 3 && nn.some(function (c) { return /transactionid|txnid|tranid|rrn|utr/.test(c); }) && nn.some(function (c) { return /amount|amt/.test(c); })) { hr = r; break; } }
      if (hr < 0) { res.errors.push(sh.getName() + ': heading row (Transaction ID / RRN and Amount) not found'); return; }
      var H = v[hr].map(function (x) { return String(x == null ? '' : x).trim(); }), N = H.map(bnxBsNorm_);
      var target = typeof bnxBsSwiftTab_ === 'function' ? bnxBsSwiftTab_(db, k[1], true, H.filter(String)) : (db.getSheetByName(k[1] === 'transactions' ? 'Swift_Transaction Report' : 'Swift_Settlement Report') || db.insertSheet(k[1] === 'transactions' ? 'Swift_Transaction Report' : 'Swift_Settlement Report'));
      if (target.getLastRow() < 1) target.getRange(1, 1, 1, H.filter(String).length).setValues([H.filter(String)]);
      var tv = target.getDataRange().getValues(), tH = (tv[0] || []).map(bnxBsNorm_);
      N.forEach(function (c, i) { if (c && tH.indexOf(c) < 0) { target.getRange(1, tH.length + 1).setValue(H[i]); tH.push(c); } });   /* new columns go to the right */
      var idc = function (hh) { var order = [/^transactionid$/, /^(txnid|tranid)$/, /^rrn$/, /^utr/]; for (var o = 0; o < order.length; o++) for (var i = 0; i < hh.length; i++) if (order[o].test(hh[i])) return i; return -1; };
      var amc = function (hh) { var order = [/^transactionamount$/, /^amount$/, /amount/, /amt/]; for (var o = 0; o < order.length; o++) for (var i = 0; i < hh.length; i++) if (order[o].test(hh[i])) return i; return -1; };
      var dtc = function (hh) { for (var i = 0; i < hh.length; i++) if (/date/.test(hh[i])) return i; return -1; };
      var tyc = function (hh) { for (var i = 0; i < hh.length; i++) if (/^transactiontype$|^type$/.test(hh[i])) return i; return -1; };
      var sI = idc(N), sA = amc(N), sD = dtc(N), sT = tyc(N), tI = idc(tH), tA = amc(tH), tT = tyc(tH);
      var idOf = function (row, i, hh) { if (i >= 0 && String(row[i] || '').trim()) return String(row[i]).trim().replace(/^'/, '').replace(/\.0+$/, '');
        return 'ROW:' + hh.map(function (c, j) { return c ? c + '=' + String(row[j] == null ? '' : (row[j] instanceof Date ? row[j].getTime() : row[j])).trim() : ''; }).filter(String).sort().join('|'); };
      var key = function (row, i, a, t, hh) { return [idOf(row, i, hh), t >= 0 ? String(row[t] || '').trim().toUpperCase() : '', Math.round(bnxBsNum_(a >= 0 ? row[a] : 0) * 100)].join('|'); };
      var loose = function (k) { var p = k.split('|'); return p[0] + '||' + p[p.length - 1]; };
      var have = {}; for (var q = 1; q < tv.length; q++) { var kq = key(tv[q], tI, tA, tT, tH); have[kq] = 1; if (kq.split('|')[1] === '') have[loose(kq)] = 1; }   /* rows saved without a type match any type */
      var tz = src.getSpreadsheetTimeZone() || bnxBsTz_(), add = [];
      for (var x = hr + 1; x < v.length; x++) {
        var row = v[x]; if (sI >= 0 && !String(row[sI] || '').trim()) continue;
        if (!row.some(function (c) { return c !== '' && c != null; })) continue;
        if (sD >= 0) { var dd = bnxBsDt_(row[sD], tz).d; if (dd && dd < since) continue; }
        var kk = key(row, sI, sA, sT, N); if (have[kk] || have[loose(kk)]) continue; have[kk] = 1;
        add.push(tH.map(function (c) { var j = N.indexOf(c); return j < 0 ? '' : row[j]; }));
      }
      for (var w = 0; w < add.length; w += 2000) { var part = add.slice(w, w + 2000); target.getRange(target.getLastRow() + 1, 1, part.length, tH.length).setValues(part); }
      res[k[2]] = add.length;
    });
  } finally { lock.releaseLock(); }
  return res;
}

/* ───────── Tally posting status ───────── */
function bnxBs2TallySheet_(cid) {
  var ss = bnxPqDb_(cid, 'TRANSACTION'), sh = ss.getSheetByName('BANK_TALLY_STATUS');
  if (!sh) { sh = ss.insertSheet('BANK_TALLY_STATUS'); sh.getRange(1, 1, 1, BNX_BS2_TALLY_H.length).setValues([BNX_BS2_TALLY_H]); sh.setFrozenRows(1); }
  return sh;
}
function bnxBs2Posted_(cid) {
  var sh = bnxBs2TallySheet_(cid), v = sh.getDataRange().getValues(), m = {};
  for (var i = 1; i < v.length; i++) m[String(v[i][0])] = { st: String(v[i][4] || '').toUpperCase(), row: i + 1 };
  return m;
}
function bnxBs2Rows_(cid, since, account) {
  var sh = bnxBsRegister_(cid), n = sh.getLastRow(); if (n < 2) return [];
  var W = BNX_BANK_TXN_HEADERS_.length + BNX_BS_EXTRA_.length, v = sh.getRange(2, 1, n - 1, W).getValues(), out = [];
  v.forEach(function (r) {
    if (!r[0] || String(r[9]).toUpperCase() === 'DUPLICATE') return;
    if (account && String(r[1]) !== account) return;
    var d = typeof bnxNormalizeDateKey_ === 'function' ? bnxNormalizeDateKey_(r[2]) : String(r[2]).slice(0, 10);
    if (since && d < since) return;
    out.push({ key: String(r[0]), account: String(r[1]), date: d, narr: String(r[3] || ''), cr: +r[4] || 0, dr: +r[5] || 0, mode: String(r[6] || ''), ref: String(r[17] || r[10] || ''), bal: r[18] === '' ? '' : r[18], time: String(r[16] || '') });
  });
  return out;
}
function bnxBs2Counts_(cid, since) {
  var posted = bnxBs2Posted_(cid), c = {};
  bnxBs2Rows_(cid, since, '').forEach(function (r) { var s = posted[r.key]; if (s && s.st === 'POSTED') return; c[r.account] = (c[r.account] || 0) + 1; });
  return c;
}
function bnxBs2Pending_(cid, p) {
  var cfg = bnxBsCfg_(cid), x = bnxBs2Extra_(cid), acc = String(p.account || ''), since = /^\d{4}-\d{2}-\d{2}$/.test(p.from || '') ? p.from : cfg.since;
  var posted = bnxBs2Posted_(cid), rows = bnxBs2Rows_(cid, since, acc).filter(function (r) { var s = posted[r.key]; return p.all || !(s && s.st === 'POSTED'); });
  rows.sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  var lim = Math.min(Number(p.limit) || 5000, 20000);
  return { account: acc, ledger: x.ledgers[acc] || '', company: x.company || '', since: since, total: rows.length, rows: rows.slice(0, lim), accounts: cfg.bank.map(function (b) { return { account: b.account || b.tab, ledger: x.ledgers[b.account || b.tab] || '' }; }) };
}
function bnxBs2Mark_(session, cid, p) {
  var items = Array.isArray(p.items) ? p.items.slice(0, 5000) : []; if (!items.length) return { success: false, error: 'items required' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = bnxBs2TallySheet_(cid), have = bnxBs2Posted_(cid), now = new Date().toISOString(), who = String(session.FULL_NAME || session.USER_ID || ''), add = [], n = 0;
    items.forEach(function (it) {
      var k = String(it.key || ''); if (!k) return;
      var rec = [k, String(it.account || ''), String(it.date || ''), Number(it.amount) || 0, String(it.status || 'POSTED').toUpperCase().slice(0, 20), String(it.ledger || '').slice(0, 120), String(it.voucher || '').slice(0, 30), String(it.note || '').slice(0, 200), now, who];
      if (have[k]) sh.getRange(have[k].row, 1, 1, rec.length).setValues([rec]); else { add.push(rec); have[k] = { row: -1 }; }
      n++;
    });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, add[0].length).setValues(add);
    bnxBs2CountsDrop_(cid);
    return { success: true, data: { marked: n } };
  } finally { lock.releaseLock(); }
}
