// Tope diario de producción: cuánto hielo queda para un día y si un pedido cabe.
// Se cuenta en kilos, porque cada hielo viene en bolsas de 1 y 2 kg.
import { PRODUCTS, CAPACITY } from './config.js';
import { kgOf, fmtKg } from './pricing.js';

const EPS = 1e-9;

/** Bolsa más chica que se vende de un hielo (para saber si un día quedó lleno). */
function smallest(type) {
  const kgs = Object.values(PRODUCTS).filter((p) => p.type === type && p.on).map((p) => p.kg);
  return kgs.length ? Math.min(...kgs) : Infinity;
}

/** Kilos que todavía se pueden prometer ese día. */
export function roomOn(dayId, ocupado = {}) {
  const used = ocupado[dayId] || { cuboKg: 0, rocaKg: 0 };
  const cubo = Math.max(0, CAPACITY.cuboKg - used.cuboKg);
  const roca = Math.max(0, CAPACITY.rocaKg - used.rocaKg);
  const full = cubo + EPS < smallest('cubo') && roca + EPS < smallest('roca');
  return { cubo, roca, full };
}

/** ¿Cabe el carrito ese día? */
export function fitsOn(cart, dayId, ocupado = {}) {
  const need = kgOf(cart);
  const room = roomOn(dayId, ocupado);
  return { ok: need.cubo <= room.cubo + EPS && need.roca <= room.roca + EPS, need, room };
}

/** "8 kg de Rotación y 2 kg de Premium" · "nada de Rotación y 3 kg de Premium" */
export function roomText(room) {
  const part = (kg, name) => (kg + EPS < 1 ? 'nada de ' + name : fmtKg(Math.floor(kg + EPS)) + ' kg de ' + name);
  return part(room.cubo, 'Rotación') + ' y ' + part(room.roca, 'Premium');
}
