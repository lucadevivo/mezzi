// Promuove Gabriele ad admin (richiesta utente: poter assegnare le corse come Luca).
// Ruolo binario in questa app: admin abilita tendina «Assegna a» + area Admin completa.
const D = require('better-sqlite3');
const db = new D('/app/data/mezzi.db');
const r = db.prepare("update user set role = 'admin' where id = 'u-gabriele' and role != 'admin'").run();
console.log('righe aggiornate:', r.changes);
console.log(JSON.stringify(db.prepare("select id, name, role from user where role = 'admin'").all()));
