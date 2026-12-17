import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmt, fmtKg, price, lines, deliveryText, emptyCart, kgOf, zoneRule } from '../src/pricing.js';

const cart = (o) => ({ ...emptyCart(), ...o });

test('formatos chilenos', () => {
  assert.equal(fmt(31890), '$31.890');
  assert.equal(fmt(0), '$0');
  assert.equal(fmtKg(30.5), '30,5');
  assert.equal(fmtKg(30), '30');
});
test('pack 40 + 1 cubo en Valle Grande', () => {
  assert.deepEqual(price(cart({ pack40: 1, cubo: 1 }), 'vg'),
    { goods: 30100, delivery: 0, total: 30100, bags: 16, kg: 32, kind: 'incluido', missing: 0 });
});
test('bolsas de 1 y 2 kg de cada hielo', () => {
  const p = price(cart({ cubo: 1, cubo1: 1, roca: 1, roca1: 1 }), 'vg');
  assert.equal(p.goods, 3100 + 1550 + 3800 + 1900);
  assert.equal(p.kg, 6);
  assert.equal(p.bags, 4);
  assert.deepEqual(kgOf(cart({ pack20: 1, cubo1: 3, roca1: 2 })), { cubo: 19, roca: 4 });
});
test('pack 20 fuera de Valle Grande suma 1.500', () => {
  const p = price(cart({ pack20: 1 }), 'colina');
  assert.equal(p.total, 17700); assert.equal(p.kind, 'pack20');
  assert.equal(price(cart({ pack20: 1 }), 'vg').kind, 'incluido');
});
test('despacho gratis por kilos: 10 kg en Valle Grande y 16 kg fuera', () => {
  const p = price(cart({ cubo: 3 }), 'lampa');
  assert.equal(p.delivery, 3000); assert.equal(p.kind, 'cobrado'); assert.equal(p.missing, 10);
  assert.equal(price(cart({ cubo: 4 }), 'vg').delivery, 2500);
  assert.equal(price(cart({ cubo: 5 }), 'vg').kind, 'gratis');
  assert.equal(price(cart({ roca: 8 }), 'chicureo').kind, 'gratis');
  // Cinco bolsas de 1 kg no alcanzan: son 5 kg.
  const chicas = price(cart({ cubo1: 5 }), 'vg');
  assert.equal(chicas.kind, 'cobrado'); assert.equal(chicas.missing, 5);
  assert.equal(price(cart({ cubo: 4, cubo1: 2 }), 'vg').kind, 'gratis');
  assert.equal(price(cart({ cubo: 7, roca1: 1 }), 'colina').kind, 'cobrado');
  assert.equal(price(cart({ cubo: 7, roca: 1 }), 'colina').kind, 'gratis');
  assert.equal(zoneRule('vg'), 'Gratis desde 10 kg');
  assert.equal(zoneRule('lampa'), 'Gratis desde 16 kg');
});
test('carrito vacío', () => {
  const p = price(emptyCart(), 'vg');
  assert.equal(p.kind, 'none'); assert.equal(p.total, 0); assert.equal(deliveryText(p), '—');
});
test('líneas y texto de despacho', () => {
  assert.deepEqual(lines(cart({ pack40: 1, cubo: 1, roca1: 2 })), [
    { title: '1 × Pack 40 personas', detail: '12 Rotación 2 kg + 3 Premium 2 kg', priceText: '$27.000' },
    { title: '1 × Defor ICE Rotación', detail: 'Bolsa 2 kg, cubo 2,5 cm', priceText: '$3.100' },
    { title: '2 × Defor ICE Premium', detail: 'Bolsa 1 kg, cubo 3 cm', priceText: '$3.800' },
  ]);
  assert.equal(deliveryText(price(cart({ cubo: 5 }), 'vg')), 'Gratis');
  assert.equal(deliveryText(price(cart({ cubo: 1 }), 'vg')), '$2.500');
});
