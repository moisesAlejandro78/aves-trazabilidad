// UI + simulación + CRUD
const aves = new Map();   // estado local (para animar)
let especies = [];
let historial = [];
const $id = id => document.getElementById(id);

function pintar(cont, a, prefijo) {
  let el = document.getElementById(prefijo + a.id);
  if (!el) {
    el = document.createElement('div');
    el.id = prefijo + a.id;
    el.className = 'bird';           // reutiliza el sprite animado de main.css
    el.title = a.nombre;
    cont.appendChild(el);
  }
  el.style.left = a.pos_x + 'px';
  el.style.top = a.pos_y + 'px';
  el.style.filter = 'hue-rotate(' + a.color_hue + 'deg)';
  el.style.transform = 'scale(' + a.tamano + ')';
  return el;
}

function agregarLocal(a) {
  const v = Number(a.velocidad) || 1;
  const ave = {
    ...a,
    pos_x: Number(a.pos_x), pos_y: Number(a.pos_y),
    tamano: Number(a.tamano), color_hue: Number(a.color_hue),
    vx: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random()) * v,
    vy: (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random()) * v
  };
  aves.set(ave.id, ave);
  pintar($id('aviario'), ave, 'ave-');
  renderLista();
}

// ---------- CREATE ----------
async function crearAve() {
  const e = especies[Math.floor(Math.random() * especies.length)];
  const ave = {
    id: crypto.randomUUID(),
    nombre: e.nombre + ' #' + Math.floor(Math.random() * 1000),
    especie_id: e.id,
    color_hue: Math.floor(Math.random() * 360),
    tamano: Number(e.tamano),
    velocidad: Number(e.velocidad_base),
    estado: 'viva',
    pos_x: Math.floor(Math.random() * 800),
    pos_y: 40 + Math.floor(Math.random() * 300)
  };
  const ev = await emitirEvento('ave_creada', ave.id, ave); // 1) evento (verdad)
  await proyectar(ev);                                       // 2) proyección SQL
  agregarLocal(ave);
}

// ---------- UPDATE ----------
async function cambiarColor(id) {
  const hue = Math.floor(Math.random() * 360);
  const ev = await emitirEvento('color_cambiado', id, { color_hue: hue });
  await proyectar(ev);
  const a = aves.get(id); a.color_hue = hue;
  pintar($id('aviario'), a, 'ave-');
  renderLista();
}

// ---------- DELETE (lógico) ----------
async function eliminarAve(id) {
  const ev = await emitirEvento('ave_eliminada', id, {});
  await proyectar(ev);
  const el = $id('ave-' + id); if (el) el.remove();
  aves.delete(id);
  renderLista();
}

// ---------- READ ----------
function renderLista() {
  $id('lista').innerHTML = [...aves.values()].map(a =>
    `<tr><td>${a.nombre}</td><td>${a.color_hue}°</td>
     <td><button data-a="color" data-id="${a.id}">Color</button>
         <button data-a="del" data-id="${a.id}">Eliminar</button></td></tr>`
  ).join('');
}

// ---------- SIMULACIÓN ----------
function tick() {
  const w = $id('aviario').clientWidth - 34, h = $id('aviario').clientHeight - 24;
  aves.forEach(a => {
    a.pos_x += a.vx; a.pos_y += a.vy;
    if (a.pos_x < 0 || a.pos_x > w) a.vx *= -1;
    if (a.pos_y < 32 || a.pos_y > h) a.vy *= -1;
    pintar($id('aviario'), a, 'ave-');
  });
  requestAnimationFrame(tick);
}

// Registrar posición cada 5 s (NO cada frame, para no gastar la cuota de Firestore)
let registrando = true;
setInterval(() => {
  if (!registrando) return;
  aves.forEach(async a => {
    const ev = await emitirEvento('ave_movida', a.id, { pos_x: Math.round(a.pos_x), pos_y: Math.round(a.pos_y) });
    await proyectar(ev);
  });
}, 5000);

// ---------- VIAJE EN EL TIEMPO ----------
async function cargarHistorial() {
  historial = await leerEventos();
  const s = $id('slider');
  s.min = 0; s.max = Math.max(historial.length - 1, 0); s.value = s.max;
  mostrarEn(Number(s.value));
}

function mostrarEn(k) {
  const cont = $id('pasado');
  cont.innerHTML = '';
  if (!historial.length) { $id('etiqueta').textContent = 'Sin eventos'; return; }
  const mapa = new Map();
  historial.slice(0, k + 1).forEach(ev => reducir(mapa, ev));
  mapa.forEach(a => { if (a.estado !== 'eliminada') pintar(cont, a, 'p-'); });
  const ev = historial[k];
  $id('etiqueta').textContent = `Evento ${k + 1}/${historial.length} · ${ev.tipo} · ${new Date(ev.ts).toLocaleString()}`;
}

// ---------- ARRANQUE ----------
async function iniciar() {
  const r1 = await sb.from('especies').select('*');
  if (r1.error) return alert('Error leyendo especies: ' + r1.error.message);
  especies = r1.data;

  const r2 = await sb.from('aves').select('*').eq('estado', 'viva');
  if (r2.error) return alert('Error leyendo aves: ' + r2.error.message);
  r2.data.forEach(agregarLocal);

  $id('btnCrear').onclick = crearAve;
  $id('btnPausa').onclick = e => { registrando = !registrando; e.target.textContent = registrando ? 'Pausar registro' : 'Reanudar registro'; };
  $id('btnRecon').onclick = async () => {
    if (!confirm('Esto borra la tabla aves y la regenera desde Firestore. ¿Continuar?')) return;
    const n = await reconstruirSQL();
    alert('SQL reconstruido: ' + n + ' aves.');
    location.reload();
  };
  $id('btnHist').onclick = cargarHistorial;
  $id('slider').oninput = e => mostrarEn(Number(e.target.value));
  $id('lista').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'color') cambiarColor(b.dataset.id);
    if (b.dataset.a === 'del') eliminarAve(b.dataset.id);
  };

  cargarHistorial();
  tick();
}
window.addEventListener('load', iniciar);
