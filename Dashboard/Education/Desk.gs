// Doubts + forms with Drive uploads. Add next to Code.gs.
// Script properties: ADMIN_PIN (super admin), TEACHER_PIN (teacher). Run setupDesk once.
const DESK_HEAD = ['id','kind','date','name','phone','text','status','json'];
const DESK_TYPES = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'application/pdf': 1 };

// Drive layout: Balaji Education Hub / Desk sheet + Doubts, Forms, Answers
function setupDesk() {
  ['Doubts', 'Forms', 'Answers'].forEach(deskFolder_);
  deskStyle_();
  scoreSheet_();
  logSheet_('attempts');
  logSheet_('activity');
  Logger.log('Sheet: ' + deskSheet_().getParent().getUrl());
  Logger.log('Folder: ' + deskRoot_().getUrl());
}
// Returns the saved folder or file, creating it only the first time.
function deskKeep_(prop, get, make) {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty(prop);
  if (id) return get(id);
  const item = make();
  p.setProperty(prop, item.getId());
  return item;
}
function deskRoot_() {
  return deskKeep_('DESK_ROOT', function (id) { return DriveApp.getFolderById(id); },
    function () { return DriveApp.createFolder('Balaji Education Hub'); });
}
function deskFolder_(name) {
  return deskKeep_('DESK_DIR_' + name, function (id) { return DriveApp.getFolderById(id); },
    function () { return deskRoot_().createFolder(name); });
}
// Own spreadsheet, so the script works with or without a bound Sheet.
function deskSheet_() {
  const ss = deskKeep_('DESK_SHEET', function (id) { return SpreadsheetApp.openById(id); }, function () {
    const made = SpreadsheetApp.create('Education Hub Desk');
    DriveApp.getFileById(made.getId()).moveTo(deskRoot_());
    return made;
  });
  let sh = ss.getSheetByName('desk');
  if (!sh) { sh = ss.insertSheet('desk'); sh.appendRow(DESK_HEAD); sh.setFrozenRows(1); }
  return sh;
}
// Colours, widths and the Dashboard tab. Safe to run again.
function deskStyle_() {
  const sh = deskSheet_(), ss = sh.getParent(), rows = sh.getMaxRows();
  sh.getRange(1, 1, 1, DESK_HEAD.length).setValues([['ID', 'Type', 'Date', 'Name', 'Mobile', 'Details', 'Status', 'Data']]);
  sh.getBandings().forEach(function (b) { b.remove(); });
  sh.getRange(1, 1, rows, 7).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  sh.getRange(1, 1, 1, 7).setBackground('#1558c5').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(2, 1, rows - 1, 7).setVerticalAlignment('middle').setWrap(true);
  [90, 80, 130, 170, 110, 360, 100].forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.setFrozenRows(1);
  sh.hideColumns(1);
  sh.hideColumns(8); // holds each student's private key
  const status = sh.getRange('G2:G');
  sh.setConditionalFormatRules([['Open', '#fde2e1', '#a11212'], ['Updated', '#fff1cc', '#8a5a00'], ['Answered', '#d9f2e3', '#14663f']].map(function (c) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c[0]).setBackground(c[1]).setFontColor(c[2]).setRanges([status]).build();
  }));
  const d = ss.getSheetByName('Dashboard') || ss.insertSheet('Dashboard', 0);
  d.getRange('A1:B1').merge().setValue('Balaji Education Hub: Desk').setBackground('#1558c5').setFontColor('#ffffff').setFontSize(16).setFontWeight('bold').setHorizontalAlignment('center');
  d.getRange('A2:A6').setValues([['Total entries'], ['Doubts'], ['Admission forms'], ['Pending'], ['Answered']]).setFontWeight('bold');
  d.getRange('B2:B6').setFormulas([['=COUNTA(desk!A2:A)'], ['=COUNTIF(desk!B2:B,"doubt")'], ['=COUNTIF(desk!B2:B,"form")'], ['=COUNTIF(desk!G2:G,"Open")+COUNTIF(desk!G2:G,"Updated")'], ['=COUNTIF(desk!G2:G,"Answered")']]).setFontSize(14).setHorizontalAlignment('center');
  ['#e8f0fe', '#e8f0fe', '#e8f0fe', '#fde2e1', '#d9f2e3'].forEach(function (c, i) { d.getRange(i + 2, 1, 1, 2).setBackground(c); });
  d.getRange('A1:B6').setBorder(true, true, true, true, true, true, '#b7c7e6', SpreadsheetApp.BorderStyle.SOLID);
  d.setColumnWidth(1, 220).setColumnWidth(2, 140);
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0) ss.deleteSheet(blank);
}
function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents);
    const fn = { submit: deskSubmit_, mine: deskMine_, list: deskList_, answer: deskAnswer_, file: deskFile_, score: deskScore_, rank: deskRank_, track: deskTrack_, report: deskReport_, liveGet: liveGet_, liveSet: liveSet_, chatSend: chatSend_, chatRemove: chatRemove_, contentGet: contentGet_, contentSave: contentSave_, contentRemove: contentRemove_, classGet: classGet_, classSave: classSave_, classRegister: classRegister_, classAdmin: classAdmin_, classReview: classReview_, classFile: classFile_ }[q.action];
    if (!fn) throw new Error('Unknown action');
    out = { ok: true, data: fn(q) };
  } catch (err) { out = { ok: false, error: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function deskRole_(pin) {
  const cache = CacheService.getScriptCache(), fails = Number(cache.get('pinFails') || 0);
  if (fails >= 10) throw new Error('Too many wrong PINs. Try after 15 minutes.');
  const p = PropertiesService.getScriptProperties();
  if (pin && pin === p.getProperty('ADMIN_PIN')) return 'Super admin';
  if (pin && pin === p.getProperty('TEACHER_PIN')) return 'Teacher';
  cache.put('pinFails', String(fails + 1), 900);
  throw new Error('Wrong PIN');
}
function deskRows_() {
  return deskSheet_().getDataRange().getValues().slice(1).map(function (r, i) {
    const d = JSON.parse(r[7]); d.row = i + 2; return d;
  });
}
function deskPublic_(d) { const c = Object.assign({}, d); delete c.key; delete c.row; return c; }
function deskWrite_(d) {
  const row = d.row; delete d.row;
  const v = [d.id, d.kind, d.date, "'" + d.name, "'" + d.phone, "'" + d.text, d.status, JSON.stringify(d)];
  if (row) deskSheet_().getRange(row, 1, 1, v.length).setValues([v]); else deskSheet_().appendRow(v);
}
function deskSave_(files, prefix, dir) {
  files = files || [];
  if (files.length > 3) throw new Error('Maximum 3 files');
  const blobs = files.map(function (f) {
    if (!DESK_TYPES[f.type]) throw new Error('Only photo or PDF allowed');
    const bytes = Utilities.base64Decode(f.data);
    if (bytes.length > 4 * 1024 * 1024) throw new Error('Each file must be under 4 MB');
    return Utilities.newBlob(bytes, f.type, prefix + '_' + String(f.name).slice(-80));
  });
  return blobs.map(function (b) {
    const file = deskFolder_(dir).createFile(b); // stays private in your Drive
    return { id: file.getId(), name: b.getName(), type: b.getContentType() };
  });
}
function deskTrash_(list) { (list || []).forEach(function (f) { DriveApp.getFileById(f.id).setTrashed(true); }); }
function deskNow_() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm'); }
function deskText_(v, n) { return String(v || '').trim().slice(0, n); }

// New entry, or the student's own update of it (same id and key).
function deskSubmit_(q) {
  if (!/^[\w-]{16,60}$/.test(q.id) || !/^[\w-]{16,60}$/.test(q.key)) throw new Error('Bad request');
  if (q.kind !== 'doubt' && q.kind !== 'form') throw new Error('Bad request');
  const name = deskText_(q.name, 80), phone = deskText_(q.phone, 10), text = deskText_(q.text, 2000);
  if (!name || !/^\d{10}$/.test(phone) || !text) throw new Error('Name, 10-digit mobile and details are required');
  return locked_(function () {
    let d = deskRows_().filter(function (r) { return r.id === q.id; })[0];
    if (d && d.key !== q.key) throw new Error('Not allowed');
    if (!d) {
      const cache = CacheService.getScriptCache(), n = Number(cache.get('newCount') || 0);
      if (n >= 100) throw new Error('Too many submissions now. Try later.');
      cache.put('newCount', String(n + 1), 21600);
    }
    const files = deskSave_(q.files, q.kind + '_' + phone, q.kind === 'form' ? 'Forms' : 'Doubts');
    if (d) { if (files.length) { deskTrash_(d.files); d.files = files; } d.status = 'Updated'; }
    else d = { id: q.id, key: q.key, kind: q.kind, date: deskNow_(), files: files, answer: '', answerFiles: [], status: 'Open' };
    d.name = name; d.phone = phone; d.text = text;
    deskWrite_(d);
    return true;
  });
}
function deskMine_(q) {
  if (!/^[\w-]{16,60}$/.test(q.key)) throw new Error('Bad request');
  return deskRows_().filter(function (d) { return d.key === q.key; }).reverse().map(deskPublic_);
}
function deskList_(q) {
  const role = deskRole_(q.pin);
  return { role: role, items: deskRows_().reverse().slice(0, 200).map(deskPublic_) };
}
function deskAnswer_(q) {
  const role = deskRole_(q.pin);
  return locked_(function () {
    const d = deskRows_().filter(function (r) { return r.id === q.id; })[0];
    if (!d) throw new Error('Not found');
    const files = deskSave_(q.files, 'answer_' + d.phone, 'Answers');
    if (files.length) { deskTrash_(d.answerFiles); d.answerFiles = files; }
    d.answer = deskText_(q.answer, 3000);
    d.by = role; d.answered = deskNow_(); d.status = 'Answered';
    deskWrite_(d);
    return true;
  });
}
function deskFile_(q) {
  const d = deskRows_().filter(function (r) { return r.id === q.id; })[0];
  if (!d) throw new Error('Not found');
  if (!(q.key && q.key === d.key)) deskRole_(q.pin);
  if (!d.files.concat(d.answerFiles).some(function (f) { return f.id === q.fileId; })) throw new Error('Not found');
  const b = DriveApp.getFileById(q.fileId).getBlob();
  return { name: b.getName(), type: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}

// Test and practice scores: one row per student device and test, best attempt only.
function scoreSheet_() {
  const ss = deskSheet_().getParent();
  let sh = ss.getSheetByName('scores');
  if (!sh) {
    sh = ss.insertSheet('scores');
    sh.appendRow(['Key', 'Name', 'Mobile', 'Test', 'Score', 'Max', 'Date']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 7).setBackground('#1558c5').setFontColor('#ffffff').setFontWeight('bold');
    sh.setColumnWidth(2, 180).setColumnWidth(4, 320);
    sh.hideColumns(1);
  }
  return sh;
}
function deskScore_(q) {
  if (!/^[\w-]{16,60}$/.test(q.key)) throw new Error('Bad request');
  const name = deskText_(q.name, 60), phone = deskText_(q.phone, 10);
  if (!name || !/^\d{10}$/.test(phone)) throw new Error('Name and 10-digit mobile are required');
  return locked_(function () {
    const sh = scoreSheet_(), rows = sh.getDataRange().getValues().slice(1), at = {};
    rows.forEach(function (r, i) { if (r[0] === q.key) { at[r[3]] = i; r[1] = name; r[2] = phone; } });
    (q.results || []).slice(0, 50).forEach(function (t) {
      const test = deskText_(t.test, 100), max = Number(t.max), score = Math.max(0, Number(t.score));
      if (!test || !(max > 0 && max <= 1000) || !(score <= max)) return;
      const row = [q.key, name, phone, test, score, max, deskNow_()], i = at[test];
      if (i === undefined) { if (rows.length < 20000) at[test] = rows.push(row) - 1; }
      else if (score / max > rows[i][4] / rows[i][5]) rows[i] = row;
    });
    if (rows.length) sh.getRange(2, 1, rows.length, 7).setValues(rows.map(function (r) {
      return [r[0], "'" + r[1], "'" + r[2], "'" + r[3], r[4], r[5], "'" + r[6]];
    }));
    return true;
  });
}
// Rank: total points, then accuracy, then number of tests. Mobile numbers are for staff only.
function deskRank_(q) {
  const staff = q.pin ? deskRole_(q.pin) : '', map = {};
  scoreSheet_().getDataRange().getValues().slice(1).forEach(function (r) {
    const s = map[r[0]] || (map[r[0]] = { key: r[0], name: String(r[1]), phone: String(r[2]), points: 0, max: 0, tests: 0 });
    s.points += Number(r[4]); s.max += Number(r[5]); s.tests++;
  });
  const all = Object.keys(map).map(function (k) {
    const s = map[k]; s.accuracy = Math.round(100 * s.points / s.max); return s;
  }).sort(function (a, b) { return b.points - a.points || b.accuracy - a.accuracy || b.tests - a.tests; });
  return all.map(function (s, i) {
    const words = s.name.split(/\s+/);
    return { rank: i + 1, me: s.key === q.key, points: s.points, accuracy: s.accuracy, tests: s.tests,
      name: staff ? s.name : words[0] + (words[1] ? ' ' + words[1].charAt(0) + '.' : ''), phone: staff ? s.phone : '' };
  }).filter(function (s) { return staff || s.rank <= 50 || s.me; });
}

// Every attempt, and study engagement (opens and time) per student and item.
const LOG_HEAD = { attempts: ['Key', 'Name', 'Mobile', 'Test', 'Score', 'Max', 'Saved on'], activity: ['Key', 'Name', 'Mobile', 'Section / material', 'Times opened', 'Seconds', 'Last used'] };
function logSheet_(name) {
  const ss = deskSheet_().getParent();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(LOG_HEAD[name]);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 7).setBackground('#1558c5').setFontColor('#ffffff').setFontWeight('bold');
    sh.setColumnWidth(2, 180).setColumnWidth(4, 320);
    sh.hideColumns(1);
  }
  return sh;
}
function logRows_(name) { return logSheet_(name).getDataRange().getValues().slice(1); }
function logSave_(sh, from, rows) {
  if (rows.length) sh.getRange(from, 1, rows.length, 7).setValues(rows.map(function (r) {
    return [r[0], "'" + r[1], "'" + r[2], "'" + r[3], r[4], r[5], "'" + r[6]];
  }));
}
function deskTrack_(q) {
  if (!/^[\w-]{16,60}$/.test(q.key)) throw new Error('Bad request');
  const name = deskText_(q.name, 60), phone = deskText_(q.phone, 10);
  if (!name || !/^\d{10}$/.test(phone)) throw new Error('Name and 10-digit mobile are required');
  return locked_(function () {
    const log = logRows_('attempts');
    const add = (q.history || []).slice(0, 100).map(function (t) {
      return [q.key, name, phone, deskText_(t.test, 100), Number(t.score) || 0, Number(t.max) || 0, deskNow_()];
    });
    if (log.length < 50000) logSave_(logSheet_('attempts'), log.length + 2, add);
    const rows = logRows_('activity'), at = {};
    rows.forEach(function (r, i) { if (r[0] === q.key) at[r[3]] = i; });
    (q.activity || []).slice(0, 60).forEach(function (a) {
      const item = deskText_(a.item, 100), opens = Math.min(Math.max(0, Number(a.opens) || 0), 500), secs = Math.min(Math.max(0, Number(a.secs) || 0), 36000);
      if (!item) return;
      let i = at[item];
      if (i === undefined) { if (rows.length >= 50000) return; i = at[item] = rows.push([q.key, name, phone, item, 0, 0, '']) - 1; }
      rows[i] = [q.key, name, phone, item, Number(rows[i][4]) + opens, Number(rows[i][5]) + secs, deskNow_()];
    });
    logSave_(logSheet_('activity'), 2, rows);
    return true;
  });
}
// Staff see every student. A student sees only their own line.
function deskReport_(q) {
  const staff = q.pin ? deskRole_(q.pin) : '', map = {};
  const get = function (r) {
    return map[r[0]] || (map[r[0]] = { key: r[0], name: String(r[1]), phone: String(r[2]), opens: 0, secs: 0, attempts: 0, got: 0, max: 0, items: [] });
  };
  logRows_('activity').forEach(function (r) {
    const s = get(r); s.opens += Number(r[4]); s.secs += Number(r[5]);
    s.items.push({ item: String(r[3]), opens: Number(r[4]), minutes: Math.round(r[5] / 60) });
  });
  logRows_('attempts').forEach(function (r) { const s = get(r); s.attempts++; s.got += Number(r[4]); s.max += Number(r[5]); });
  return Object.keys(map).filter(function (k) { return staff || k === q.key; }).map(function (k) {
    const s = map[k];
    return { name: s.name, phone: s.phone, opens: s.opens, minutes: Math.round(s.secs / 60), attempts: s.attempts,
      accuracy: s.max ? Math.round(100 * s.got / s.max) : 0, items: s.items.sort(function (a, b) { return b.opens - a.opens; }).slice(0, 10) };
  }).sort(function (a, b) { return b.minutes - a.minutes; });
}
