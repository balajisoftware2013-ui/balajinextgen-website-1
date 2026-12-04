/* ═══ wa-groups.gs — send DSR / reports into a WhatsApp GROUP from the business number (Meta Cloud API Groups API)  2026-12-04 ═══
   New file. Router answers WA_GROUP_LIST / WA_GROUP_CREATE / WA_GROUP_SET / WA_GROUP_SEND.
   Meta rules (Groups API): the group must be CREATED BY the business number through the API (an existing phone group cannot
   be used); people join with the invite link (max 8 participants per group); text, image and document messages are allowed.
   Uses the same Meta settings as the rest of WhatsApp: Script Properties META_WA_TOKEN / META_WA_PHONE_ID (per client via bnxWaaProp_).
   Every message carries "Sent by <name>" so the group sees who sent it. */

function bnxWgCfg_(cid) {
  var token = bnxWaaProp_(cid, 'META_WA_TOKEN'), pid = String(bnxWaaProp_(cid, 'META_WA_PHONE_ID') || '').trim(), ver = String(bnxWaaProp_(cid, 'META_WA_VERSION') || 'v23.0');
  if (!/^v\d+\.\d+$/.test(ver)) ver = 'v23.0';
  if (!token || !/^\d{8,25}$/.test(pid)) throw new Error('WhatsApp Cloud API not set up for this client (Settings › Integrations › WhatsApp)');
  return { token: token, pid: pid, base: 'https://graph.facebook.com/' + ver + '/', H: { Authorization: 'Bearer ' + token } };
}
function bnxWgCall_(c, method, path, body) {
  var o = { method: method, headers: c.H, muteHttpExceptions: true };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(c.base + path, o), j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
  if (r.getResponseCode() >= 300 || j.error) throw new Error(String((j.error && (j.error.error_data && j.error.error_data.details || j.error.message)) || ('Meta HTTP ' + r.getResponseCode())).slice(0, 300));
  return j;
}
function bnxWgRole_(s) { return /^(SUPER_ADMIN|DEVELOPER|OWNER|ADMIN|MANAGER|ACCOUNTANT|MD|CEO)$/.test(String(s.ROLE || s.USER_ROLE || '').toUpperCase()); }
function bnxWgKey_(cid) { return 'BNX_WA_DSR_GROUP_' + cid; }
function bnxWgDefault_(cid) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(bnxWgKey_(cid)) || 'null'); } catch (e) { return null; } }

function bnxWaGroupList_(s, p) {
  try {
    var cid = String(s.CLIENT_ID || ''), c = bnxWgCfg_(cid), j = bnxWgCall_(c, 'get', c.pid + '/groups?limit=100');
    var groups = ((j.data && j.data.groups) || j.data || []).map(function (g) { return { id: g.id, subject: g.subject || '', created: g.created_at || '' }; });
    return { success: true, data: { groups: groups, defaultGroup: bnxWgDefault_(cid) } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
function bnxWaGroupCreate_(s, p) {
  try {
    if (!bnxWgRole_(s)) return { success: false, error: 'Only Owner / Admin / Manager can create groups' };
    var cid = String(s.CLIENT_ID || ''), c = bnxWgCfg_(cid), subject = String(p.subject || '').trim().slice(0, 128);
    if (!subject) return { success: false, error: 'Group name needed' };
    var j = bnxWgCall_(c, 'post', c.pid + '/groups', { messaging_product: 'whatsapp', subject: subject, description: String(p.description || 'Daily reports from Balaji NextGen ERP').slice(0, 2048), join_approval_mode: 'auto_approve' });
    var id = j.id || (j.group && j.group.id) || '';
    if (!id) { Utilities.sleep(2500); var L = bnxWaGroupList_(s, {}); if (L.success) { var m = L.data.groups.filter(function (g) { return g.subject === subject; }).pop(); if (m) id = m.id; } }
    var link = ''; if (id) { try { link = bnxWgCall_(c, 'get', id + '/invite_link').invite_link || ''; } catch (e) {} }
    if (id && p.makeDefault !== false) PropertiesService.getScriptProperties().setProperty(bnxWgKey_(cid), JSON.stringify({ id: id, subject: subject }));
    return { success: true, data: { id: id, subject: subject, inviteLink: link, note: link ? 'Share this link with the people who should get the reports (max 8).' : 'Group created — the invite link arrives in a moment; press "Invite link" again.' } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
function bnxWaGroupSet_(s, p) {
  try {
    if (!bnxWgRole_(s)) return { success: false, error: 'Only Owner / Admin / Manager can change the report group' };
    var cid = String(s.CLIENT_ID || ''), id = String(p.groupId || '').trim();
    if (!id) { PropertiesService.getScriptProperties().deleteProperty(bnxWgKey_(cid)); return { success: true, data: null }; }
    var out = { id: id, subject: String(p.subject || '').slice(0, 128) };
    if (p.inviteLink) { var c = bnxWgCfg_(cid); try { out.inviteLink = bnxWgCall_(c, 'get', id + '/invite_link').invite_link || ''; } catch (e) { out.inviteError = String(e.message || e); } }
    PropertiesService.getScriptProperties().setProperty(bnxWgKey_(cid), JSON.stringify({ id: id, subject: out.subject }));
    return { success: true, data: out };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
/* p: { groupId?, base64, mime: image/jpeg | application/pdf, filename, caption } */
function bnxWaGroupSend_(s, p) {
  try {
    var cid = String(s.CLIENT_ID || ''), c = bnxWgCfg_(cid), g = String(p.groupId || '').trim() || ((bnxWgDefault_(cid) || {}).id || '');
    if (!g) return { success: false, error: 'No report group chosen yet — create or choose one first' };
    var mime = String(p.mime || ''), kind = /^image\/(jpeg|png)$/.test(mime) ? 'image' : mime === 'application/pdf' ? 'document' : '';
    var raw = String(p.base64 || '').replace(/^data:[^,]+,/, '');
    if (!kind || !raw) return { success: false, error: 'Only JPG / PNG / PDF can be sent' };
    var bytes = Utilities.base64Decode(raw); if (bytes.length > 5 * 1024 * 1024) return { success: false, error: 'File is larger than 5 MB' };
    var name = String(p.filename || ('report.' + (kind === 'image' ? 'jpg' : 'pdf'))).replace(/[^A-Za-z0-9._ -]/g, '_').slice(0, 90);
    var up = JSON.parse(UrlFetchApp.fetch(c.base + c.pid + '/media', { method: 'post', headers: c.H, muteHttpExceptions: true, payload: { messaging_product: 'whatsapp', type: mime, file: Utilities.newBlob(bytes, mime, name) } }).getContentText() || '{}');
    if (!up.id) return { success: false, error: (up.error && up.error.message) || 'Meta media upload failed' };
    var who = String(s.USER_NAME || s.NAME || s.USERNAME || s.USER_ID || 'ERP').trim();
    var cap = (String(p.caption || '').trim() + '\n— Sent by ' + who + ' · ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MM-yyyy HH:mm')).trim().slice(0, 1000);
    var msg = { messaging_product: 'whatsapp', recipient_type: 'group', to: g, type: kind }; msg[kind] = { id: up.id, caption: cap }; if (kind === 'document') msg[kind].filename = name;
    var j = bnxWgCall_(c, 'post', c.pid + '/messages', msg);
    try { if (typeof bnxCreateAuditLog === 'function') bnxCreateAuditLog(cid, { MODULE: 'WHATSAPP', ACTION: 'GROUP_SEND', RECORD_TYPE: 'WA_GROUP', SOURCE_ID: g, NEW_VALUE: name, USER_ID: s.USER_ID || '' }); } catch (e) {}
    return { success: true, data: { id: j.messages && j.messages[0] && j.messages[0].id, group: g, sentBy: who } };
  } catch (e) { return { success: false, error: String(e && e.message || e) }; }
}
