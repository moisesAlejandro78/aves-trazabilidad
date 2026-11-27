// SUPABASE: proyección del estado actual a partir de los eventos

// Aplica UN evento en SQL (modo "en vivo")
async function proyectar(ev) {
  const p = ev.payload;
  const ahora = new Date().toISOString();
  let r;
  switch (ev.tipo) {
    case 'ave_creada':
      r = await sb.from('aves').upsert(p);
      break;
    case 'ave_movida':
      r = await sb.from('aves').update({ pos_x: p.pos_x, pos_y: p.pos_y, updated_at: ahora }).eq('id', ev.ave_id);
      break;
    case 'color_cambiado':
      r = await sb.from('aves').update({ color_hue: p.color_hue, updated_at: ahora }).eq('id', ev.ave_id);
      break;
    case 'ave_eliminada':
      r = await sb.from('aves').update({ estado: 'eliminada', updated_at: ahora }).eq('id', ev.ave_id);
      break;
  }
  if (r && r.error) console.error('Error SQL:', ev.tipo, r.error);
}

// Reductor puro: aplica un evento sobre un Map en memoria (sirve para reconstruir y viajar en el tiempo)
function reducir(mapa, ev) {
  const p = ev.payload;
  if (ev.tipo === 'ave_creada') {
    mapa.set(ev.ave_id, { ...p });
  } else if (mapa.has(ev.ave_id)) {
    const a = mapa.get(ev.ave_id);
    if (ev.tipo === 'ave_movida') { a.pos_x = p.pos_x; a.pos_y = p.pos_y; }
    else if (ev.tipo === 'color_cambiado') { a.color_hue = p.color_hue; }
    else if (ev.tipo === 'ave_eliminada') { a.estado = 'eliminada'; }
  }
  return mapa;
}

// Borra la tabla aves y la regenera SOLO con los eventos
async function reconstruirSQL() {
  const evs = await leerEventos();
  const mapa = new Map();
  evs.forEach(ev => reducir(mapa, ev));

  const del = await sb.from('aves').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (del.error) { console.error(del.error); return 0; }

  const filas = [...mapa.values()];
  if (filas.length) {
    const ins = await sb.from('aves').upsert(filas);
    if (ins.error) { console.error(ins.error); return 0; }
  }
  return filas.length;
}
