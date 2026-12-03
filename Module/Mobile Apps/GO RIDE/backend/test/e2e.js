const { io } = require('socket.io-client');
const B = process.env.API || 'http://localhost:4000';
const j = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(B + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(t)}`); return t;
};
const login = async (phone, role) => { const o = await j('/auth/otp/request', { method: 'POST', body: { phone } }); return (await j('/auth/otp/verify', { method: 'POST', body: { phone, code: o.dev_otp, role } })).token; };
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

(async () => {
  const admin = (await j('/auth/admin/login', { method: 'POST', body: { username: 'admin', password: 'admin' } })).token;
  const dTok = await login('9876500001', 'driver');
  await j('/driver/register', { method: 'POST', token: dTok, body: { name: 'Ramesh', vehicleType: 'erickshaw', vehicleNo: 'up85ab1234', seats: 4, aadhaarLast4: '1234', dlNo: 'UP8520200001', rcNo: 'RC123456' } });
  let me = await j('/driver/me', { token: dTok });
  ok(me.kyc_status === 'pending', 'driver registered, KYC pending');
  try { await j('/driver/online', { method: 'POST', token: dTok, body: { online: true, lat: 27.479, lng: 77.673 } }); ok(false, 'unapproved driver blocked from going online'); } catch { ok(true, 'unapproved driver blocked from going online'); }
  await j(`/admin/drivers/${me.id}/kyc`, { method: 'POST', token: admin, body: { status: 'approved' } });
  await j('/driver/online', { method: 'POST', token: dTok, body: { online: true, lat: 27.4795, lng: 77.6735 } });

  const rTok = await login('9876500002', 'rider');
  const pickup = { lat: 27.4790, lng: 77.6730, name: 'Mathura Junction' }, drop = { lat: 27.5810, lng: 77.6998, name: 'Banke Bihari' };
  const q = await j('/rider/quote', { method: 'POST', token: rTok, body: { pickup, drop } });
  ok(q.erickshaw.fare_kind === 'fixed' && q.erickshaw.fare_paise === 15000, 'fixed fare matched for Mathura Jn -> Banke Bihari (' + q.erickshaw.fare_paise / 100 + ')');
  ok(q.erickshaw.drivers_nearby === 1, 'driver visible nearby');
  const far = await j('/rider/quote', { method: 'POST', token: rTok, body: { pickup, drop: { lat: 27.50, lng: 77.69 } } });
  ok(far.bike.fare_kind === 'metered' && far.bike.fare_paise >= 2500, 'metered fare for non-card route (' + far.bike.fare_paise / 100 + ')');

  const sock = io(B, { auth: { token: dTok }, transports: ['websocket'] });
  const rsock = io(B, { auth: { token: rTok }, transports: ['websocket'] });
  const events = [];
  rsock.on('ride:update', (e) => events.push(e.status));
  const offer = new Promise((res) => sock.on('ride:offer', res));
  await new Promise((r) => setTimeout(r, 400));
  const ride = await j('/rider/rides', { method: 'POST', token: rTok, body: { pickup, drop, vehicleType: 'erickshaw', payMethod: 'cash' } });
  const o = await Promise.race([offer, new Promise((r) => setTimeout(() => r(null), 3000))]);
  ok(!!o && o.id === ride.id, 'driver received ride offer over socket');
  await j(`/driver/offers/${ride.id}/accept`, { method: 'POST', token: dTok });
  await j('/driver/location', { method: 'POST', token: dTok, body: { lat: 27.48, lng: 77.674 } });
  await j(`/driver/rides/${ride.id}/arrived`, { method: 'POST', token: dTok });
  try { await j(`/driver/rides/${ride.id}/start`, { method: 'POST', token: dTok, body: { otp: '0000' } }); ok(false, 'wrong OTP rejected'); } catch { ok(true, 'wrong OTP rejected'); }
  await j(`/driver/rides/${ride.id}/start`, { method: 'POST', token: dTok, body: { otp: ride.otp } });
  const done = await j(`/driver/rides/${ride.id}/complete`, { method: 'POST', token: dTok });
  ok(done.commission_paise === 1500 && done.collect_cash, 'commission 10% = Rs 15, cash collected');
  await j(`/rider/rides/${ride.id}/rate`, { method: 'POST', token: rTok, body: { stars: 5 } });
  const e = await j('/driver/earnings', { token: dTok });
  ok(+e.commission_due_paise === 1500, 'cash commission owed recorded');
  const st = await j('/admin/stats', { token: admin });
  ok(st.completed_today === 1, 'admin stats show completed ride');
  await new Promise((r) => setTimeout(r, 300));
  ok(events.includes('accepted') && events.includes('started') && events.includes('completed'), 'rider got live status events: ' + events.join(','));

  // Reassign test: second ride, driver declines -> no other driver -> no_driver
  const r2 = await j('/rider/rides', { method: 'POST', token: rTok, body: { pickup, drop, vehicleType: 'erickshaw' } });
  sock.once('ride:offer', (x) => j(`/driver/offers/${x.id}/decline`, { method: 'POST', token: dTok }));
  await new Promise((r) => setTimeout(r, 1500));
  const s2 = await j(`/rider/rides/${r2.id}`, { token: rTok });
  ok(s2.status === 'no_driver', 'decline with no other driver -> no_driver (' + s2.status + ')');

  // Weekly job logic sanity: scheduled ride creation
  const sch = await j('/rider/rides', { method: 'POST', token: rTok, body: { pickup, drop, vehicleType: 'bike', scheduledFor: new Date(Date.now() + 3600e3).toISOString() } });
  ok(sch.status === 'scheduled', 'scheduled ride stored as scheduled');
  sock.close(); rsock.close(); process.exit();
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
