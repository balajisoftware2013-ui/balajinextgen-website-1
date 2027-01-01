// Live class, chat, teacher publishing, in-app lecture player.
(() => {
const $ = id => document.getElementById(id);
const x = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const call = (a, d) => window.behCall(a, d || {});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let key = '';
try { key = localStorage.getItem('beh-desk-key') || ''; } catch (e) {}
if (key.length < 16) key = uid() + uid();
let pin = '', info = {}, timer, busy = false, shown = '', shared = [];
const here = () => location.hash === '#live';
const play = url => `<button type="button" class="academy-play" data-video="${ytId(url)}" onclick="playAcademyVideo(this)" style="min-height:48px">▶ Play here</button>`;
const say = t => { if ($('lvMsg')) $('lvMsg').textContent = t; };
function drawClass() {
  const box = $('lvClass'), start = Date.parse(info.start), open = info.link && !(start - Date.now() > 600000);
  const state = JSON.stringify([info.title, info.start, info.link, open]);
  if (!box || box.dataset.state === state) return; // do not restart a playing video
  box.dataset.state = state;
  if (!info.link) { box.innerHTML = '<p class="mut">No class is scheduled now.</p>'; return; }
  box.innerHTML = `<h2>${x(info.title || 'Live class')}</h2>${start ? `<p>Starts: <b>${x(new Date(start).toLocaleString())}</b></p>` : ''}` +
    (!open ? '<p class="mut">The Join button opens 10 minutes before class.</p>' : (ytId(info.link) ? play(info.link) : '') + `<p><a class="btn" href="${x(info.link)}" target="_blank" rel="noopener">Join class ↗</a></p>`);
}
async function poll() {
  if (!here()) { clearInterval(timer); timer = 0; return; }
  if (busy || document.hidden) return;
  busy = true;
  try {
    const r = await call('liveGet', { key });
    info = r.info; drawClass();
    const list = $('lvList'), state = JSON.stringify([r.chat, pin, info.chat]);
    if (list && (state !== shown || !list.childElementCount)) {
      shown = state;
      $('lvOff').textContent = info.chat ? '' : 'Chat is off.';
      list.innerHTML = r.chat.map(m => `<p style="margin:6px 0;overflow-wrap:anywhere"><b>${m.staff ? '👨‍🏫 ' : ''}${x(m.name)}${m.me ? ' (You)' : ''}:</b> ${x(m.text)}${pin ? ` <button class="sec" data-id="${x(m.id)}">Delete</button>${m.staff ? '' : `<button class="sec" data-id="${x(m.id)}" data-block="1">Block</button>`}` : ''}</p>`).join('') || '<p class="mut">No messages yet.</p>';
      list.scrollTop = list.scrollHeight;
    }
  } catch (e) { say('Live server not ready: ' + e.message); }
  busy = false;
}
async function run(job, done) {
  try { await job(); say(done); shown = ''; await poll(); await sync(); } catch (e) { say(e.message); }
}
window.lvSend = () => run(async () => {
  const name = $('lvName').value.trim();
  await call('chatSend', { key, pin, name, text: $('lvText').value });
  try { localStorage.setItem('beh-chat-name', name); } catch (e) {}
  $('lvText').value = '';
}, '');
window.lvLogin = () => run(async () => {
  const p = $('lvPin').value.trim();
  await call('list', { pin: p }); // server checks the PIN
  pin = p; $('lvPin').value = '';
  const c = await call('liveGet', { key }); info = c.info;
  $('lvTeach').hidden = false;
  $('lvTitle').value = info.title || ''; $('lvLink').value = info.link || ''; $('lvChatOn').checked = info.chat !== false;
  if (info.start) { const d = new Date(info.start); $('lvStart').value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
}, 'Teacher mode on');
window.lvSave = end => run(() => call('liveSet', { pin, title: $('lvTitle').value, link: end ? '' : $('lvLink').value.trim(), start: end || !$('lvStart').value ? '' : new Date($('lvStart').value).toISOString(), chat: !end && $('lvChatOn').checked }), end ? 'Class ended' : 'Class saved');
window.lvAdd = () => run(async () => {
  const type = $('lvType').value, title = $('lvName2').value.trim(), url = $('lvUrl').value.trim(), extra = $('lvExtra').value.trim();
  if (!title) throw Error('Enter a title');
  if (type !== 'batches' && !/^https:\/\//.test(url)) throw Error('Enter a link starting with https://');
  const item = type === 'videos' ? { title, url, cat: extra || 'Others' } : type === 'batches' ? { name: title, cls: extra, price: Number($('lvPrice').value) || 0 } : { title, url, sub: extra, b: $('lvBatch').value, notes: '' };
  await call('contentSave', { pin, type, item: { id: uid(), ...item } });
}, 'Published to all students');
window.lvRemove = id => run(() => call('contentRemove', { pin, id }), 'Removed');
window.lvUpload = () => run(async () => {
  for (const type of ['batches', 'lectures', 'videos'])
    for (const item of S[type] || [])
      if (!item.shared && !/^(v[0-4]|b[12]|l[123])$/.test(item.id)) await call('contentSave', { pin, type, item });
}, 'Items on this device are now published');
function drawShared() {
  if ($('lvBatch')) $('lvBatch').innerHTML = S.batches.map(b => `<option value="${x(b.id)}">${x(b.name)}</option>`).join('');
  if ($('lvItems')) $('lvItems').innerHTML = shared.map(s => `<p>${x(s.type)}: ${x(s.item.title || s.item.name)} <button class="sec" onclick="lvRemove('${x(s.item.id)}')">Remove</button></p>`).join('');
}
async function sync() {
  try {
    shared = await call('contentGet');
    for (const type of ['videos', 'batches', 'lectures']) {
      const add = shared.filter(s => s.type === type).map(s => ({ ...s.item, shared: 1 }));
      const ids = new Set(add.map(i => i.id));
      S[type] = (S[type] || []).filter(i => !i.shared && !ids.has(i.id)).concat(add);
    }
    save(); drawShared();
    if (/^#(videos|batches|batch-)/.test(location.hash) && !document.querySelector('#app iframe')) render();
  } catch (e) { console.warn(e.message); }
}
views.live = () => {
  shown = ''; pin = '';
  setTimeout(() => { poll(); drawShared(); if (!timer) timer = setInterval(poll, 8000); });
  let name = ''; try { name = localStorage.getItem('beh-chat-name') || ''; } catch (e) {}
  return `<h1>🔴 Live class</h1><div class="card" id="lvClass">Loading…</div>
<div class="card"><h2>Class chat</h2><p class="mut" id="lvOff"></p><div id="lvList" style="max-height:320px;overflow:auto"></div><input id="lvName" placeholder="Your name" maxlength="40" value="${x(name)}"><input id="lvText" placeholder="Message" maxlength="300" onkeydown="if(event.key==='Enter')lvSend()"><button onclick="lvSend()">Send</button></div>
<p id="lvMsg" role="status"></p><details class="card"><summary>Teacher controls</summary><input id="lvPin" type="password" placeholder="Teacher or admin PIN"><button onclick="lvLogin()">Open</button>
<div id="lvTeach" hidden><h3>Class</h3><input id="lvTitle" placeholder="Class title"><label>Start time<input id="lvStart" type="datetime-local"></label><input id="lvLink" placeholder="YouTube Live / Google Meet / Zoom link"><label><input id="lvChatOn" type="checkbox" style="width:auto"> Chat on</label><button onclick="lvSave()">Save class</button><button class="sec" onclick="lvSave(1)">End class</button>
<h3>Publish to students</h3><select id="lvType"><option value="lectures">Lecture</option><option value="videos">Video</option><option value="batches">Batch</option></select><select id="lvBatch" aria-label="Batch for lecture"></select><input id="lvName2" placeholder="Title or batch name"><input id="lvUrl" placeholder="Video link (not for batch)"><input id="lvExtra" placeholder="Subject, category or class"><input id="lvPrice" type="number" placeholder="Batch fee ₹"><button onclick="lvAdd()">Publish</button><button class="sec" onclick="lvUpload()">Publish items saved on this device</button><div id="lvItems"></div></div></details>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('#lvList button[data-id]');
  if (b) run(() => call('chatRemove', { pin, id: b.dataset.id, block: !!b.dataset.block }), 'Done');
});
// Batch lectures play inside the app.
const oldBatch = views.batch;
views.batch = id => oldBatch(id).replace(/<a class="btn" href="([^"]+)" target="_blank" rel="noopener">▶ Watch<\/a>/g, (all, url) => ytId(url) ? play(url) : all);
// Teacher videos show on the Video Academy page.
const oldVideos = views.videos;
views.videos = () => {
  const mine = (S.videos || []).filter(v => !/^v[0-4]$/.test(v.id));
  return (mine.length ? `<section class="card"><h2>New from your teacher</h2>${mine.map(v => `<p><b>${x(v.title)}</b></p>${ytId(v.url) ? play(v.url) : `<a class="btn sec" href="${x(/^https:/.test(v.url) ? v.url : '#videos')}" target="_blank" rel="noopener">Open ↗</a>`}`).join('')}</section>` : '') + oldVideos();
};
render();
sync();
})();
