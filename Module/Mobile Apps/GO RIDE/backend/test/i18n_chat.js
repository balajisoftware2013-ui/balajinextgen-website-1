// Tests for: default language, language saving, quick chat (both directions, translated by code), account deletion, public pages.
// Needs the API running with OTP_MODE=dev and an empty database (same as e2e.js).
const { io } = require('socket.io-client');
const B = process.env.API || 'http://localhost:4000';
const raw = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch {}
  return { status: r.status, json, text };
};
const j = async (p, o) => { const r = await raw('/api' + p, o); if (r.status >= 400) throw Object.assign(new Error(`${o?.method || 'GET'} ${p} -> ${r.status} ${JSON.stringify(r.json)}`), { status: r.status }); return r.json; };
const status = async (p, o) => (await raw('/api' + p, o)).status;
const login = async (phone, role, lang) => { const o = await j('/auth/otp/request', { method: 'POST', body: { phone } }); return j('/auth/otp/verify', { method: 'POST', body: { phone, code: o.dev_otp, role, ...(lang ? { lang } : {}) } }); };
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const admin = (await j('/auth/admin/login', { method: 'POST', body: { username: 'admin', password: 'admin' } })).token;

  // Language: default English, saved when chosen at login, changeable later, bad codes rejected
  const r0 = await login('9876500012', 'rider');
  ok(r0.user.lang === 'en', 'new rider defaults to English (' + r0.user.lang + ')');
  const rTok = r0.token;
  const rb = await login('9876500012', 'rider', 'bn');
  ok(rb.user.lang === 'bn', 'language chosen at login is saved (bn)');
  await j('/rider/me', { method: 'PATCH', token: rTok, body: { lang: 'pa' } });
  ok((await j('/rider/me', { token: rTok })).lang === 'pa', 'rider can change language later (pa)');
  ok((await status('/rider/me', { method: 'PATCH', token: rTok, body: { lang: 'xx' } })) === 400, 'unsupported language rejected');
  const d0 = await login('9876500011', 'driver', 'gu');
  const dTok = d0.token;
  ok(d0.user.lang === 'gu', 'driver language saved (gu)');
  await j('/driver/me', { method: 'PATCH', token: dTok, body: { lang: 'hi' } });
  ok((await j('/driver/me', { token: dTok })).lang === 'hi', 'driver can change language later (hi)');

  // Set up a ride
  await j('/driver/register', { method: 'POST', token: dTok, body: { name: 'Mohan', vehicleType: 'erickshaw', vehicleNo: 'up85cd5678', seats: 4, aadhaarLast4: '4321', dlNo: 'UP8520200002', rcNo: 'RC654321' } });
  const me = await j('/driver/me', { token: dTok });
  await j(`/admin/drivers/${me.id}/kyc`, { method: 'POST', token: admin, body: { status: 'approved' } });
  await j('/driver/online', { method: 'POST', token: dTok, body: { online: true, lat: 27.4795, lng: 77.6735 } });
  const pickup = { lat: 27.4790, lng: 77.6730, name: 'Mathura Junction' }, drop = { lat: 27.5810, lng: 77.6998, name: 'Banke Bihari' };
  const dsock = io(B, { auth: { token: dTok }, transports: ['websocket'] });
  const rsock = io(B, { auth: { token: rTok }, transports: ['websocket'] });
  const dGot = [], rGot = [];
  dsock.on('chat:msg', (m) => dGot.push(m)); rsock.on('chat:msg', (m) => rGot.push(m));
  const offer = new Promise((res) => dsock.on('ride:offer', res));
  await wait(400);
  const ride = await j('/rider/rides', { method: 'POST', token: rTok, body: { pickup, drop, vehicleType: 'erickshaw', payMethod: 'cash' } });
  await Promise.race([offer, wait(3000)]);

  // Chat is not allowed before a driver accepts
  ok((await status(`/rider/rides/${ride.id}/chat`, { method: 'POST', token: rTok, body: { code: 'here' } })) === 409, 'chat blocked before the ride is accepted');
  await j(`/driver/offers/${ride.id}/accept`, { method: 'POST', token: dTok });

  // Chat both ways
  await j(`/rider/rides/${ride.id}/chat`, { method: 'POST', token: rTok, body: { code: 'here' } });
  await j(`/driver/rides/${ride.id}/chat`, { method: 'POST', token: dTok, body: { code: 'onway' } });
  await wait(300);
  ok(dGot.length === 1 && dGot[0].code === 'here' && dGot[0].sender === 'rider', 'driver received rider message live');
  ok(rGot.length === 1 && rGot[0].code === 'onway' && rGot[0].sender === 'driver', 'rider received driver message live');
  const hist = await j(`/rider/rides/${ride.id}/chat`, { token: rTok });
  ok(hist.length === 2 && hist[0].code === 'here' && hist[1].code === 'onway', 'chat history returned in order');
  ok((await status(`/rider/rides/${ride.id}/chat`, { method: 'POST', token: rTok, body: { code: 'onway' } })) === 400, 'rider cannot send a driver-only message');
  ok((await status(`/rider/rides/${ride.id}/chat`, { method: 'POST', token: rTok, body: { code: 'hello world' } })) === 400, 'free text rejected');
  const stranger = (await login('9876500013', 'rider')).token;
  ok((await status(`/rider/rides/${ride.id}/chat`, { token: stranger })) === 404, "another rider cannot read this ride's chat");

  // Finish ride, then chat closes
  await j(`/driver/rides/${ride.id}/arrived`, { method: 'POST', token: dTok });
  await j(`/driver/rides/${ride.id}/start`, { method: 'POST', token: dTok, body: { otp: (await j(`/rider/rides/${ride.id}`, { token: rTok })).otp } });
  await j(`/driver/rides/${ride.id}/complete`, { method: 'POST', token: dTok });
  ok((await status(`/rider/rides/${ride.id}/chat`, { method: 'POST', token: rTok, body: { code: 'thanks' } })) === 409, 'chat closes after the ride is completed');

  // Account deletion
  ok((await status('/driver/me', { method: 'DELETE', token: dTok })) === 409, 'driver with commission owed cannot delete yet');
  ok((await status('/rider/me', { method: 'DELETE', token: rTok })) === 200, 'rider can delete account');
  ok((await status('/rider/me', { token: rTok })) === 403, 'deleted rider token no longer works');
  const again = await login('9876500012', 'rider');
  ok(again.user.id !== r0.user.id && !again.user.name, 'same number can sign up again as a fresh account');
  ok((await status('/rider/me', { method: 'DELETE', token: stranger })) === 200, 'second rider (no rides) deleted');

  // Public pages
  const pr = await raw('/privacy'), dl = await raw('/delete-account');
  ok(pr.status === 200 && pr.text.includes('Privacy policy') && !pr.text.includes('{{'), '/privacy page served, placeholders filled');
  ok(dl.status === 200 && dl.text.includes('help@test.local'), '/delete-account page served with support email');

  dsock.close(); rsock.close();
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
