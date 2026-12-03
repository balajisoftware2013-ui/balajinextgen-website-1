/* ═══ einvoice.gs — GST e-Invoice (IRN) without a GSP   2026-12-04 ═══
   New file. Does not change Code.gs. No doGet/doPost (zz_FINAL_ROUTER answers EINV_DATA / EINV_SAVE).

   Flow (works today, no extra cost):
     Dashboard › Billing › Service Invoice (B2B) › "📄 e-Invoice (IRN)"
       1. Load      → EINV_DATA  : seller (COMPANY_SETTINGS) + B2B documents of the period
                                    (SERVICE_INVOICE rows + restaurant bills of a customer with a GSTIN)
                                    + their IRN status from EINVOICE_REGISTER
       2. Download JSON (NIC schema 1.1) → upload on einvoice1.gst.gov.in › e-Invoice › Bulk Upload
       3. Import the result file from the portal (IRN, Ack No, Ack Date, Signed QR) → EINV_SAVE
       4. Print e-Invoice: invoice + IRN + Ack + QR code
   Later a GSP can be plugged in behind the same screen (EINV_SAVE stays the same).

   Sheet EINVOICE_REGISTER (TRANSACTION DB, created on first save):
     DOC_NO · DOC_TYPE · DOC_DATE · BUYER_GSTIN · TOTAL · IRN · ACK_NO · ACK_DATE · SIGNED_QR · STATUS · UPDATED_BY · UPDATED_AT
   No e-invoice portal password is stored anywhere in the ERP. */

var BNX_EINV_REG = 'EINVOICE_REGISTER';
var BNX_EINV_COLS = ['DOC_NO', 'DOC_TYPE', 'DOC_DATE', 'BUYER_GSTIN', 'BUYER_NAME', 'TOTAL', 'IRN', 'ACK_NO', 'ACK_DATE', 'SIGNED_QR', 'STATUS', 'UPDATED_BY', 'UPDATED_AT'];

function bnxEinvCid_(s) { var c = s && (s.CLIENT_ID || s.clientId); if (!c) throw new Error('Session has no client'); return String(c); }
function bnxEinvTx_(cid) { return SpreadsheetApp.openById(bnxGetClientDbIds_(cid).TRANSACTION); }
function bnxEinvMs_(cid) { return SpreadsheetApp.openById(bnxGetClientDbIds_(cid).MASTER); }
function bnxEinvYmd_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Kolkata', 'yyyy-MM-dd');
  var t = String(v == null ? '' : v).trim(), m;
  if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
  if ((m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function bnxEinvRows_(sh) {
  if (!sh || sh.getLastRow() < 2) return { h: [], rows: [] };
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var h = v.shift().map(function (x) { return String(x || '').trim().toUpperCase(); });
  return { h: h, rows: v };
}
function bnxEinvObj_(h, r) { var o = {}; for (var i = 0; i < h.length; i++) if (h[i] && !(h[i] in o)) o[h[i]] = r[i]; return o; }
function bnxEinvN_(v) { var n = Number(String(v == null ? '' : v).replace(/[,₹\s]/g, '')); return isFinite(n) ? n : 0; }

/* rows of one sheet whose date column is inside [from,to] — reads the date column first, then only the block that matters */
function bnxEinvWindow_(sh, dateCols, from, to) {
  if (!sh || sh.getLastRow() < 2) return { h: [], rows: [] };
  var lc = sh.getLastColumn(), lr = sh.getLastRow();
  var h = sh.getRange(1, 1, 1, lc).getValues()[0].map(function (x) { return String(x || '').trim().toUpperCase(); });
  var dc = -1; for (var i = 0; i < dateCols.length && dc < 0; i++) dc = h.indexOf(dateCols[i]);
  if (dc < 0) return bnxEinvRows_(sh);
  var dv = sh.getRange(2, dc + 1, lr - 1, 1).getValues(), lo = -1, hi = -1;
  for (var r = 0; r < dv.length; r++) { var d = bnxEinvYmd_(dv[r][0]); if (d && d >= from && d <= to) { if (lo < 0) lo = r; hi = r; } }
  if (lo < 0) return { h: h, rows: [] };
  var rows = sh.getRange(lo + 2, 1, hi - lo + 1, lc).getValues().filter(function (row) { var d = bnxEinvYmd_(row[dc]); return d && d >= from && d <= to; });
  return { h: h, rows: rows };
}

function bnxEinvData_(s, p) {
  try {
    p = p || {};
    var cid = bnxEinvCid_(s), from = bnxEinvYmd_(p.from), to = bnxEinvYmd_(p.to || p.from);
    if (!from || !to) return { success: false, error: 'Choose a From and To date' };
    var tx = bnxEinvTx_(cid), ms = bnxEinvMs_(cid), docs = [];

    /* seller */
    var seller = {};
    try {
      var cs = bnxEinvRows_(ms.getSheetByName('COMPANY_SETTINGS'));
      var row = cs.rows.filter(function (r) { return String(r[cs.h.indexOf('CLIENT_ID')] || cid) === cid; })[0] || cs.rows[0];
      if (row) { var o = bnxEinvObj_(cs.h, row); seller = { name: String(o.COMPANY_NAME || o.NAME || ''), gstin: String(o.GST_NUMBER || o.GSTIN || o.GST_NO || '').trim().toUpperCase(), address: String(o.ADDRESS || ''), phone: String(o.PHONE || o.MOBILE || ''), email: String(o.EMAIL || ''), pin: String(o.PINCODE || o.PIN || o.PIN_CODE || '') }; }
    } catch (e) {}

    /* 1) service invoices (B2B) */
    try {
      var sv = bnxEinvWindow_(tx.getSheetByName('SERVICE_INVOICE'), ['INVOICE_DATE'], from, to);
      sv.rows.forEach(function (r) {
        var o = bnxEinvObj_(sv.h, r);
        if (String(o.STATUS || '').toUpperCase() === 'CANCELLED') return;
        var g = String(o.CUSTOMER_GSTIN || '').trim().toUpperCase(); if (!g) return;
        var lines = []; try { lines = JSON.parse(o.LINES_JSON || '[]') || []; } catch (e) {}
        if (!lines.length) lines = [{ desc: o.DESCRIPTION, sac: o.SAC, amount: o.TAXABLE }];
        docs.push({ kind: 'SVC', no: String(o.INVOICE_NO || ''), date: bnxEinvYmd_(o.INVOICE_DATE), buyer: { name: String(o.CUSTOMER_NAME || ''), gstin: g, address: String(o.CUSTOMER_ADDRESS || ''), pos: String(o.PLACE_OF_SUPPLY || '').replace(/\.0$/, '') },
          rate: bnxEinvN_(o.GST_RATE), rcm: String(o.REVERSE_CHARGE || 'N').toUpperCase() === 'Y',
          lines: lines.map(function (l) { return { desc: String(l.desc || o.DESCRIPTION || 'Service'), hsn: String(l.sac || o.SAC || '').replace(/\.0$/, ''), qty: 1, rate: bnxEinvN_(l.amount), amount: bnxEinvN_(l.amount), disc: 0, gstRate: bnxEinvN_(o.GST_RATE), service: true }; }),
          taxable: bnxEinvN_(o.TAXABLE), cgst: bnxEinvN_(o.CGST), sgst: bnxEinvN_(o.SGST), igst: bnxEinvN_(o.IGST), total: bnxEinvN_(o.TOTAL) });
      });
    } catch (e) { Logger.log('einv svc: ' + e); }

    /* 2) restaurant bills to a customer with a GSTIN */
    try {
      var cm = {}, cmr = bnxEinvRows_(ms.getSheetByName('CUSTOMER_MASTER'));
      cmr.rows.forEach(function (r) { var o = bnxEinvObj_(cmr.h, r); var g = String(o.GSTIN || o.GST_NUMBER || o.GST_NO || '').trim().toUpperCase(); if (o.CUSTOMER_ID && g) cm[String(o.CUSTOMER_ID)] = { gstin: g, name: String(o.CUSTOMER_NAME || o.NAME || ''), address: String(o.ADDRESS || ''), pin: String(o.PINCODE || o.PIN || '') }; });
      var bm = bnxEinvWindow_(tx.getSheetByName('BILL_MASTER'), ['BILL_DATE', 'BUSINESS_DATE'], from, to), want = {};
      bm.rows.forEach(function (r) {
        var o = bnxEinvObj_(bm.h, r);
        if (/CANCEL/i.test(String(o.BILL_STATUS || ''))) return;
        var c = cm[String(o.CUSTOMER_ID || '')] || null, g = String(o.CUSTOMER_GST_NUMBER || o.CUSTOMER_GSTIN || (c && c.gstin) || '').trim().toUpperCase();
        if (!/^[0-9]{2}[0-9A-Z]{13}$/.test(g)) return;
        var d = { kind: 'BILL', id: String(o.BILL_ID || ''), no: String(o.BILL_NUMBER || ''), date: bnxEinvYmd_(o.BILL_DATE), buyer: { name: String(o.CUSTOMER_NAME || (c && c.name) || ''), gstin: g, address: c ? c.address : '', pin: c ? c.pin : '', pos: '' },
          rate: 5, rcm: false, lines: [], billDisc: bnxEinvN_(o.BILL_DISCOUNT), sc: bnxEinvN_(o.SERVICE_CHARGE_AMOUNT), scGst: bnxEinvN_(o.SERVICE_CHARGE_GST_PCT) || 5,
          taxable: bnxEinvN_(o.TAXABLE_AMOUNT || o.SUBTOTAL_AFTER_ITEM_DISCOUNT), tax: bnxEinvN_(o.TAX_AMOUNT), roundOff: bnxEinvN_(o.ROUND_OFF), total: bnxEinvN_(o.GRAND_TOTAL) };
        want[d.id] = d; docs.push(d);
      });
      if (Object.keys(want).length) {
        var hsn = {}, im = bnxEinvRows_(ms.getSheetByName('ITEM_MASTER'));
        im.rows.forEach(function (r) { var o = bnxEinvObj_(im.h, r); if (o.ITEM_ID) hsn[String(o.ITEM_ID)] = String(o.HSN_CODE || o.HSN || '').replace(/\.0$/, ''); });
        var bi = bnxEinvRows_(tx.getSheetByName('BILL_ITEMS'));
        bi.rows.forEach(function (r) {
          var o = bnxEinvObj_(bi.h, r), d = want[String(o.BILL_ID || '')]; if (!d) return;
          var q = bnxEinvN_(o.QUANTITY) || 1, rate = bnxEinvN_(o.RATE), amt = bnxEinvN_(o.LINE_TOTAL) || q * rate;
          var grp = String(o.ITEM_GROUP_NAME || o.CATEGORY || '').toUpperCase(), tr = bnxEinvN_(o.TAX_RATE);
          d.lines.push({ desc: String(o.ITEM_NAME || ''), hsn: hsn[String(o.ITEM_ID || '')] || '996331', qty: q, rate: rate, amount: q * rate, disc: Math.max(0, q * rate - amt), gstRate: tr,
            nonGst: /LIQUOR|BAR|BEER|WINE/.test(grp) && !tr, service: true });
        });
      }
    } catch (e) { Logger.log('einv bills: ' + e); }

    /* 3) IRN register */
    var reg = {};
    try {
      var rg = bnxEinvRows_(tx.getSheetByName(BNX_EINV_REG));
      rg.rows.forEach(function (r) { var o = bnxEinvObj_(rg.h, r); if (o.DOC_NO) reg[String(o.DOC_NO)] = { irn: String(o.IRN || ''), ackNo: String(o.ACK_NO || ''), ackDate: String(o.ACK_DATE || ''), signedQr: String(o.SIGNED_QR || ''), status: String(o.STATUS || '') }; });
    } catch (e) {}
    docs.forEach(function (d) { d.irn = reg[d.no] || null; });
    docs.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no < b.no ? -1 : 1); });
    return { success: true, data: { seller: seller, docs: docs, from: from, to: to } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}

/* rows: [{docNo, docType, docDate, buyerGstin, buyerName, total, irn, ackNo, ackDate, signedQr, status}] — upsert by DOC_NO */
function bnxEinvSave_(s, p) {
  var lock = LockService.getScriptLock();
  try {
    var cid = bnxEinvCid_(s), rows = (p && p.rows) || [];
    if (!rows.length) return { success: false, error: 'Nothing to save' };
    if (!lock.tryLock(20000)) return { success: false, error: 'Busy — try again' };
    var ss = bnxEinvTx_(cid), sh = ss.getSheetByName(BNX_EINV_REG);
    if (!sh) { sh = ss.insertSheet(BNX_EINV_REG); sh.getRange(1, 1, 1, BNX_EINV_COLS.length).setValues([BNX_EINV_COLS]).setFontWeight('bold'); sh.setFrozenRows(1); }
    var lr = sh.getLastRow(), idx = {};
    if (lr > 1) sh.getRange(2, 1, lr - 1, 1).getValues().forEach(function (r, i) { idx[String(r[0])] = i + 2; });
    var who = String(s.USER_NAME || s.USERNAME || s.NAME || s.USER_ID || ''), now = new Date(), add = [], upd = 0;
    rows.forEach(function (x) {
      var no = String(x.docNo || '').trim(); if (!no) return;
      var v = [no, x.docType || '', x.docDate || '', x.buyerGstin || '', x.buyerName || '', Number(x.total) || 0, x.irn || '', String(x.ackNo || ''), x.ackDate || '', x.signedQr || '', x.status || (x.irn ? 'GENERATED' : ''), who, now];
      if (idx[no]) { sh.getRange(idx[no], 1, 1, v.length).setValues([v]); upd++; } else add.push(v);
    });
    if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, BNX_EINV_COLS.length).setValues(add);
    return { success: true, data: { added: add.length, updated: upd } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
  finally { try { lock.releaseLock(); } catch (e) {} }
}
