// Balaji Education Hub backend. Set Script property ADMIN_PIN before deploying.
const TYPES = ['videos', 'batches', 'lectures', 'questions', 'doubts'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Balaji Education Hub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(type) {
  if (TYPES.indexOf(type) < 0) throw new Error('Unknown type');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(type) || ss.insertSheet(type);
}
function rows_(type) {
  const sh = sheet_(type), n = sh.getLastRow();
  return n ? sh.getRange(1, 1, n, 2).getValues() : [];
}
function checkPin(pin) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  if (!real || String(pin) !== real) throw new Error('Wrong admin PIN');
  return true;
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function getData() {
  const out = {};
  TYPES.forEach(function (t) {
    out[t] = rows_(t).map(function (r) { return JSON.parse(r[1]); });
  });
  return out;
}
function addItem(type, item, pin) {
  checkPin(pin);
  if (type === 'doubts') throw new Error('Use addDoubt');
  locked_(function () {
    item.id = item.id || Utilities.getUuid();
    sheet_(type).appendRow([item.id, JSON.stringify(item)]);
  });
  return getData();
}
function removeVideo(id, pin) {
  checkPin(pin);
  locked_(function () {
    const i = rows_('videos').findIndex(function (r) { return String(r[0]) === id; });
    if (i >= 0) sheet_('videos').deleteRow(i + 1);
  });
  return getData();
}
function addDoubt(text) {
  text = String(text).trim().slice(0, 1000);
  if (text) locked_(function () {
    const d = { id: Utilities.getUuid(), q: text, a: '' };
    sheet_('doubts').appendRow([d.id, JSON.stringify(d)]);
  });
  return getData();
}
function replyDoubt(id, answer, pin) {
  checkPin(pin);
  locked_(function () {
    const rows = rows_('doubts');
    const i = rows.findIndex(function (r) { return String(r[0]) === id; });
    if (i < 0) return;
    const d = JSON.parse(rows[i][1]);
    d.a = String(answer).slice(0, 2000);
    sheet_('doubts').getRange(i + 1, 2).setValue(JSON.stringify(d));
  });
  return getData();
}

// Students are kept in their own tab and are only readable with the admin PIN.
const COLS = ['roll','date','name','parent','phone','pphone','school','address','batch','fee','coupon','payable'];
const FEES={c_tally:999,c_gst:999,c_excel:999,c_erp:999,c_tax:999,c_digital:999,c_all:2999};
const COUPONS={};
function studentSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('students');
  if (!sh) { sh = ss.insertSheet('students'); sh.appendRow(COLS); sh.setFrozenRows(1); }
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  return sh;
}
function students_() {
  return studentSheet_().getDataRange().getDisplayValues().slice(1).map(function (r) {
    const s = {}; COLS.forEach(function (k, i) { s[k] = r[i]; }); return s;
  });
}
function register(d) {
  const clean = {};
  COLS.forEach(function (k) { clean[k] = String((d && d[k]) || '').trim().slice(0, 100); });
  if (!clean.name || !/^\d{10}$/.test(clean.phone)) throw new Error('Name and 10-digit mobile are required');
  if (!FEES[clean.batch] && !rows_('batches').some(function (r) { return String(r[0]) === clean.batch; })) throw new Error('This batch is not open yet');
  return locked_(function () {
    const all = students_();
    const old = all.filter(function (s) { return s.phone === clean.phone && s.batch === clean.batch && s.name.toLowerCase() === clean.name.toLowerCase(); })[0];
    if (old) return old.roll;
    clean.roll = 'BC' + (1001 + all.length);
    clean.date = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy');
    clean.fee = 'Due';
    clean.payable = FEES[clean.batch] ? String(FEES[clean.batch] * (100 - (COUPONS[clean.coupon] || 0)) / 100) : '';
    // The leading apostrophe stores input as text, never as a formula.
    studentSheet_().appendRow(COLS.map(function (k) { return "'" + clean[k]; }));
    return clean.roll;
  });
}
function getStudents(pin) { checkPin(pin); return students_(); }
function toggleFee(roll, pin) {
  checkPin(pin);
  locked_(function () {
    const all = students_();
    const i = all.findIndex(function (s) { return s.roll === roll; });
    if (i >= 0) studentSheet_().getRange(i + 2, COLS.indexOf('fee') + 1).setValue(all[i].fee === 'Paid' ? 'Due' : 'Paid');
  });
  return students_();
}

// Run once from the Apps Script editor. Safe to run again: it keeps your data.
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  TYPES.forEach(function (t) {
    const sh = sheet_(t); // no header row here: the app reads data from row 1
    sh.setColumnWidth(1, 260).setColumnWidth(2, 600).setTabColor('#e0a21a');
  });

  const st = studentSheet_();
  st.getRange(1, 1, 1, COLS.length).setValues([COLS])
    .setBackground('#b80d12').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
  st.setFrozenRows(1);
  st.setFrozenColumns(3);
  st.setRowHeight(1, 32);
  st.setTabColor('#b80d12');
  [90, 100, 180, 160, 110, 110, 180, 240, 120, 70, 100, 90].forEach(function (w, i) { st.setColumnWidth(i + 1, w); });
  const body = st.getRange(2, 1, st.getMaxRows() - 1, COLS.length);
  body.setVerticalAlignment('middle').setWrap(true);
  st.getBandings().forEach(function (b) { b.remove(); });
  st.getRange(1, 1, st.getMaxRows(), COLS.length)
    .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false)
    .setHeaderRowColor('#b80d12');
  if (st.getFilter()) st.getFilter().remove();
  st.getRange(1, 1, st.getMaxRows(), COLS.length).createFilter();
  const fee = st.getRange('J2:J');
  const rule = function (text, bg, color) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text)
      .setBackground(bg).setFontColor(color).setRanges([fee]).build();
  };
  st.setConditionalFormatRules([rule('Paid', '#d9f2e3', '#14663f'), rule('Due', '#fde2e1', '#a11212')]);

  const d = ss.getSheetByName('Dashboard') || ss.insertSheet('Dashboard', 0);
  d.getRange('A1:B1').merge().setValue('Balaji Education Hub: Admissions')
    .setBackground('#000000').setFontColor('#f2b32a').setFontSize(16).setFontWeight('bold').setHorizontalAlignment('center');
  d.getRange('A2:A6').setValues([['Total admissions'], ['Fees paid (students)'], ['Fees due (students)'], ['Amount received ₹'], ['Amount pending ₹']]).setFontWeight('bold');
  d.getRange('B2:B6').setFormulas([
    ['=COUNTA(students!A2:A)'],
    ['=COUNTIF(students!J2:J,"Paid")'],
    ['=COUNTIF(students!J2:J,"Due")'],
    ['=ARRAYFORMULA(SUM(IF(students!J2:J="Paid",IFERROR(VALUE(students!L2:L),0),0)))'],
    ['=ARRAYFORMULA(SUM(IF(students!J2:J="Due",IFERROR(VALUE(students!L2:L),0),0)))']
  ]).setHorizontalAlignment('right').setFontSize(14);
  d.getRange('B5:B6').setNumberFormat('₹#,##0');
  d.getRange('A1:B6').setBorder(true, true, true, true, true, true, '#e0a21a', SpreadsheetApp.BorderStyle.SOLID);
  d.setColumnWidth(1, 240).setColumnWidth(2, 180).setTabColor('#000000');
}

// AI helper. Set Script property GEMINI_KEY (from Google AI Studio). Optional: GEMINI_MODEL.
const AI_DAILY_LIMIT = 100; // shared by all visitors, protects your quota
function aiAsk(prompt, excel) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_KEY');
  if (!key) throw new Error('AI is not set up yet (GEMINI_KEY missing)');
  locked_(function () {
    const day = 'AI_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd');
    const n = Number(props.getProperty(day) || 0);
    if (n >= AI_DAILY_LIMIT) throw new Error('Today\'s AI limit is over. Try tomorrow.');
    props.setProperty(day, String(n + 1));
  });
  const rule = excel
    ? 'Return only JSON {"rows":[[...]]} for one Excel sheet. First row is headers. Formulas are strings starting with =.'
    : 'You are a helper for accounting, GST, Tally and Excel students. Answer briefly in plain text.';
  const body = { systemInstruction: { parts: [{ text: rule }] },
    contents: [{ parts: [{ text: String(prompt).slice(0, 1500) }] }] };
  if (excel) body.generationConfig = { responseMimeType: 'application/json' };
  const model = props.getProperty('GEMINI_MODEL') || 'gemini-3.8-flash';
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
    payload: JSON.stringify(body), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('AI error ' + res.getResponseCode() + '. Try again later.');
  const c = (JSON.parse(res.getContentText()).candidates || [])[0];
  if (!c || !c.content) throw new Error('AI gave no answer');
  return c.content.parts.map(function (p) { return p.text || ''; }).join('');
}
