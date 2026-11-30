/*
 * 28/11/2026: consumo Fiat 500 da 19,6 (libretto) a 14 km/l (medie reali), ricalcolando lo storico.
 * - vehicles.declared_consumption_km_l = 14
 * - rifornimenti: ledger append-only, una riga 'adjustment' per rifornimento con
 *   amount_km = litri × (14 − 19,6) (riferita al refuel via source_id)
 * - corse e corse da reclamare: i km addebitati non cambiano; si ricalcolano le stime in euro
 *   (liters_estimated = km/14, cost_cents = litri × prezzo usato allora)
 * Rieseguibile: se la correzione c'è già non fa niente. DRY=1 per la prova senza scrivere.
 *   docker exec -i -e DRY=1 mezzi-app node - < scripts/ricalcola-500-14kml.cjs
 */
const { randomUUID } = require('node:crypto');
const db = require('better-sqlite3')('/app/data/mezzi.db');
db.pragma('foreign_keys = ON');

const V = 'v-500', OLD = 19.6, NEW = 14;
const DESC = 'Ricalcolo consumo Fiat 500: 19,6 → 14 km/l';
const DRY = process.env.DRY === '1';

const saldi = () => db.prepare(`select u.name, round(sum(l.amount_km),1) km from ledger_entries l
  join user u on u.id=l.user_id where l.vehicle_id=? group by u.id`).all(V);

if (db.prepare(`select 1 from ledger_entries where vehicle_id=? and description=?`).get(V, DESC)) {
  console.log('Già fatto.'); console.table(saldi()); process.exit(0);
}
const v = db.prepare('select declared_consumption_km_l c from vehicles where id=?').get(V);
if (v.c !== OLD) throw new Error(`Consumo attuale ${v.c}, atteso ${OLD}: fermo tutto`);

const refuels = db.prepare(`select r.id, r.user_id, r.liters, r.refueled_at, l.amount_km credited
  from refuels r join ledger_entries l on l.source_type='refuel' and l.source_id=r.id and l.type='refuel_credit'
  where r.vehicle_id=?`).all(V);
const trips = db.prepare(`select id, distance_km, unit_price_used_cents p from trips
  where vehicle_id=? and status='closed'`).all(V);
const unclaimed = db.prepare(`select id, distance_km, unit_price_used_cents p from unclaimed_trips where vehicle_id=?`).all(V);

console.log('Prima:'); console.table(saldi());
const now = Date.now();
const ins = db.prepare(`insert into ledger_entries (id,user_id,vehicle_id,type,amount_cents,amount_km,source_type,
  source_id,reverses_entry_id,occurred_at,description,created_at) values (?,?,?,'adjustment',0,?,'refuel',?,null,?,?,?)`);
const updTrip = db.prepare(`update trips set liters_estimated=?, cost_cents=?,
  consumption_km_l_used=case when consumption_km_l_used is null then null else ? end, updated_at=? where id=?`);
const updUncl = db.prepare(`update unclaimed_trips set liters_estimated=?, cost_cents=?, updated_at=? where id=?`);

const run = db.transaction(() => {
  for (const r of refuels) {
    const km = Math.round(r.liters * (NEW - OLD) * 100) / 100;
    if (Math.abs(r.credited - r.liters * OLD) > 0.2) throw new Error(`Refuel ${r.id}: accredito inatteso ${r.credited}`);
    console.log(`  refuel ${r.id.slice(0, 8)} ${r.user_id}: ${r.liters.toFixed(2)} l, ${r.credited.toFixed(1)} → ${(r.credited + km).toFixed(1)} km`);
    ins.run(randomUUID(), r.user_id, V, km, r.id, r.refueled_at, DESC, now);
  }
  for (const t of trips) { const l = t.distance_km / NEW; updTrip.run(l, Math.round(l * t.p), NEW, now, t.id); }
  for (const t of unclaimed) { const l = t.distance_km / NEW; updUncl.run(l, Math.round(l * t.p), now, t.id); }
  db.prepare('update vehicles set declared_consumption_km_l=?, updated_at=? where id=?').run(NEW, now, V);
  db.prepare(`insert into audit_log (id,user_id,action,entity_type,entity_id,payload,occurred_at,created_at)
    values (?, 'u-luca', 'vehicle.consumption_recalc', 'vehicle', ?, ?, ?, ?)`)
    .run(randomUUID(), V, JSON.stringify({ from: OLD, to: NEW, refuels: refuels.length, trips: trips.length, unclaimed: unclaimed.length }), now, now);
  console.log(`Corse ricalcolate: ${trips.length}, da reclamare: ${unclaimed.length}`);
  console.log('Dopo:'); console.table(saldi());
  if (DRY) throw new Error('DRY: annullato');
});
try { run(); } catch (e) { if (DRY && e.message.startsWith('DRY')) console.log('(prova, niente scritto)'); else throw e; }
