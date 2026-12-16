import { RATES, PACKS, PRODUCTS, PEOPLE_PER_ROCA, CAPACITY } from './config.js';
import { price, emptyCart, kgOf } from './pricing.js';

export const MIN_GUESTS = 1;
export const MAX_GUESTS = 300;
const EPS = 1e-9;

/** Invitados como entero entre 1 y 300 (vacío o texto cuenta como 1). */
export function clampGuests(guests) {
  const n = Math.round(Number(guests) || 0);
  return Math.max(MIN_GUESTS, Math.min(MAX_GUESTS, n));
}

/**
 * Bolsas de cubo para juntar `kg` kilos, lo más barato posible: bolsas de 2 kg y, si sobra
 * un poco, una de 1 kg en vez de otra de 2 kg (si sale más barato).
 */
export function cuboFor(kg) {
  const big = PRODUCTS.cubo; const small = PRODUCTS.cubo1;
  if (kg <= EPS) return { cubo: 0, cubo1: 0 };
  const allBig = { cubo: Math.ceil(kg / big.kg - EPS), cubo1: 0 };
  if (!small.on) return allBig;
  const n = Math.floor(kg / big.kg + EPS);
  const rest = kg - n * big.kg;
  const mixed = { cubo: n, cubo1: Math.ceil(rest / small.kg - EPS) };
  const cost = (o) => o.cubo * big.price + o.cubo1 * small.price;
  if (rest <= EPS || cost(allBig) <= cost(mixed)) return allBig;
  return mixed;
}

/**
 * Cuánto hielo necesita un evento y la combinación más barata de packs y bolsas.
 * Roca: 1 bolsa grande cada PEOPLE_PER_ROCA personas. El resto, en cubo.
 * Prueba 0–3 Pack 40 y 0–6 Pack 20 completando con bolsas sueltas.
 */
export function recommend(guests, rateId, zoneId) {
  const g = clampGuests(guests);
  const rate = RATES.find((r) => r.id === rateId) || RATES[1];
  const target = g * rate.kgPerPerson;
  const roca = Math.round(g / PEOPLE_PER_ROCA);
  const cuboKg = Math.max(0, target - roca * PRODUCTS.roca.kg);
  const loose = { ...emptyCart(), roca, ...cuboFor(cuboKg) };

  let best = null;
  for (let a = 0; a <= PACKS.pack40.max; a++) {
    for (let b = 0; b <= PACKS.pack20.max; b++) {
      const packCuboKg = (PACKS.pack40.cubo * a + PACKS.pack20.cubo * b) * PRODUCTS.cubo.kg;
      const cart = {
        ...emptyCart(),
        pack40: a,
        pack20: b,
        ...cuboFor(cuboKg - packCuboKg),
        roca: Math.max(0, roca - PACKS.pack40.roca * a - PACKS.pack20.roca * b),
      };
      const p = price(cart, zoneId);
      if (!best || p.total < best.p.total || (p.total === best.p.total && p.bags < best.p.bags)) {
        best = { cart, p };
      }
    }
  }
  const lp = price(loose, zoneId);
  const perPerson = RATES.map((r) => r.kgPerPerson);
  return {
    g, target, loose, cubo: loose.cubo, cubo1: loose.cubo1, roca,
    cart: best.cart, p: best.p, savings: lp.total - best.p.total,
    bagsKg: lp.kg,
    rangeMin: g * Math.min(...perPerson),
    rangeMax: g * Math.max(...perPerson),
  };
}

/**
 * ¿El pedido pasa lo que hacemos en un día (tope de cubo o de Roca)?
 * Entonces la calculadora no lo cotiza: invita a conversar por WhatsApp.
 */
export function overCapacity(cart) {
  const k = kgOf(cart);
  return k.cubo > CAPACITY.cuboKg + EPS || k.roca > CAPACITY.rocaKg + EPS;
}
