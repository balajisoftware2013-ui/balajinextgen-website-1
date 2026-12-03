// Auto-dispatch: offer the ride to the best nearby driver; if they do not accept in
// OFFER_TIMEOUT_SEC (or decline), offer to the next. After 4 attempts or no drivers: no_driver.
const db = require('./db');
const cfg = require('./config');
const notify = require('./notify');

let io = null;
const timers = new Map(); // rideId -> timeout
const MAX_ATTEMPTS = 4;

function init(socketServer) { io = socketServer; }

async function findDriver(ride) {
  // Score = distance (m) penalised by low rating and low acceptance rate.
  const { rows } = await db.query(
    `SELECT d.user_id,
            ST_Distance(d.location, $1::geography) AS dist,
            ST_Distance(d.location, $1::geography) * (1 + (5 - d.rating_avg) * 0.1) * (2 - d.accept_rate) AS score
       FROM drivers d JOIN users u ON u.id = d.user_id
      WHERE d.online AND NOT d.busy AND d.kyc_status='approved' AND NOT u.blocked
        AND d.vehicle_type=$2
        AND d.location_at > now() - interval '2 minutes'
        AND ST_DWithin(d.location, $1::geography, $3)
        AND d.user_id NOT IN (SELECT driver_id FROM ride_offers WHERE ride_id=$4)
      ORDER BY score ASC LIMIT 1`,
    [ride.pickup_wkt, ride.vehicle_type, cfg.searchRadiusM, ride.id]);
  return rows[0] || null;
}

async function loadRide(rideId) {
  const { rows } = await db.query(
    `SELECT r.*, ST_AsText(r.pickup) AS pickup_wkt,
            ST_Y(r.pickup::geometry) AS pickup_lat, ST_X(r.pickup::geometry) AS pickup_lng,
            ST_Y(r.drop_point::geometry) AS drop_lat, ST_X(r.drop_point::geometry) AS drop_lng
       FROM rides r WHERE r.id=$1`, [rideId]);
  return rows[0];
}

async function offerNext(rideId) {
  clearTimeout(timers.get(rideId));
  const ride = await loadRide(rideId);
  if (!ride || ride.status !== 'searching') return;

  const sent = (await db.query('SELECT count(*) FROM ride_offers WHERE ride_id=$1', [rideId])).rows[0].count;
  const driver = +sent >= MAX_ATTEMPTS ? null : await findDriver(ride);

  if (!driver) {
    await db.query(`UPDATE rides SET status='no_driver' WHERE id=$1`, [rideId]);
    io.to(`rider:${ride.rider_id}`).emit('ride:update', { id: rideId, status: 'no_driver' });
    return;
  }

  await db.query('INSERT INTO ride_offers (ride_id, driver_id) VALUES ($1,$2)', [rideId, driver.user_id]);
  io.to(`driver:${driver.user_id}`).emit('ride:offer', {
    id: ride.id, vehicle_type: ride.vehicle_type, fare_paise: ride.fare_paise,
    pickup: { lat: ride.pickup_lat, lng: ride.pickup_lng, name: ride.pickup_name },
    drop: { lat: ride.drop_lat, lng: ride.drop_lng, name: ride.drop_name },
    distance_m: ride.distance_m, pickup_dist_m: Math.round(driver.dist),
    pay_method: ride.pay_method, timeout_sec: cfg.offerTimeoutSec,
  });

  timers.set(rideId, setTimeout(async () => {
    await markOutcome(rideId, driver.user_id, 'timeout');
    offerNext(rideId).catch(console.error);
  }, cfg.offerTimeoutSec * 1000));
}

async function markOutcome(rideId, driverId, outcome) {
  await db.query(`UPDATE ride_offers SET outcome=$3 WHERE ride_id=$1 AND driver_id=$2 AND outcome='sent'`,
    [rideId, driverId, outcome]);
  if (outcome !== 'accepted') {
    // Acceptance rate: rolling average. Misses lower it, which lowers future priority.
    await db.query(`UPDATE drivers SET accept_rate = LEAST(1, GREATEST(0.1, accept_rate*0.9 + 0.1*0)) WHERE user_id=$1`, [driverId]);
    io.to(`driver:${driverId}`).emit('ride:offer_expired', { id: rideId });
  }
}

async function accept(rideId, driverId) {
  // Atomic: only one driver wins, and only while the ride is still searching.
  const { rows } = await db.query(
    `UPDATE rides SET status='accepted', driver_id=$2, accepted_at=now()
      WHERE id=$1 AND status='searching' RETURNING *`, [rideId, driverId]);
  if (!rows[0]) return null;
  clearTimeout(timers.get(rideId));
  await db.query(`UPDATE drivers SET busy=TRUE, accept_rate = LEAST(1, accept_rate*0.9 + 0.1) WHERE user_id=$1`, [driverId]);
  await db.query(`UPDATE ride_offers SET outcome='accepted' WHERE ride_id=$1 AND driver_id=$2`, [rideId, driverId]);
  return rows[0];
}

async function decline(rideId, driverId) {
  await markOutcome(rideId, driverId, 'declined');
  offerNext(rideId).catch(console.error);
}

function cancelTimer(rideId) { clearTimeout(timers.get(rideId)); timers.delete(rideId); }

module.exports = { init, offerNext, accept, decline, cancelTimer, loadRide };
