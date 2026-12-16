/**
 * Tres Cubos · programa de la planilla "Tres Cubos – Operación"
 *
 * Se pega en la planilla de Google (Extensiones → Apps Script) y se publica
 * como aplicación web. Hace tres cosas:
 *   1. Entrega a la página web y al cotizador los precios, los feriados y
 *      cuántos kilos hay pedidos cada día (doGet).
 *   2. Anota en la hoja Pedidos cada pedido que se manda desde la web (doPost).
 *   3. Si en la hoja Precios hay un correo, manda un aviso diario con los
 *      pedidos que siguen "por confirmar" (avisoDiario).
 *
 * Nunca entrega nombres, teléfonos ni direcciones de clientes: solo precios
 * y kilos por día.
 */

const HOJA_PRECIOS = 'Precios';
const HOJA_PEDIDOS = 'Pedidos';
const HOJA_FERIADOS = 'Feriados';
const DIAS_ADELANTE = 45;          // cuántos días hacia adelante se informan y se aceptan
const SEGUNDOS_CACHE = 60;         // la web ve los cambios de la planilla en un minuto o menos
const MAX_PEDIDOS_10_MIN = 30;     // freno contra alguien que aprieta el botón sin parar
const HORAS_SIN_CONFIRMAR = 12;    // para el aviso diario
const DIAS_REPARTO = [5, 6, 0];    // viernes, sábado, domingo (domingo = 0)

const ZONAS = { vg: 'Valle Grande', lampa: 'Lampa', colina: 'Colina', chicureo: 'Chicureo' };
const BLOQUES = { s1: '11:00–14:00', s2: '14:00–17:00', s3: '17:00–20:00' };
const CANCELADO = 'cancelado';

// Columnas de la hoja Pedidos, buscadas por su título (se pueden mover).
const TITULOS = {
  id: 'ID', recibido: 'Recibido', origen: 'Origen', estado: 'Estado', fecha: 'Fecha entrega',
  horario: 'Horario', cliente: 'Cliente', telefono: 'Teléfono', comuna: 'Comuna', direccion: 'Dirección',
  pack20: 'Pack 20', pack40: 'Pack 40', cubo: 'Bolsas cubo', roca: 'Bolsas Roca',
  despacho: 'Despacho $', ajuste: 'Ajuste $', pagado: 'Pagado', notas: 'Notas',
};

// ------------------------------------------------------------ entrada web

function doGet() {
  return json_(datosPublicos_());
}

function doPost(e) {
  let pedido;
  try {
    pedido = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, motivo: 'formato' });
  }
  if (pedido && pedido.sitio_web) return json_({ ok: true }); // campo trampa: solo lo llenan los robots
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false, motivo: 'ocupado' });
  try {
    return json_(registrarPedido_(pedido || {}));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, motivo: 'error' });
  } finally {
    lock.releaseLock();
  }
}

/** Al editar la planilla, la web ve el cambio en la próxima consulta. */
function onEdit() {
  CacheService.getScriptCache().remove('publico');
}

// ------------------------------------------------------------ lo público

function datosPublicos_() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('publico');
  if (guardado) return JSON.parse(guardado);

  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone();
  const p = leerPrecios_(ss);
  const publicos = Object.assign({}, p);
  delete publicos.correo_avisos;

  const hoy = fechaId_(new Date(), tz);
  const hasta = sumarDias_(hoy, DIAS_ADELANTE);
  const ocupado = {};
  const todo = kilosPorDia_(ss, tz, p);
  Object.keys(todo).forEach((dia) => {
    if (dia >= hoy && dia <= hasta) ocupado[dia] = todo[dia];
  });

  const datos = {
    ok: true,
    version: 1,
    actualizado: new Date().toISOString(),
    hoy: hoy,
    precios: publicos,
    feriados: leerFeriados_(ss, tz),
    capacidad: { cubo_kg: p.cap_cubo_kg, roca_kg: p.cap_roca_kg },
    ocupado: ocupado,
  };
  cache.put('publico', JSON.stringify(datos), SEGUNDOS_CACHE);
  return datos;
}

// ---------------------------------------------------------- leer planilla

/** Precios por su código (columna C de la hoja Precios). */
function leerPrecios_(ss) {
  const hoja = ss.getSheetByName(HOJA_PRECIOS);
  const filas = hoja.getRange(1, 1, hoja.getLastRow(), 3).getValues();
  const p = {};
  filas.forEach((f) => {
    const codigo = String(f[2] || '').trim();
    if (!/^[a-z0-9_]+$/.test(codigo)) return;
    p[codigo] = f[1] === '' ? null : f[1];
  });
  const faltan = ['precio_cubo', 'precio_roca', 'kg_cubo', 'kg_roca', 'pack20_precio', 'pack40_precio',
    'cap_cubo_kg', 'cap_roca_kg'].filter((k) => typeof p[k] !== 'number');
  if (faltan.length) throw new Error('Faltan precios en la hoja Precios: ' + faltan.join(', '));
  return p;
}

function leerFeriados_(ss, tz) {
  const hoja = ss.getSheetByName(HOJA_FERIADOS);
  if (!hoja || hoja.getLastRow() < 5) return [];
  return hoja.getRange(5, 1, hoja.getLastRow() - 4, 2).getValues()
    .filter((f) => esFecha_(f[0]))
    .map((f) => ({ date: fechaId_(f[0], tz), name: String(f[1] || 'Feriado') }));
}

function hojaPedidos_(ss) {
  const hoja = ss.getSheetByName(HOJA_PEDIDOS);
  const titulos = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map((t) => String(t).trim());
  const col = {};
  Object.keys(TITULOS).forEach((k) => {
    const i = titulos.indexOf(TITULOS[k]);
    if (i < 0) throw new Error('No encuentro la columna "' + TITULOS[k] + '" en la hoja Pedidos');
    col[k] = i;
  });
  return { hoja: hoja, col: col, ancho: titulos.length };
}

function filasPedidos_(ss) {
  const h = hojaPedidos_(ss);
  const n = h.hoja.getLastRow() - 1;
  h.filas = n > 0 ? h.hoja.getRange(2, 1, n, h.ancho).getValues() : [];
  return h;
}

const esFecha_ = (v) => Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime());
const num_ = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);

/** Kilos de cubo y de Roca de una fila, contando las bolsas de los packs. */
function kilosFila_(p, c, f) {
  const n20 = num_(f[c.pack20]);
  const n40 = num_(f[c.pack40]);
  const cubo = num_(f[c.cubo]) + n20 * p.pack20_cubo + n40 * p.pack40_cubo;
  const roca = num_(f[c.roca]) + n20 * p.pack20_roca + n40 * p.pack40_roca;
  return { cubo: cubo * p.kg_cubo, roca: roca * p.kg_roca };
}

/** { '2026-12-18': { cubo_kg, roca_kg, pedidos } } con todos los pedidos que no están cancelados. */
function kilosPorDia_(ss, tz, p, h) {
  h = h || filasPedidos_(ss);
  const c = h.col;
  const out = {};
  h.filas.forEach((f) => {
    if (!esFecha_(f[c.fecha])) return;
    if (String(f[c.estado]).trim().toLowerCase() === CANCELADO) return;
    const dia = fechaId_(f[c.fecha], tz);
    const k = kilosFila_(p, c, f);
    out[dia] = out[dia] || { cubo_kg: 0, roca_kg: 0, pedidos: 0 };
    out[dia].cubo_kg += k.cubo;
    out[dia].roca_kg += k.roca;
    out[dia].pedidos += 1;
  });
  return out;
}

// --------------------------------------------------------- anotar pedido

function registrarPedido_(pedido) {
  const ss = SpreadsheetApp.getActive();
  const tz = ss.getSpreadsheetTimeZone();
  const p = leerPrecios_(ss);
  const h = filasPedidos_(ss);
  const c = h.col;

  // ID: el que manda la web (va también en el mensaje de WhatsApp) o uno nuevo.
  let id = String(pedido.id || '').toUpperCase();
  if (!/^TC-[A-Z0-9-]{4,20}$/.test(id)) id = 'TC-' + Utilities.getUuid().slice(0, 8).toUpperCase();
  if (h.filas.some((f) => String(f[c.id]).toUpperCase() === id)) return { ok: true, id: id, repetido: true };

  const cache = CacheService.getScriptCache();
  const recientes = Number(cache.get('recientes') || 0);
  if (recientes >= MAX_PEDIDOS_10_MIN) return { ok: false, motivo: 'muchos' };

  // Validación: nunca se confía en lo que manda el navegador.
  const fecha = String(pedido.fecha || '');
  const hoy = fechaId_(new Date(), tz);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < hoy || fecha > sumarDias_(hoy, DIAS_ADELANTE)) {
    return { ok: false, motivo: 'fecha' };
  }
  const feriados = leerFeriados_(ss, tz).map((x) => x.date);
  if (DIAS_REPARTO.indexOf(diaSemana_(fecha)) < 0 && feriados.indexOf(fecha) < 0) {
    return { ok: false, motivo: 'fecha' };
  }
  if (!ZONAS[pedido.zona]) return { ok: false, motivo: 'zona' };
  if (!BLOQUES[pedido.bloque]) return { ok: false, motivo: 'horario' };

  const pide = pedido.carro || {};
  const carro = {
    pack20: entero_(pide.pack20, p.pack20_max || 6),
    pack40: entero_(pide.pack40, p.pack40_max || 3),
    cubo: entero_(pide.cubo, p.max_cubo_pedido || 60),
    roca: entero_(pide.roca, p.max_roca_pedido || 30),
  };
  if (carro.pack20 + carro.pack40 + carro.cubo + carro.roca === 0) return { ok: false, motivo: 'vacio' };

  const cuenta = precio_(p, carro, pedido.zona);
  const notas = [];
  const personas = entero_(pedido.personas, 1000);
  if (personas) notas.push('Evento para ' + personas + ' personas.');
  if (typeof pedido.total_web === 'number' && Math.round(pedido.total_web) !== cuenta.total) {
    notas.push('⚠ La web le mostró ' + pesos_(pedido.total_web) + ' (los precios cambiaron mientras pedía).');
  }

  // Tope del día: si no cabe se anota igual (el cliente ya escribió por WhatsApp), con alerta.
  const dia = kilosPorDia_(ss, tz, p, h)[fecha] || { cubo_kg: 0, roca_kg: 0 };
  const k = kilosFila_(p, c, filaCarro_(c, h.ancho, carro));
  const sobreTope = dia.cubo_kg + k.cubo > p.cap_cubo_kg + 1e-9 || dia.roca_kg + k.roca > p.cap_roca_kg + 1e-9;
  if (sobreTope) notas.push('⚠ PASA EL TOPE DEL DÍA: revisa antes de confirmar.');

  const fila = new Array(h.ancho).fill(null);
  fila[c.id] = id;
  fila[c.recibido] = new Date();
  fila[c.origen] = 'web';
  fila[c.estado] = 'por confirmar';
  fila[c.fecha] = fecha;
  fila[c.horario] = BLOQUES[pedido.bloque];
  fila[c.cliente] = texto_(pedido.cliente, 60);
  fila[c.comuna] = ZONAS[pedido.zona];
  fila[c.direccion] = texto_(pedido.direccion, 120);
  fila[c.pack20] = carro.pack20 || '';
  fila[c.pack40] = carro.pack40 || '';
  fila[c.cubo] = carro.cubo || '';
  fila[c.roca] = carro.roca || '';
  fila[c.despacho] = cuenta.despacho;
  fila[c.pagado] = 'no';
  fila[c.notas] = notas.join(' ');

  // Se escribe solo en las columnas de datos: las grises tienen fórmulas.
  const r = primeraFilaLibre_(h);
  Object.keys(c).forEach((k2) => {
    if (fila[c[k2]] !== null) h.hoja.getRange(r, c[k2] + 1).setValue(fila[c[k2]]);
  });

  cache.put('recientes', String(recientes + 1), 600);
  cache.remove('publico');
  return { ok: true, id: id, total: cuenta.total, sobreTope: sobreTope };
}

function filaCarro_(c, ancho, carro) {
  const f = new Array(ancho).fill('');
  f[c.pack20] = carro.pack20; f[c.pack40] = carro.pack40; f[c.cubo] = carro.cubo; f[c.roca] = carro.roca;
  return f;
}

function primeraFilaLibre_(h) {
  const c = h.col;
  for (let i = 0; i < h.filas.length; i++) {
    const f = h.filas[i];
    if (f[c.id] === '' && f[c.fecha] === '' && f[c.cliente] === '') return i + 2;
  }
  return h.filas.length + 2;
}

/** Mismas reglas que la web (src/pricing.js). */
function precio_(p, carro, zona) {
  const bienes = carro.pack40 * p.pack40_precio + carro.pack20 * p.pack20_precio
    + carro.cubo * p.precio_cubo + carro.roca * p.precio_roca;
  const bolsas = carro.pack40 * (p.pack40_cubo + p.pack40_roca) + carro.pack20 * (p.pack20_cubo + p.pack20_roca)
    + carro.cubo + carro.roca;
  const vg = zona === 'vg';
  let despacho = 0;
  if (carro.pack40 > 0) despacho = 0;
  else if (carro.pack20 > 0) despacho = vg ? 0 : p.pack20_despacho_fuera;
  else if (bolsas < (vg ? p.gratis_desde_vg : p.gratis_desde_otras)) despacho = vg ? p.despacho_vg : p.despacho_otras;
  return { bienes: bienes, despacho: despacho, total: bienes + despacho };
}

// ------------------------------------------------------------- aviso diario

/** Correr una vez a mano (Ejecutar → instalarAviso) para recibir el aviso cada mañana. */
function instalarAviso() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'avisoDiario')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('avisoDiario').timeBased().everyDays(1).atHour(10).create();
}

function avisoDiario() {
  const ss = SpreadsheetApp.getActive();
  const correo = String(leerPrecios_(ss).correo_avisos || '').trim();
  if (!correo) return;
  const tz = ss.getSpreadsheetTimeZone();
  const h = filasPedidos_(ss);
  const c = h.col;
  const limite = Date.now() - HORAS_SIN_CONFIRMAR * 3600 * 1000;
  const pendientes = h.filas.filter((f) => String(f[c.estado]).trim() === 'por confirmar'
    && esFecha_(f[c.recibido]) && f[c.recibido].getTime() < limite);
  if (!pendientes.length) return;
  const lineas = pendientes.map((f) => '• ' + f[c.id] + ' · ' + fechaId_(f[c.fecha], tz) + ' · '
    + (f[c.cliente] || 'sin nombre') + ' · ' + (f[c.comuna] || ''));
  MailApp.sendEmail(correo, 'Tres Cubos: ' + pendientes.length + ' pedido(s) sin confirmar',
    'Estos pedidos de la web llevan más de ' + HORAS_SIN_CONFIRMAR + ' horas "por confirmar".\n'
    + 'Si el cliente nunca escribió por WhatsApp, cámbialos a "cancelado" para liberar el hielo.\n\n'
    + lineas.join('\n') + '\n\n' + ss.getUrl());
}

// ---------------------------------------------------------------- pruebas

/** Ejecutar → probar: muestra en el registro lo que recibe la web. */
function probar() {
  CacheService.getScriptCache().remove('publico');
  console.log(JSON.stringify(datosPublicos_(), null, 2));
}

// ------------------------------------------------------------ utilidades

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function fechaId_(d, tz) {
  return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
}

function sumarDias_(id, n) {
  const p = id.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.toISOString().slice(0, 10);
}

function diaSemana_(id) {
  const p = id.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
}

function entero_(v, max) {
  const n = Math.floor(Number(v));
  if (!isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}

/** Texto corto y sin fórmulas (algo que parte con = + - @ se guarda como texto). */
function texto_(v, max) {
  const s = String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function pesos_(n) {
  return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
