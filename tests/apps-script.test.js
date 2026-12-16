// Prueba el programa de la planilla (apps-script/Codigo.gs) con una planilla de mentira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';

const CODE = readFileSync(new URL('../apps-script/Codigo.gs', import.meta.url), 'utf8');
const TZ = 'America/Santiago';
const dateCell = (id) => { const [y, m, d] = id.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
const ymd = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
const addDays = (id, n) => { const d = dateCell(id); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };

/** Próximo viernes (o el de la semana siguiente) contado desde hoy en Santiago. */
function nextFriday() {
  let id = addDays(ymd(new Date()), 1);
  while (dateCell(id).getUTCDay() !== 5) id = addDays(id, 1);
  return id;
}
function nextWednesday() {
  let id = addDays(ymd(new Date()), 1);
  while (dateCell(id).getUTCDay() !== 3) id = addDays(id, 1);
  return id;
}

class Sheet {
  constructor(rows) { this.rows = rows; }
  getLastRow() { return this.rows.length; }
  getLastColumn() { return Math.max(...this.rows.map((r) => r.length)); }
  getRange(r, c, nr = 1, nc = 1) {
    const sheet = this;
    return {
      getValues: () => Array.from({ length: nr }, (_, i) =>
        Array.from({ length: nc }, (_, j) => (sheet.rows[r - 1 + i] || [])[c - 1 + j] ?? '')),
      setValue: (v) => {
        while (sheet.rows.length < r) sheet.rows.push([]);
        // Como Google Sheets: un texto con forma de fecha queda como fecha.
        sheet.rows[r - 1][c - 1] = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? dateCell(v) : v;
      },
    };
  }
}

const TITULOS = ['ID', 'Recibido', 'Origen', 'Estado', 'Fecha entrega', 'Día', 'Horario', 'Cliente', 'Teléfono',
  'Comuna', 'Dirección', 'Pack 20', 'Pack 40', 'Bolsas cubo', 'Bolsas Roca', 'Kilos cubo', 'Kilos Roca',
  'Kilos total', 'Subtotal $', 'Despacho $', 'Ajuste $', 'Total $', 'Pagado', 'Medio de pago', 'Notas'];
const C = Object.fromEntries(TITULOS.map((t, i) => [t, i]));

function planilla(pedidos = []) {
  const precios = [
    ['Precios y reglas'], [''], [''], ['Qué es', 'Valor', 'Código (no tocar)'],
    ['Cubo', 1990, 'precio_cubo'], ['kg', 2, 'kg_cubo'], ['Roca', 2990, 'precio_roca'], ['kg', 1.5, 'kg_roca'],
    ['', 60, 'max_cubo_pedido'], ['', 30, 'max_roca_pedido'],
    ['Pack 20 personas'], ['', 8, 'pack20_cubo'], ['', 2, 'pack20_roca'], ['', 19700, 'pack20_precio'],
    ['', 6, 'pack20_max'], ['', 1500, 'pack20_despacho_fuera'],
    ['', 12, 'pack40_cubo'], ['', 3, 'pack40_roca'], ['', 29900, 'pack40_precio'], ['', 3, 'pack40_max'],
    ['', 2500, 'despacho_vg'], ['', 3000, 'despacho_otras'], ['', 5, 'gratis_desde_vg'], ['', 8, 'gratis_desde_otras'],
    ['', 80, 'cap_cubo_kg'], ['', 20, 'cap_roca_kg'], ['', 15, 'personas_por_roca'],
    ['', 'jorge@example.com', 'correo_avisos'],
  ];
  const filas = [TITULOS.slice()];
  for (const p of pedidos) {
    const f = new Array(TITULOS.length).fill('');
    for (const [k, v] of Object.entries(p)) f[C[k]] = k === 'Fecha entrega' ? dateCell(v) : v;
    filas.push(f);
  }
  // Filas vacías con fórmulas, como en la planilla real.
  for (let i = 0; i < 5; i++) { const f = new Array(TITULOS.length).fill(''); f[C['Día']] = ''; filas.push(f); }
  const sheets = {
    Precios: new Sheet(precios),
    Pedidos: new Sheet(filas),
    Feriados: new Sheet([['Feriados'], [''], [''], ['Fecha', 'Feriado'], [dateCell(nextWednesday()), 'Feriado de prueba']]),
  };
  const store = new Map();
  const ctx = vm.createContext({
    console,
    SpreadsheetApp: { getActive: () => ({ getSpreadsheetTimeZone: () => TZ, getSheetByName: (n) => sheets[n], getUrl: () => 'https://docs' }) },
    CacheService: { getScriptCache: () => ({ get: (k) => store.get(k) ?? null, put: (k, v) => store.set(k, v), remove: (k) => store.delete(k) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    Utilities: { formatDate: (d) => ymd(d), getUuid: () => randomUUID() },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ setMimeType: () => ({ body: s }) }) },
  });
  vm.runInContext(CODE, ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).body);
  const get = () => JSON.parse(ctx.doGet().body);
  return { sheets, post, get, store };
}

const viernes = nextFriday();
const pedido = (extra = {}) => ({ id: 'TC-1218-ABCD', fecha: viernes, bloque: 's2', zona: 'lampa', cliente: 'Carolina',
  direccion: 'Pasaje 1', carro: { pack20: 0, pack40: 0, cubo: 3, roca: 1 }, personas: 0, total_web: 11960, ...extra });

test('entrega precios, feriados y kilos ocupados sin datos de clientes', () => {
  const { get } = planilla([
    { ID: 'A', Estado: 'confirmado', 'Fecha entrega': viernes, Cliente: 'Pedro', 'Pack 40': 1 },
    { ID: 'B', Estado: 'cancelado', 'Fecha entrega': viernes, Cliente: 'Ana', 'Bolsas cubo': 20 },
    { ID: 'C', Estado: 'por confirmar', 'Fecha entrega': viernes, Cliente: 'Luis', 'Bolsas cubo': 2, 'Bolsas Roca': 2 },
  ]);
  const d = get();
  assert.equal(d.ok, true);
  assert.equal(d.precios.precio_cubo, 1990);
  assert.equal(d.precios.correo_avisos, undefined);
  assert.deepEqual(d.capacidad, { cubo_kg: 80, roca_kg: 20 });
  assert.deepEqual(d.ocupado[viernes], { cubo_kg: 28, roca_kg: 7.5, pedidos: 2 });
  assert.equal(d.feriados[0].name, 'Feriado de prueba');
  assert.doesNotMatch(JSON.stringify(d), /Pedro|Ana|Luis/);
});

test('anota un pedido de la web con precio y despacho calculados en la planilla', () => {
  const { post, sheets } = planilla();
  const r = post(pedido({ total_web: 10000 }));
  assert.deepEqual([r.ok, r.id, r.total, r.sobreTope], [true, 'TC-1218-ABCD', 3 * 1990 + 2990 + 3000, false]);
  const fila = sheets.Pedidos.rows[1];
  assert.equal(fila[C.Estado], 'por confirmar');
  assert.equal(fila[C.Origen], 'web');
  assert.equal(ymd(fila[C['Fecha entrega']]), viernes);
  assert.equal(fila[C.Horario], '14:00–17:00');
  assert.equal(fila[C.Comuna], 'Lampa');
  assert.equal(fila[C['Bolsas cubo']], 3);
  assert.equal(fila[C['Despacho $']], 3000);
  assert.equal(fila[C['Día']], '', 'no pisa las columnas con fórmulas');
  assert.match(fila[C.Notas], /La web le mostró \$10\.000/);
});

test('el mismo pedido dos veces se anota una sola vez', () => {
  const { post, sheets } = planilla();
  post(pedido());
  assert.equal(post(pedido()).repetido, true);
  assert.equal(sheets.Pedidos.rows.filter((f) => f[C.ID] === 'TC-1218-ABCD').length, 1);
});

test('rechaza días sin reparto, fechas raras, zonas y carros vacíos', () => {
  const { post } = planilla();
  let jueves = viernes; jueves = addDays(jueves, -1);
  if (jueves !== nextWednesday()) assert.equal(post(pedido({ fecha: jueves })).motivo, 'fecha');
  assert.equal(post(pedido({ fecha: '2020-01-03' })).motivo, 'fecha');
  assert.equal(post(pedido({ zona: 'santiago' })).motivo, 'zona');
  assert.equal(post(pedido({ bloque: 's9' })).motivo, 'horario');
  assert.equal(post(pedido({ carro: { cubo: -5 } })).motivo, 'vacio');
});

test('un feriado de semana sí se acepta', () => {
  const { post } = planilla();
  assert.equal(post(pedido({ fecha: nextWednesday() })).ok, true);
});

test('si pasa el tope se anota igual, con alerta', () => {
  const { post, sheets } = planilla([{ ID: 'A', Estado: 'confirmado', 'Fecha entrega': viernes, Cliente: 'Pedro', 'Bolsas cubo': 39 }]);
  const r = post(pedido({ carro: { cubo: 2 } }));
  assert.equal(r.sobreTope, true);
  assert.match(sheets.Pedidos.rows[2][C.Notas], /PASA EL TOPE/);
});

test('los textos no se pueden convertir en fórmulas', () => {
  const { post, sheets } = planilla();
  post(pedido({ cliente: '=IMPORTXML("x")', direccion: '+56 lalala' }));
  assert.equal(sheets.Pedidos.rows[1][C.Cliente], "'=IMPORTXML(\"x\")");
  assert.equal(sheets.Pedidos.rows[1][C['Dirección']], "'+56 lalala");
});

test('el campo trampa de robots no anota nada', () => {
  const { post, sheets } = planilla();
  assert.equal(post(pedido({ sitio_web: 'spam' })).ok, true);
  assert.equal(sheets.Pedidos.rows[1][C.ID], '');
});

test('freno contra muchos pedidos seguidos', () => {
  const { post } = planilla();
  for (let i = 0; i < 30; i++) post(pedido({ id: 'TC-0000-' + String(i).padStart(4, 'A') }));
  assert.equal(post(pedido({ id: 'TC-0000-ZZZZ' })).motivo, 'muchos');
});
