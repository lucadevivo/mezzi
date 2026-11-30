// Split della vacante 96473a70 (Fiesta 69195.8->69252.5, 56.7 km) in 3 corse
// distinte, da evidenze foto+audio di Gabriele (14/11). NON committato (come gli
// altri correggi-*/aggiorna-*). Idempotente: aborta se la vacante non e' piu' pending.
//   A 69195.8->69213.7  17.9 km  fisioterapia -> Marco
//   B 69213.7->69235.0  21.3 km  Ciampino a/r -> Gabriele ("viaggio mio")
//   C 69235.0->69252.5  17.5 km  fisioterapia -> Marco
const D = require('better-sqlite3');
const { randomUUID } = require('crypto');
const db = new D('/app/data/mezzi.db');

const VAC = '96473a70-83aa-447e-bb4d-83530d16cfff';
const FISIO = '0207a275-6cdf-4250-8c3f-378d33bb1976'; // trip_categories.fisioterapia
const CONS = 18.6; // km/l libretto Fiesta in uso
const now = Date.now();

const v = db.prepare('select * from unclaimed_trips where id=?').get(VAC);
if (!v) throw new Error('vacante inesistente');
if (v.status !== 'pending') throw new Error(`gia applicato? vacante status=${v.status}`);

// quote: somma km = v.distance_km esatta; somma cost = v.cost_cents esatta
const segs = [
  { user: 'u-marco',    s: 69195.8, e: 69213.7, km: 17.9, cat: FISIO, cost: 211, lbl: 'fisioterapia' },
  { user: 'u-gabriele', s: 69213.7, e: 69235.0, km: 21.3, cat: null,  cost: 251, lbl: 'Ciampino a/r' },
  { user: 'u-marco',    s: 69235.0, e: 69252.5, km: 17.5, cat: FISIO, cost: 206, lbl: 'fisioterapia' },
];
const sumKm = segs.reduce((a, x) => a + x.km, 0);
const sumCost = segs.reduce((a, x) => a + x.cost, 0);
if (Math.abs(sumKm - v.distance_km) > 0.01) throw new Error(`km non tornano: ${sumKm} vs ${v.distance_km}`);
if (sumCost !== v.cost_cents) throw new Error(`cost non torna: ${sumCost} vs ${v.cost_cents}`);

const insTrip = db.prepare(`insert into trips
  (id,vehicle_id,user_id,odometer_start_km,odometer_end_km,distance_km,started_at,ended_at,status,note,cost_cents,liters_estimated,unit_price_used_cents,unclaimed_trip_id,category_id,created_at,updated_at)
  values (@id,@vehicle_id,@user_id,@s,@e,@km,@started_at,@ended_at,'closed',@note,@cost,@liters,@price,@vac,@cat,@now,@now)`);
const insLedger = db.prepare(`insert into ledger_entries
  (id,user_id,vehicle_id,type,amount_cents,source_type,source_id,occurred_at,description,amount_km,created_at)
  values (@id,@user,'v-fiesta','consumption_charge',@amount_cents,'unclaimed_trip',@vac,@now,@desc,@amount_km,@now)`);
const updVac = db.prepare('update unclaimed_trips set status=?, claimed_by_user_id=?, resolved_at=?, resolution_note=?, updated_at=? where id=?');
const insAudit = db.prepare(`insert into audit_log (id,user_id,action,entity_type,entity_id,payload,occurred_at,created_at)
  values (@id,null,'unclaimed.split','unclaimed_trip',@vac,@payload,@now,@now)`);

const tx = db.transaction(() => {
  for (const g of segs) {
    insTrip.run({ id: randomUUID(), vehicle_id: 'v-fiesta', user_id: g.user, s: g.s, e: g.e, km: g.km,
      started_at: v.window_start_at, ended_at: v.detected_at,
      note: `Corsa reclamata (${g.lbl}, foto Gabriele 14/11)`, cost: g.cost,
      liters: g.km / CONS, price: v.unit_price_used_cents, vac: VAC, cat: g.cat, now });
    insLedger.run({ id: randomUUID(), user: g.user, amount_cents: -g.cost,
      vac: VAC, desc: `${Math.round(g.km)} km non registrati (${g.lbl})`, amount_km: -g.km, now });
  }
  updVac.run('claimed', null, now,
    'Divisa da evidenze foto (14/11): fisioterapia 17,9+17,5 km -> Marco; Ciampino a/r 21,3 km -> Gabriele', now, VAC);
  insAudit.run({ id: randomUUID(), vac: VAC,
    payload: JSON.stringify({ segments: segs.map((x) => ({ user: x.user, km: x.km, lbl: x.lbl })), source: 'foto+audio Gabriele 14/11' }), now });
});
tx();

// verifica
const bal = db.prepare("select user_id, round(sum(amount_km),1) km from ledger_entries where vehicle_id='v-fiesta' group by user_id order by km").all();
const odo = db.prepare("select current_odometer_km from vehicles where id='v-fiesta'").get().current_odometer_km;
const attrib = db.prepare("select round(sum(distance_km),1) k from trips where vehicle_id='v-fiesta' and status='closed'").get().k;
console.log('OK. Saldi Fiesta:', JSON.stringify(bal));
console.log('Odometro Fiesta:', odo, '| km attribuiti (corse chiuse):', attrib);
console.log('Vacanti pending restanti:', JSON.stringify(db.prepare("select count(*) n, round(sum(distance_km),1) km from unclaimed_trips where vehicle_id='v-fiesta' and status='pending'").get()));
