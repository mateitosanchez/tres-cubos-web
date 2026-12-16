import { PRODUCTS, PACKS, DELIVERY } from './config.js';

/** Orden en que aparecen las cosas en el pedido y en el mensaje. */
export const ITEMS = ['pack40', 'pack20', 'cubo', 'cubo1', 'roca', 'roca1'];
/** Bolsas sueltas. */
export const BAGS = ['cubo', 'cubo1', 'roca', 'roca1'];

/** $31.890 */
export function fmt(n) {
  return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 30,5 · 30 */
export function fmtKg(k) {
  return String(Math.round(k * 10) / 10).replace('.', ',');
}

export function emptyCart() {
  return { pack40: 0, pack20: 0, cubo: 0, cubo1: 0, roca: 0, roca1: 0 };
}

/** Kilos de cubo y de Roca de un carrito, contando los que vienen en los packs. */
export function kgOf(cart) {
  const out = { cubo: 0, roca: 0 };
  for (const id of BAGS) out[PRODUCTS[id].type] += (cart[id] || 0) * PRODUCTS[id].kg;
  for (const id of ['pack40', 'pack20']) {
    const n = cart[id] || 0;
    out.cubo += n * PACKS[id].cubo * PRODUCTS.cubo.kg;
    out.roca += n * PACKS[id].roca * PRODUCTS.roca.kg;
  }
  return out;
}

/** Precio, bolsas, kilos y despacho de un carrito para una comuna. */
export function price(cart, zoneId) {
  const c = { ...emptyCart(), ...cart };
  let goods = c.pack40 * PACKS.pack40.price + c.pack20 * PACKS.pack20.price;
  let bags = c.pack40 * (PACKS.pack40.cubo + PACKS.pack40.roca) + c.pack20 * (PACKS.pack20.cubo + PACKS.pack20.roca);
  for (const id of BAGS) {
    goods += c[id] * PRODUCTS[id].price;
    bags += c[id];
  }
  const k = kgOf(c);
  const kg = k.cubo + k.roca;
  const area = zoneId === 'vg' ? 'vg' : 'other';

  let delivery = 0;
  let kind = 'gratis';
  let missing = 0; // kilos que faltan para el despacho gratis
  if (bags === 0) {
    kind = 'none';
  } else if (c.pack40 > 0) {
    kind = 'incluido';
  } else if (c.pack20 > 0) {
    if (area === 'vg') kind = 'incluido';
    else { delivery = DELIVERY.pack20Fee; kind = 'pack20'; }
  } else if (kg < DELIVERY.freeMinKg[area] - 1e-9) {
    delivery = DELIVERY.fee[area];
    kind = 'cobrado';
    missing = Math.round((DELIVERY.freeMinKg[area] - kg) * 10) / 10;
  }
  return { goods, delivery, total: goods + delivery, bags, kg, kind, missing };
}

/** Líneas del pedido para mostrar y para el mensaje. */
export function lines(cart) {
  const catalog = { ...PACKS, ...PRODUCTS };
  return ITEMS.filter((id) => cart[id] > 0).map((id) => ({
    title: cart[id] + ' × ' + catalog[id].title,
    detail: catalog[id].detail,
    priceText: fmt(cart[id] * catalog[id].price),
  }));
}

export function deliveryText(p) {
  if (p.kind === 'none') return '—';
  if (p.kind === 'incluido') return 'Incluido';
  if (p.kind === 'gratis') return 'Gratis';
  return fmt(p.delivery);
}

/** "Gratis desde 10 kg" para una comuna. */
export function zoneRule(zoneId) {
  return 'Gratis desde ' + fmtKg(DELIVERY.freeMinKg[zoneId === 'vg' ? 'vg' : 'other']) + ' kg';
}
