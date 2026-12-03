// Background automation. Runs inside the API process; move to a worker if you scale to many servers.
const cron = require('node-cron');
const db = require('./db');
const dispatch = require('./dispatch');
const notify = require('./notify');

function start() {
  // Every minute: wake scheduled rides 10 min before pickup, retry stuck searches, drop stale drivers.
  cron.schedule('* * * * *', async () => {
    try {
      const due = await db.query(
        `UPDATE rides SET status='searching' WHERE status='scheduled' AND scheduled_for <= now() + interval '10 minutes' RETURNING id`);
      for (const r of due.rows) dispatch.offerNext(r.id).catch(console.error);

      // Rides left in 'searching' with no live offer (e.g. server restart) get re-dispatched.
      const stuck = await db.query(
        `SELECT r.id FROM rides r WHERE r.status='searching' AND r.created_at < now() - interval '40 seconds'
           AND NOT EXISTS (SELECT 1 FROM ride_offers o WHERE o.ride_id=r.id AND o.outcome='sent' AND o.created_at > now() - interval '30 seconds')`);
      for (const r of stuck.rows) dispatch.offerNext(r.id).catch(console.error);

      await db.query(`UPDATE drivers SET online=FALSE WHERE online AND NOT busy AND (location_at IS NULL OR location_at < now() - interval '10 minutes')`);
    } catch (e) { console.error('job error', e); }
  });

  // Every Monday 06:00 IST: weekly payout = UPI earnings owed to driver minus cash commission owed by driver.
  cron.schedule('0 6 * * 1', async () => {
    try {
      const { rows } = await db.query(`SELECT d.user_id, d.wallet_paise, d.commission_due_paise, u.phone FROM drivers d JOIN users u ON u.id=d.user_id
        WHERE d.wallet_paise > 0 OR d.commission_due_paise > 0`);
      for (const d of rows) {
        const net = +d.wallet_paise - +d.commission_due_paise;
        if (net > 0) {
          await db.query(`INSERT INTO payouts (driver_id, amount_paise, period_end) VALUES ($1,$2,current_date)`, [d.user_id, net]);
          notify.whatsapp(d.phone, `Your weekly payout of Rs ${(net / 100).toFixed(0)} is being processed.`);
        }
        await db.query('UPDATE drivers SET wallet_paise=0, commission_due_paise=$2 WHERE user_id=$1', [d.user_id, Math.max(0, -net)]);
      }
    } catch (e) { console.error('payout job error', e); }
  }, { timezone: 'Asia/Kolkata' });
}

module.exports = { start };
