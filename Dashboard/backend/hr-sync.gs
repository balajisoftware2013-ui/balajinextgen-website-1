/* ═══ HR SYNC (2026-12-03) — HR dashboard reads the employee master + salary history from the client database ═══
   HR_SYNC_GET  → { employees:[…], payroll:{ "Oct_2026": {month,year,date,entries:[…]} }, counts }
   Sheets (first one found is used, so a client can rename later without a code change):
     MASTER DB       : HR_EMPLOYEE_MASTER | HR_EMPLOYEE_IMPORT_OCT26
     TRANSACTION DB  : HR_PAYROLL_MASTER  | HR_PAYROLL_IMPORT_OCT26
   Read only. Owner / admin / HR / manager / accounts only. */
var BNX_HR_ROLE_RE = /OWNER|ADMIN|SUPER|DEVELOPER|HR|MANAGER|MD|CEO|ACCOUNT/i;
var BNX_HR_EMP_SHEETS = ['HR_EMPLOYEE_MASTER', 'HR_EMPLOYEE_IMPORT_OCT26'];
var BNX_HR_PAY_SHEETS = ['HR_PAYROLL_MASTER', 'HR_PAYROLL_IMPORT_OCT26'];
var BNX_HR_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function bnxHrSync_(session, action, p) {
  var role = String(session.ROLE || session.ROLE_NAME || '');
  if (!BNX_HR_ROLE_RE.test(role)) return { success: false, error: 'Only owner / admin / HR can open HR data' };
  var cid = String(session.CLIENT_ID || '').toUpperCase();
  if (action !== 'HR_SYNC_GET') return { success: false, error: 'Unknown HR action' };
  try {
    var emp = bnxHrRead_(bnxPqDb_(cid, 'MASTER'), BNX_HR_EMP_SHEETS);
    var pay = bnxHrRead_(bnxPqDb_(cid, 'TRANSACTION'), BNX_HR_PAY_SHEETS);
    var employees = emp.rows.filter(function (o) { return o.EMPLOYEE_ID && (!o.CLIENT_ID || String(o.CLIENT_ID).toUpperCase() === cid); }).map(bnxHrEmpOut_);
    var names = {}; employees.forEach(function (e) { names[e.id] = e.name; });
    var months = {};
    pay.rows.forEach(function (o) {
      if (!o.EMPLOYEE_ID || (o.CLIENT_ID && String(o.CLIENT_ID).toUpperCase() !== cid)) return;
      var ym = bnxHrYm_(o.MONTH_KEY || o.PAYROLL_MONTH); if (!ym) return;
      var key = BNX_HR_MON[Number(ym.slice(5, 7)) - 1] + '_' + ym.slice(0, 4);
      if (!months[key]) months[key] = { month: BNX_HR_MON[Number(ym.slice(5, 7)) - 1], year: ym.slice(0, 4), date: ym + '-01', fromServer: true, entries: [] };
      var n = function (k) { var v = Number(o[k]); return isFinite(v) ? v : 0; };
      var pf = n('PF'), esi = n('ESI'), pt = n('PROF_TAX'), lwf = n('LWF'), adv = n('ADVANCE_RECOVERY');
      var stat = n('STATUTORY_DEDUCTIONS') || (pf + esi + pt + lwf);
      months[key].entries.push({
        name: String(o.EMPLOYEE_NAME || names[o.EMPLOYEE_ID] || o.EMPLOYEE_ID), empId: String(o.EMPLOYEE_ID), code: String(o.EMP_CODE || ''),
        payDays: n('TOTAL_DAYS') || n('PAID_DAYS'), presentDays: n('PAID_DAYS') || n('PRESENT_DAYS'), absent: n('ABSENT_LWP'),
        basic: n('BASIC'), hra: n('HRA'), conv: n('TRAVEL_ALLOWANCE'), otherAllow: n('STAT_WAGE_ADJ') + n('OVERTIME'),
        gross: n('GROSS_EARNINGS'), pf: pf, esi: esi, pt: pt, lwf: lwf, advance: adv, tds: 0,
        totalDed: stat + adv, netPay: n('NET_PAYABLE'), erPF: n('ER_PF'), erESIC: n('ER_ESI'), ctc: n('CTC')
      });
    });
    return { success: true, clientId: cid, employees: employees, payroll: months,
      counts: { employees: employees.length, active: employees.filter(function (e) { return e.active; }).length, months: Object.keys(months).length },
      sheets: { employees: emp.name, payroll: pay.name } };
  } catch (e) {
    return { success: false, error: 'HR data could not be read: ' + (e && e.message || e) };
  }
}

function bnxHrRead_(ss, names) {
  for (var i = 0; i < names.length; i++) {
    var sh = ss.getSheetByName(names[i]); if (!sh || sh.getLastRow() < 2) continue;
    var v = sh.getDataRange().getValues(), h = v.shift().map(function (x) { return String(x || '').trim().toUpperCase(); });
    return { name: names[i], rows: v.map(function (r) { var o = {}; h.forEach(function (k, j) { if (k) o[k] = r[j]; }); return o; }) };
  }
  return { name: '', rows: [] };
}
function bnxHrYm_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM');
  var t = String(v || ''); var m = t.match(/^(\d{4})-(\d{2})/); return m ? m[1] + '-' + m[2] : '';
}
function bnxHrDay_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd');
  var t = String(v || '').trim(), m = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? m[3] + '-' + m[2] + '-' + m[1] : t;
}
function bnxHrEmpOut_(o) {
  var n = function (k) { var v = Number(o[k]); return isFinite(v) ? v : 0; };
  var st = String(o.STATUS || '').toUpperCase();
  var active = st ? st === 'ACTIVE' : !/LEFT|INACTIVE|NOT_IN/i.test(String(o.REVIEW_STATUS || ''));
  var g = String(o.GENDER || '').toUpperCase();
  return {
    id: String(o.EMPLOYEE_ID), code: String(o.EMP_CODE || ''), name: String(o.EMPLOYEE_NAME || ''), dept: String(o.DEPARTMENT || ''), desig: String(o.DESIGNATION || ''),
    mobile: String(o.MOBILE || ''), email: String(o.EMAIL || ''), gender: g === 'F' ? 'Female' : g === 'M' ? 'Male' : '', state: 'West Bengal',
    doj: bnxHrDay_(o.DOJ), dob: bnxHrDay_(o.DOB), dor: bnxHrDay_(o.DOR), pan: String(o.PAN || ''), uan: String(o.UAN || ''), esino: String(o.ESI_NO || ''),
    bank: String(o.ACCOUNT_NO || ''), bankName: String(o.BANK_NAME || ''), ifsc: String(o.IFSC || ''),
    gross: n('FIXED_GROSS_SALARY'), basic: n('BASIC'), hra: n('HRA'), conv: n('TRAVEL_ALLOWANCE'), other: n('STAT_WAGE_ADJ'),
    pf: n('PF_EE'), esi: n('ESI_EE'), pt: n('PROF_TAX'), tds: 0, advance: 0, pfApplicable: n('PF_EE') > 0,
    erPF: n('ER_PF'), erAdmin: 0, erEDLI: 0, erESIC: n('ER_ESI'), ctc: n('CTC_MONTH'), netPay: n('NET_FULL_MONTH'),
    totalDedn: n('PF_EE') + n('ESI_EE') + n('PROF_TAX'), regime: 'new', exemptions: 0, hraExempt: 0,
    active: active, status: st || (active ? 'ACTIVE' : 'INACTIVE'), userId: String(o.USER_ID || ''), oldCodes: String(o.OLD_CODES || ''),
    lastPayMonth: bnxHrYm_(o.LAST_PAY_MONTH), review: String(o.REVIEW_STATUS || '')
  };
}
