// Doubts, admission form with photo, and teacher desk.
(() => {
const DESK_URL = 'https://script.google.com/macros/s/AKfycbwygfJuhSdEJrn8lr9N1Q6i1f16cvFpw5exSP15njPNu_YZ7Aa_bfJD0_3hAhc5JTel/exec';
const $ = id => document.getElementById(id);
const x = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let key = '', pin = '', items = [], draft = {};
try { key = localStorage.getItem('beh-desk-key') || uid(); localStorage.setItem('beh-desk-key', key); } catch (e) { key = uid(); }

async function call(action, data) {
  if (!DESK_URL) throw Error('Server not connected yet.');
  // Plain string body avoids a CORS preflight, which Apps Script cannot answer.
  const r = await fetch(DESK_URL, { method: 'POST', body: JSON.stringify({ action, ...data }) });
  const j = await r.json();
  if (!j.ok) throw Error(j.error);
  return j.data;
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
async function pack(input) {
  const list = [...input.files];
  if (list.length > 3) throw Error('Maximum 3 files');
  return Promise.all(list.map(async f => {
    let blob = f, name = f.name;
    if (f.type.startsWith('image/')) {
      const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8));
      name = name.replace(/\.\w+$/, '') + '.jpg';
    }
    if (blob.size > 4 * 1024 * 1024) throw Error('Each file must be under 4 MB');
    return { name, type: blob.type, data: await b64(blob) };
  }));
}
const pick = (id, label) => `<label>${label}<input id="${id}" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple></label>`;
const links = (d, list) => (list || []).map(f => `<button class="sec" onclick="deskOpen(this,'${x(d.id)}','${x(f.id)}')">📎 ${x(f.name)}</button>`).join('');
const TONE = { Open: ['#fde2e1', '#a11212'], Updated: ['#fff1cc', '#8a5a00'], Answered: ['#d9f2e3', '#14663f'] };
const card = (d, extra) => { const [bg, fg] = TONE[d.status] || TONE.Open; return `<div class="card" style="border-left:6px solid ${fg}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${d.kind === 'form' ? '📝 Admission form' : '❓ Doubt'}</b><span style="background:${bg};color:${fg};padding:3px 12px;border-radius:99px;font-weight:700">${x(d.status)}</span></div><div class="mut">${x(d.name)} · ${x(d.phone)} · ${x(d.date)}</div><p style="white-space:pre-wrap">${x(d.text)}</p>${links(d, d.files)}${d.answer || d.answerFiles.length ? `<div style="background:#d9f2e3;color:#123b28;border-radius:10px;padding:10px;margin:8px 0"><b>Answer</b><p style="white-space:pre-wrap">👨‍🏫 ${x(d.answer)}</p>${links(d, d.answerFiles)}</div>` : ''}${extra}</div>`; };
const tiles = () => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:10px 0">${[['Total', items.length, '#1558c5'], ['Doubts', items.filter(d => d.kind === 'doubt').length, '#6b3fa0'], ['Forms', items.filter(d => d.kind === 'form').length, '#a85b00'], ['Pending', items.filter(d => d.status !== 'Answered').length, '#a11212'], ['Answered', items.filter(d => d.status === 'Answered').length, '#14663f']].map(([l, n, c]) => `<div style="background:${c};color:#fff;border-radius:14px;padding:14px;text-align:center"><b style="font-size:26px;display:block;color:#fff">${n}</b>${l}</div>`).join('')}</div>`;

const entry = (kind, title, hint) => `<h2>${title}</h2><div class="card"><input id="dName" placeholder="Student name" maxlength="80"><input id="dPhone" placeholder="10-digit mobile" inputmode="numeric" maxlength="10"><textarea id="dText" placeholder="${hint}" maxlength="2000" rows="4"></textarea>${pick('dFiles', 'Photo or PDF (up to 3)')}<button id="dSend" onclick="deskSend('${kind}')">Send</button><p id="dMsg" role="status"></p></div>`;
async function loadMine(kind) {
  const box = () => $('dList');
  try {
    items = await call('mine', { key });
    if (box()) box().innerHTML = items.filter(d => d.kind === kind).map(d => card(d, `<button class="sec" onclick="deskEdit('${x(d.id)}')">Edit</button>`)).join('') || '<p class="mut">Nothing sent yet.</p>';
  } catch (e) { if (box()) box().textContent = e.message; }
}
const page = (kind, title, hint, other) => () => { draft = {}; setTimeout(() => loadMine(kind)); return entry(kind, title, hint) + `<p>${other} · <a href="#desk">Teacher / admin desk</a></p><div id="dList">Loading…</div>`; };
views.doubts = page('doubt', 'Ask a doubt', 'Type your doubt', '<a href="#photoform">Admission form</a>');
views.photoform = page('form', 'Admission form', 'Course, school, address', '<a href="#doubts">Ask a doubt</a>');

window.deskEdit = id => {
  const d = items.find(i => i.id === id);
  draft = { id };
  $('dName').value = d.name; $('dPhone').value = d.phone; $('dText').value = d.text;
  $('dMsg').textContent = 'Editing. New files replace old ones; choose none to keep them.';
  scrollTo(0, 0);
};
window.deskSend = async kind => {
  const btn = $('dSend'), msg = $('dMsg');
  btn.disabled = true; msg.textContent = 'Uploading…';
  try {
    draft.id = draft.id || uid(); // same id on retry, so no duplicate entry
    await call('submit', { kind, key, id: draft.id, name: $('dName').value, phone: $('dPhone').value.trim(), text: $('dText').value, files: await pack($('dFiles')) });
    draft = {};
    $('dText').value = ''; $('dFiles').value = ''; msg.textContent = 'Sent ✔';
    loadMine(kind);
  } catch (e) { msg.textContent = e.message; }
  btn.disabled = false;
};
window.deskOpen = async (btn, id, fileId) => {
  const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Loading…';
  try {
    const f = await call('file', { id, fileId, key, pin });
    const src = `data:${f.type};base64,${f.data}`;
    const el = document.createElement(f.type.startsWith('image/') ? 'img' : 'a');
    if (el.tagName === 'IMG') { el.src = src; el.alt = f.name; el.style.cssText = 'max-width:100%;display:block;margin:8px 0'; }
    else { el.href = src; el.download = f.name; el.textContent = 'Download ' + f.name; el.style.display = 'block'; }
    btn.replaceWith(el);
  } catch (e) { btn.disabled = false; btn.textContent = label; alert(e.message); }
};

views.desk = () => {
  if (pin) setTimeout(deskLoad);
  return `<h2>Teacher / admin desk</h2><div class="card"><input id="dPin" type="password" placeholder="Teacher or super admin PIN" autocomplete="off"><button onclick="deskLogin()">Open</button> <button class="sec" onclick="deskOut()">Sign out</button><p id="dMsg" role="status"></p><select id="dShow" onchange="deskDraw()"><option value="">All</option><option value="doubt">Doubts</option><option value="form">Forms</option><option value="pending">Pending only</option></select></div><div id="dTiles"></div><div id="dList"></div>`;
};
window.deskDraw = () => {
  const s = $('dShow').value;
  $('dTiles').innerHTML = items.length ? tiles() : '';
  $('dList').innerHTML = items.filter(d => !s || (s === 'pending' ? d.status !== 'Answered' : d.kind === s)).map(d => card(d, `<textarea id="a_${x(d.id)}" placeholder="Answer" rows="3">${x(d.answer)}</textarea>${pick('f_' + x(d.id), 'Attach answer photo or PDF')}<button onclick="deskReply(this,'${x(d.id)}')">Save answer</button>`)).join('') || '<p class="mut">No entries.</p>';
};
async function deskLoad() {
  try {
    const r = await call('list', { pin });
    items = r.items;
    if ($('dShow')) { $('dMsg').textContent = `${r.role}: ${items.length} entries`; deskDraw(); }
  } catch (e) { pin = ''; if ($('dMsg')) $('dMsg').textContent = e.message; }
}
window.deskLogin = () => { pin = $('dPin').value.trim(); $('dPin').value = ''; if (pin) { $('dMsg').textContent = 'Loading…'; deskLoad(); } };
window.deskOut = () => { pin = ''; items = []; render(); };
window.deskReply = async (btn, id) => {
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await call('answer', { pin, id, answer: $('a_' + id).value, files: await pack($('f_' + id)) });
    await deskLoad();
  } catch (e) { btn.disabled = false; btn.textContent = 'Save answer'; alert(e.message); }
};
render();
})();
