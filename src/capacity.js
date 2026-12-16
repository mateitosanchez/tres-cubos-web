// Tope diario de producción: cuánto hielo queda para un día y si un pedido cabe.
import { PRODUCTS, PACKS, CAPACITY } from './config.js';

const EPS = 1e-9;

/** Bolsas de cubo y de Roca de un carrito, contando las que vienen en los packs. */
export function bagsOf(cart) {
  const { pack40 = 0, pack20 = 0, cubo = 0, roca = 0 } = cart;
  return {
    cubo: cubo + pack40 * PACKS.pack40.cubo + pack20 * PACKS.pack20.cubo,
    roca: roca + pack40 * PACKS.pack40.roca + pack20 * PACKS.pack20.roca,
  };
}

/** Bolsas que todavía se pueden prometer ese día. */
export function roomOn(dayId, ocupado = {}) {
  const used = ocupado[dayId] || { cuboKg: 0, rocaKg: 0 };
  const cubo = Math.max(0, Math.floor((CAPACITY.cuboKg - used.cuboKg + EPS) / PRODUCTS.cubo.kg));
  const roca = Math.max(0, Math.floor((CAPACITY.rocaKg - used.rocaKg + EPS) / PRODUCTS.roca.kg));
  return { cubo, roca, full: cubo === 0 && roca === 0 };
}

/** ¿Cabe el carrito ese día? */
export function fitsOn(cart, dayId, ocupado = {}) {
  const need = bagsOf(cart);
  const room = roomOn(dayId, ocupado);
  return { ok: need.cubo <= room.cubo && need.roca <= room.roca, need, room };
}

/** "8 bolsas de cubo y 2 Roca" · "ninguna bolsa de cubo y 3 Roca" */
export function roomText(room) {
  const cubo = room.cubo === 0 ? 'ninguna bolsa de cubo' : room.cubo + (room.cubo === 1 ? ' bolsa' : ' bolsas') + ' de cubo';
  const roca = room.roca === 0 ? 'ninguna Roca' : room.roca + ' Roca';
  return cubo + ' y ' + roca;
}
