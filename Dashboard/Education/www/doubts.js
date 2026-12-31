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
window.behCall = call;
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
// Ranking: scores save automatically once the student has joined.
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let syncing = false;
async function sync() {
  const me = load('beh-rank-me');
  if (!me || syncing || !DESK_URL) return;
  const best = {};
  for (const r of S.results || []) {
    const test = String(r.name || '').slice(0, 100), old = best[test];
    if (r.max > 0 && (!old || r.score / r.max > old.score / old.max)) best[test] = { test, score: r.score, max: r.max };
  }
  const sent = load('beh-rank-sent') || {};
  const todo = Object.values(best).filter(t => sent[t.test] !== t.score + '/' + t.max).slice(0, 50);
  if (!todo.length) return;
  syncing = true;
  try {
    await call('score', { key, ...me, results: todo });
    todo.forEach(t => sent[t.test] = t.score + '/' + t.max);
    keep('beh-rank-sent', sent);
  } catch (e) { console.warn(e.message); }
  syncing = false;
}
setInterval(sync, 15000);
const mock = window.gpMock;
if (mock) window.gpMock = () => {
  mock();
  const m = ($('gpScore')?.textContent || '').match(/Score (\d+) of (\d+)/);
  if (m) { S.results.push({ name: 'GST practice mock', score: +m[1], max: +m[2] }); save(); sync(); }
};
async function drawRank() {
  await sync();
  try {
    const list = await call('rank', { key, pin });
    if (!$('rList')) return;
    $('rList').innerHTML = list.map(s => `<div class="card" style="display:flex;gap:12px;align-items:center${s.me ? ';border:2px solid #1558c5' : ''}"><b style="font-size:22px;min-width:44px">${['🥇', '🥈', '🥉'][s.rank - 1] || s.rank}</b><div style="flex:1"><b>${x(s.name)}${s.me ? ' (You)' : ''}</b><div class="mut">${s.tests} tests · ${s.accuracy}% correct${s.phone ? ' · ' + x(s.phone) : ''}</div></div><b style="font-size:20px">${s.points}</b></div>`).join('') || '<p class="mut">No scores yet. Take a test.</p>';
  } catch (e) { if ($('rList')) $('rList').textContent = e.message; }
}
window.rankJoin = () => {
  const name = $('rName').value.trim(), phone = $('rPhone').value.trim();
  if (!name || !/^\d{10}$/.test(phone)) { $('rMsg').textContent = 'Enter your name and 10-digit mobile.'; return; }
  keep('beh-rank-me', { name, phone }); keep('beh-rank-sent', {}); render();
};
views.ranking = () => {
  const me = load('beh-rank-me');
  setTimeout(drawRank);
  return `<h2>🏆 Student ranking</h2><div class="card">${me ? `Joined as <b>${x(me.name)}</b>. Your scores save automatically.` : `<p>Join to save your scores and get a rank. Your first name appears in the list.</p><input id="rName" placeholder="Your name" maxlength="60"><input id="rPhone" placeholder="10-digit mobile" inputmode="numeric" maxlength="10"><button onclick="rankJoin()">Join ranking</button><p id="rMsg" role="status"></p>`}<p class="mut">Points = correct marks from your best attempt in each test. Ties: higher accuracy wins.</p></div><div id="rList">Loading…</div>`;
};
// Quick buttons sit above the page, so other home cards cannot push them down.
const hub = document.createElement('div');
hub.className = 'beh-hub';
hub.innerHTML = [['live', '🔴', 'Live class'], ['ranking', '🏆', 'My rank'], ['doubts', '❓', 'Ask a doubt'], ['photoform', '📝', 'Admission'], ['desk', '👨‍🏫', 'Teacher desk']].map(([h, i, l]) => `<a href="#${h}"><span>${i}</span>${l}</a>`).join('');
document.querySelector('header').after(hub);
const showHub = () => hub.style.display = section() === 'home' ? 'grid' : 'none';
addEventListener('hashchange', showHub);
document.head.insertAdjacentHTML('beforeend', `<style>.card{border-radius:16px;box-shadow:0 4px 14px #13234a14}input,textarea,select{border-radius:10px}input:focus,textarea:focus,select:focus{outline:2px solid #1558c5;outline-offset:1px}.beh-hub{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;max-width:1000px;margin:12px auto 0;padding:0 14px}.beh-hub a{background:linear-gradient(135deg,#1558c5,#0d3b8c);color:#fff!important;border-radius:16px;padding:10px 4px;text-align:center;text-decoration:none;font-weight:700;font-size:12px}.beh-hub span{display:block;font-size:24px}html body #app .card>button:not(.sec){background:#1558c5!important;color:#fff!important;width:100%;font-weight:700}</style>`);
// Study engagement: opens and active time per section or material, for joined students.
let act = load('beh-act') || {}, lastUse = Date.now(), tracking = false;
const section = () => (location.hash.slice(1) || 'home').slice(0, 100);
const hit = (item, opens, secs) => { if (!load('beh-rank-me')) return; const a = act[item] || (act[item] = { opens: 0, secs: 0 }); a.opens += opens; a.secs += secs; keep('beh-act', act); };
addEventListener('hashchange', () => hit(section(), 1, 0));
['click', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => lastUse = Date.now(), { capture: true, passive: true }));
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (a && /\.(pdf|xlsx)|youtu/i.test(a.href)) hit(('Material: ' + (a.textContent.trim() || a.href)).slice(0, 100), 1, 0);
}, true);
setInterval(() => { if (!document.hidden && Date.now() - lastUse < 180000) hit(section(), 0, 15); }, 15000);
async function track() {
  const me = load('beh-rank-me');
  if (!me || tracking || !DESK_URL) return;
  const results = (S.results || []).filter(r => !r.logged).slice(0, 100);
  const activity = Object.entries(act).slice(0, 60).map(([item, a]) => ({ item, ...a }));
  if (!results.length && !activity.length) return;
  tracking = true;
  try {
    await call('track', { key, ...me, history: results.map(r => ({ test: r.name, score: r.score, max: r.max })), activity });
    results.forEach(r => r.logged = 1); save();
    activity.forEach(a => { const c = act[a.item]; c.opens -= a.opens; c.secs -= a.secs; if (c.opens <= 0 && c.secs <= 0) delete act[a.item]; });
    keep('beh-act', act);
  } catch (e) { console.warn(e.message); }
  tracking = false;
}
setInterval(track, 60000);
async function drawReport() {
  await track();
  try {
    const list = await call('report', { key, pin });
    if (!$('pList')) return;
    $('pList').innerHTML = list.map(s => `<details class="card"><summary><b>${x(s.name)}</b>${pin ? ' · ' + x(s.phone) : ''}<div class="mut">${s.minutes} min · opened ${s.opens} times · ${s.attempts} attempts · ${s.accuracy}% correct</div></summary>${s.items.map(i => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #8884"><span>${x(i.item)}</span><b style="white-space:nowrap">${i.opens}× · ${i.minutes} min</b></div>`).join('')}</details>`).join('') || '<p class="mut">No study activity yet.</p>';
  } catch (e) { if ($('pList')) $('pList').textContent = e.message; }
}
const rankView = views.ranking;
views.ranking = () => { setTimeout(drawReport); return rankView() + '<h2>📊 Study report</h2><p class="mut">After joining, your study time, material opens and test attempts are saved and visible to your teacher.</p><div id="pList">Loading…</div>'; };
render();
showHub();
})();
