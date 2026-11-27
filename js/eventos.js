// FIRESTORE: log de eventos inmutable (fuente de la verdad)
let _contador = 0;

async function emitirEvento(tipo, ave_id, payload) {
  const ts = Date.now();
  const ev = {
    tipo,
    ave_id,
    payload,
    ts,
    seq: ts * 1000 + (_contador++ % 1000) // orden global creciente
  };
  await fs.collection('eventos').add(ev);
  return ev;
}

async function leerEventos() {
  const snap = await fs.collection('eventos').orderBy('seq').get();
  return snap.docs.map(d => d.data());
}
