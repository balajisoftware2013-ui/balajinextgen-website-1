// Live class, class chat and shared lessons. Add next to Desk.gs (uses its helpers).
function liveTab_(name) {
  const ss = deskSheet_().getParent();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(['id', 'type', 'json']); }
  return sh;
}
function liveRows_(name) {
  return liveTab_(name).getDataRange().getValues().slice(1).map(function (r, i) {
    return { row: i + 2, id: String(r[0]), type: String(r[1]), d: JSON.parse(r[2]) };
  });
}
function liveInfo_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('LIVE') || '{}'); }
function liveGet_(q) {
  const cache = CacheService.getScriptCache();
  let snap = JSON.parse(cache.get('live') || 'null');
  if (!snap) {
    snap = { info: liveInfo_(), chat: liveRows_('chat').slice(-40) };
    try { cache.put('live', JSON.stringify(snap), 5); } catch (e) {}
  }
  return { info: snap.info, chat: snap.chat.map(function (m) {
    return { id: m.id, name: m.d.name, text: m.d.text, staff: m.d.staff, me: m.d.key === q.key };
  }) };
}
function liveSet_(q) {
  deskRole_(q.pin);
  const link = deskText_(q.link, 300);
  if (link && !/^https:\/\//.test(link)) throw new Error('Link must start with https://');
  const info = { title: deskText_(q.title, 100), start: deskText_(q.start, 30), link: link, chat: !!q.chat };
  PropertiesService.getScriptProperties().setProperty('LIVE', JSON.stringify(info));
  CacheService.getScriptCache().remove('live');
  return true;
}
function chatSend_(q) {
  const staff = !!q.pin && !!deskRole_(q.pin);
  if (!/^[\w-]{16,60}$/.test(q.key)) throw new Error('Bad request');
  const name = staff ? 'Teacher' : deskText_(q.name, 40), text = deskText_(q.text, 300);
  if (!name || !text) throw new Error('Name and message are required');
  if (!staff && /teacher|admin|sir|madam/i.test(name.split(/\s+/).filter(function (w) { return /^(teacher|admin|sir|madam)$/i.test(w); }).join(' '))) throw new Error('Please use your own name');
  if (!staff && !liveInfo_().chat) throw new Error('Chat is off');
  const cache = CacheService.getScriptCache();
  if (!staff && liveRows_('blocked').some(function (b) { return b.id === q.key; })) throw new Error('You are blocked from chat');
  if (!staff && cache.get('c_' + q.key)) throw new Error('Wait a few seconds');
  cache.put('c_' + q.key, '1', 4);
  locked_(function () {
    const sh = liveTab_('chat');
    sh.appendRow([Utilities.getUuid(), 'msg', JSON.stringify({ key: q.key, name: name, text: text, staff: staff, at: deskNow_() })]);
    if (sh.getLastRow() > 501) sh.deleteRows(2, 100);
  });
  cache.remove('live');
  return true;
}
function chatRemove_(q) {
  deskRole_(q.pin);
  locked_(function () {
    const m = liveRows_('chat').filter(function (r) { return r.id === q.id; })[0];
    if (!m) return;
    if (q.block && !m.d.staff) liveTab_('blocked').appendRow([m.d.key, 'block', JSON.stringify({ name: m.d.name })]);
    liveTab_('chat').deleteRow(m.row);
  });
  CacheService.getScriptCache().remove('live');
  return true;
}
function contentGet_() {
  return liveRows_('content').map(function (r) { return { type: r.type, item: r.d }; });
}
function contentSave_(q) {
  deskRole_(q.pin);
  if (['videos', 'batches', 'lectures'].indexOf(q.type) < 0) throw new Error('Bad request');
  const item = q.item || {};
  if (!/^[\w-]{1,60}$/.test(item.id) || JSON.stringify(item).length > 5000) throw new Error('Bad item');
  locked_(function () {
    const old = liveRows_('content').filter(function (r) { return r.id === item.id && r.type === q.type; })[0];
    const v = ["'" + item.id, q.type, JSON.stringify(item)];
    if (old) liveTab_('content').getRange(old.row, 1, 1, 3).setValues([v]); else liveTab_('content').appendRow(v);
  });
  return true;
}
function contentRemove_(q) {
  deskRole_(q.pin);
  locked_(function () {
    const old = liveRows_('content').filter(function (r) { return r.id === q.id; })[0];
    if (old) liveTab_('content').deleteRow(old.row);
  });
  return true;
}
