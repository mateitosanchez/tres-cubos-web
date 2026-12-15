import { PRODUCTS, PACKS, DELIVERY } from './config.js';

const ITEMS = ['pack40', 'pack20', 'cubo', 'roca'];

/** $31.890 */
export function fmt(n) {
  return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 30,5 · 30 */
export function fmtKg(k) {
  return String(Math.round(k * 10) / 10).replace('.', ',');
}

export function emptyCart() {
  return { pack40: 0, pack20: 0, cubo: 0, roca: 0 };
}

/** Precio, bolsas, kilos y despacho de un carrito para una comuna. */
export function price(cart, zoneId) {
  const { pack40, pack20, cubo, roca } = cart;
  const goods = pack40 * PACKS.pack40.price + pack20 * PACKS.pack20.price
    + cubo * PRODUCTS.cubo.price + roca * PRODUCTS.roca.price;
  const cuboBags = pack40 * PACKS.pack40.cubo + pack20 * PACKS.pack20.cubo + cubo;
  const rocaBags = pack40 * PACKS.pack40.roca + pack20 * PACKS.pack20.roca + roca;
  const bags = cuboBags + rocaBags;
  const kg = cuboBags * PRODUCTS.cubo.kg + rocaBags * PRODUCTS.roca.kg;
  const area = zoneId === 'vg' ? 'vg' : 'other';

  let delivery = 0;
  let kind = 'gratis';
  let missing = 0;
  if (bags === 0) {
    kind = 'none';
  } else if (pack40 > 0) {
    kind = 'incluido';
  } else if (pack20 > 0) {
    if (area === 'vg') kind = 'incluido';
    else { delivery = DELIVERY.pack20Fee; kind = 'pack20'; }
  } else if (bags < DELIVERY.freeMin[area]) {
    delivery = DELIVERY.fee[area];
    kind = 'cobrado';
    missing = DELIVERY.freeMin[area] - bags;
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
