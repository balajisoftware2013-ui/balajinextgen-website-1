// Distance and time estimates. Straight-line distance x 1.3 approximates road distance
// in Mathura's lanes. Swap for Google Directions / OSRM / Mappls when you want exact routes.
const SPEED_KMH = { bike: 22, erickshaw: 16, auto: 18, cab: 22 };

function haversineM(a, b) {
  const R = 6371000, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function estimate(pickup, drop, vehicleType) {
  const distance_m = Math.round(haversineM(pickup, drop) * 1.3);
  const speed = SPEED_KMH[vehicleType] || 18;
  const est_min = Math.max(3, Math.round((distance_m / 1000 / speed) * 60));
  return { distance_m, est_min };
}

module.exports = { haversineM, estimate };
