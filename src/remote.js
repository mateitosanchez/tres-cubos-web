// Conexión con la planilla de Google: precios, feriados y kilos ya pedidos por día,
// y anotar los pedidos. Si la planilla no responde, la web sigue con los datos de config.js.
import { PRODUCTS, PACKS, DELIVERY, RATES, HOLIDAYS, CAPACITY, setPeoplePerRoca } from './config.js';

const STORE_KEY = 'trescubos:planilla';
const TIMEOUT_MS = 6000;

/** Lo último que se supo de la planilla. `ocupado` solo vale si vino de la planilla recién. */
export const live = { connected: false, ocupado: {}, loadedAt: 0 };

const isNum = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const kgLabel = (k) => String(k).replace('.', ',') + ' kg c/u';

/**
 * Copia los precios de la planilla sobre los de config.js (solo los que vienen bien).
 * Devuelve true si traía precios válidos.
 */
export function applyPrices(precios) {
  if (!precios || !isNum(precios.precio_cubo) || !isNum(precios.precio_roca)) return false;
  const set = (obj, key, v, int = false) => {
    if (isNum(v)) obj[key] = int ? Math.round(v) : v;
  };
  set(PRODUCTS.cubo, 'price', precios.precio_cubo);
  set(PRODUCTS.cubo, 'kg', precios.kg_cubo);
  set(PRODUCTS.cubo, 'max', precios.max_cubo_pedido, true);
  set(PRODUCTS.roca, 'price', precios.precio_roca);
  set(PRODUCTS.roca, 'kg', precios.kg_roca);
  set(PRODUCTS.roca, 'max', precios.max_roca_pedido, true);
  PRODUCTS.cubo.detail = 'Bolsa ' + String(PRODUCTS.cubo.kg).replace('.', ',') + ' kg';
  PRODUCTS.roca.detail = 'Bolsa ' + String(PRODUCTS.roca.kg).replace('.', ',') + ' kg, para whisky';

  for (const id of ['pack20', 'pack40']) {
    const pack = PACKS[id];
    set(pack, 'price', precios[id + '_precio']);
    set(pack, 'cubo', precios[id + '_cubo'], true);
    set(pack, 'roca', precios[id + '_roca'], true);
    set(pack, 'max', precios[id + '_max'], true);
    pack.detail = pack.cubo + ' bolsas de cubo + ' + pack.roca + ' Roca';
  }

  set(DELIVERY.fee, 'vg', precios.despacho_vg);
  set(DELIVERY.fee, 'other', precios.despacho_otras);
  set(DELIVERY.freeMin, 'vg', precios.gratis_desde_vg, true);
  set(DELIVERY.freeMin, 'other', precios.gratis_desde_otras, true);
  set(DELIVERY, 'pack20Fee', precios.pack20_despacho_fuera);

  const rates = { fresco: precios.kg_fresco, normal: precios.kg_normal, calor: precios.kg_calor };
  for (const r of RATES) {
    if (isNum(rates[r.id]) && rates[r.id] > 0) {
      r.kgPerPerson = rates[r.id];
      r.label = kgLabel(rates[r.id]);
    }
  }
  if (isNum(precios.personas_por_roca) && precios.personas_por_roca >= 1) {
    setPeoplePerRoca(Math.round(precios.personas_por_roca));
  }
  set(CAPACITY, 'cuboKg', precios.cap_cubo_kg);
  set(CAPACITY, 'rocaKg', precios.cap_roca_kg);
  return true;
}

export function applyHolidays(feriados) {
  if (!Array.isArray(feriados)) return;
  const ok = feriados.filter((h) => h && /^\d{4}-\d{2}-\d{2}$/.test(h.date))
    .map((h) => ({ date: h.date, name: String(h.name || 'Feriado').slice(0, 40) }));
  if (ok.length === 0) return;
  HOLIDAYS.splice(0, HOLIDAYS.length, ...ok);
}

/** Aplica la respuesta de la planilla. `fresh` = recién llegada (no de la memoria del navegador). */
export function applyRemote(data, { fresh = true, now = Date.now() } = {}) {
  if (!data || data.ok !== true) return false;
  if (!applyPrices(data.precios)) return false;
  applyHolidays(data.feriados);
  if (fresh) {
    live.connected = true;
    live.loadedAt = now;
    live.ocupado = {};
    for (const [day, o] of Object.entries(data.ocupado || {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && o) {
        live.ocupado[day] = { cuboKg: isNum(o.cubo_kg) ? o.cubo_kg : 0, rocaKg: isNum(o.roca_kg) ? o.roca_kg : 0 };
      }
    }
  }
  return true;
}

function storage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** Al abrir: usa los últimos precios guardados en el navegador mientras llega lo nuevo. */
export function applyStored() {
  const s = storage();
  if (!s) return false;
  try {
    return applyRemote(JSON.parse(s.getItem(STORE_KEY) || 'null'), { fresh: false });
  } catch {
    return false;
  }
}

/** Trae precios y kilos ocupados. Devuelve true si llegaron. Nunca lanza error. */
export async function loadRemote(url, { fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  if (!url || !fetchImpl) return false;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, { signal: ctrl?.signal, cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    if (!applyRemote(data)) return false;
    try { storage()?.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* sin espacio: da igual */ }
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Número de pedido corto, el mismo en la planilla y en el mensaje de WhatsApp: TC-1218-K7QX. */
export function newOrderId(dayId, rand = Math.random) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 4; i++) tail += abc[Math.floor(rand() * abc.length)];
  const mmdd = (dayId || '').slice(5).replace('-', '') || '0000';
  return 'TC-' + mmdd + '-' + tail;
}

/**
 * Anota el pedido en la planilla sin esperar respuesta, para que WhatsApp se abra al tiro.
 * Va como texto plano para que el navegador no tenga que pedir permiso extra al otro sitio.
 */
export function sendOrder(url, order, nav = globalThis.navigator, fetchImpl = globalThis.fetch) {
  if (!url) return false;
  const body = JSON.stringify(order);
  try {
    if (nav && typeof nav.sendBeacon === 'function') {
      const blob = typeof Blob === 'function' ? new Blob([body], { type: 'text/plain;charset=utf-8' }) : body;
      if (nav.sendBeacon(url, blob)) return true;
    }
    if (fetchImpl) {
      fetchImpl(url, { method: 'POST', mode: 'no-cors', keepalive: true, body,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).catch(() => {});
      return true;
    }
  } catch { /* si falla, el pedido igual llega por WhatsApp */ }
  return false;
}
