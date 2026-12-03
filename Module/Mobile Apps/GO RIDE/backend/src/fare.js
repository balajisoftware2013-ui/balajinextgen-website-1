const db = require('./db');
const { estimate } = require('./geo');

const FIXED_MATCH_RADIUS_M = 500; // pickup and drop must be within this of a fixed-fare card

async function currentSurge() {
  const { rows } = await db.query(
    `SELECT COALESCE(MAX(multiplier),1) AS m FROM surge_rules
     WHERE active AND now() BETWEEN starts_at AND ends_at`);
  return +rows[0].m;
}

// Returns { fare_paise, fare_kind, surge_mult, distance_m, est_min, label }
async function quote({ pickup, drop, vehicleType, packageId }) {
  if (packageId) {
    const { rows } = await db.query('SELECT * FROM packages WHERE id=$1 AND active', [packageId]);
    if (!rows[0]) throw new Error('package not found');
    const e = estimate(pickup, drop, vehicleType);
    return { fare_paise: rows[0].fare_paise, fare_kind: 'package', surge_mult: 1,
             distance_m: e.distance_m, est_min: rows[0].hours * 60, label: rows[0].name };
  }

  const e = estimate(pickup, drop, vehicleType);

  // 1) Fixed fare card (either direction). No surge on fixed fares: pilgrims trust a stable price.
  const fixed = await db.query(
    `SELECT * FROM fixed_fares WHERE active AND vehicle_type=$1 AND (
       (ST_DWithin(from_point, ST_MakePoint($2,$3)::geography, $6) AND ST_DWithin(to_point, ST_MakePoint($4,$5)::geography, $6))
    OR (ST_DWithin(to_point,   ST_MakePoint($2,$3)::geography, $6) AND ST_DWithin(from_point, ST_MakePoint($4,$5)::geography, $6))
     ) LIMIT 1`,
    [vehicleType, pickup.lng, pickup.lat, drop.lng, drop.lat, FIXED_MATCH_RADIUS_M]);
  if (fixed.rows[0]) {
    return { fare_paise: fixed.rows[0].fare_paise, fare_kind: 'fixed', surge_mult: 1, ...e,
             label: `${fixed.rows[0].from_name} to ${fixed.rows[0].to_name}` };
  }

  // 2) Metered: base + distance + time, with minimum fare and festival surge.
  const r = (await db.query('SELECT * FROM fare_rules WHERE vehicle_type=$1', [vehicleType])).rows[0];
  if (!r) throw new Error('unknown vehicle type');
  const raw = r.base_paise + (e.distance_m / 1000) * r.per_km_paise + e.est_min * r.per_min_paise;
  const surge = await currentSurge();
  const fare = Math.max(r.min_fare_paise, Math.round((raw * surge) / 500) * 500); // round to Rs 5
  return { fare_paise: fare, fare_kind: 'metered', surge_mult: surge, ...e, label: 'Metered fare' };
}

module.exports = { quote };
