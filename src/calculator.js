import { RATES, PACKS, PRODUCTS, PEOPLE_PER_ROCA } from './config.js';
import { price } from './pricing.js';

export const MIN_GUESTS = 1;
export const MAX_GUESTS = 300;

/** Invitados como entero entre 1 y 300 (vacío o texto cuenta como 1). */
export function clampGuests(guests) {
  const n = Math.round(Number(guests) || 0);
  return Math.max(MIN_GUESTS, Math.min(MAX_GUESTS, n));
}

/**
 * Cuánto hielo necesita un evento y la combinación más barata de packs y bolsas.
 * Prueba 0–3 Pack 40 y 0–6 Pack 20 completando con bolsas sueltas.
 */
export function recommend(guests, rateId, zoneId) {
  const g = clampGuests(guests);
  const rate = RATES.find((r) => r.id === rateId) || RATES[1];
  const target = g * rate.kgPerPerson;
  const roca = Math.round(g / PEOPLE_PER_ROCA);
  const cubo = Math.max(0, Math.ceil((target - roca * PRODUCTS.roca.kg) / PRODUCTS.cubo.kg));

  let best = null;
  for (let a = 0; a <= PACKS.pack40.max; a++) {
    for (let b = 0; b <= PACKS.pack20.max; b++) {
      const cart = {
        pack40: a,
        pack20: b,
        cubo: Math.max(0, cubo - PACKS.pack40.cubo * a - PACKS.pack20.cubo * b),
        roca: Math.max(0, roca - PACKS.pack40.roca * a - PACKS.pack20.roca * b),
      };
      const p = price(cart, zoneId);
      if (!best || p.total < best.p.total || (p.total === best.p.total && p.bags < best.p.bags)) {
        best = { cart, p };
      }
    }
  }
  const loose = price({ pack40: 0, pack20: 0, cubo, roca }, zoneId);
  const perPerson = RATES.map((r) => r.kgPerPerson);
  return {
    g, target, cubo, roca, cart: best.cart, p: best.p, savings: loose.total - best.p.total,
    bagsKg: cubo * PRODUCTS.cubo.kg + roca * PRODUCTS.roca.kg,
    rangeMin: g * Math.min(...perPerson),
    rangeMax: g * Math.max(...perPerson),
  };
}
