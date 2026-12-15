import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmt, fmtKg, price, lines, deliveryText, emptyCart } from '../src/pricing.js';

const cart = (o) => ({ ...emptyCart(), ...o });

test('formatos chilenos', () => {
  assert.equal(fmt(31890), '$31.890');
  assert.equal(fmt(0), '$0');
  assert.equal(fmtKg(30.5), '30,5');
  assert.equal(fmtKg(30), '30');
});
test('pack 40 + 1 cubo en Valle Grande', () => {
  assert.deepEqual(price(cart({ pack40: 1, cubo: 1 }), 'vg'),
    { goods: 31890, delivery: 0, total: 31890, bags: 16, kg: 30.5, kind: 'incluido', missing: 0 });
});
test('pack 20 fuera de Valle Grande suma 1.500', () => {
  const p = price(cart({ pack20: 1 }), 'colina');
  assert.equal(p.total, 21200); assert.equal(p.kind, 'pack20');
  assert.equal(price(cart({ pack20: 1 }), 'vg').kind, 'incluido');
});
test('sueltas bajo el mínimo pagan despacho', () => {
  const p = price(cart({ cubo: 3 }), 'lampa');
  assert.equal(p.delivery, 3000); assert.equal(p.kind, 'cobrado'); assert.equal(p.missing, 5);
  assert.equal(price(cart({ cubo: 4 }), 'vg').delivery, 2500);
  assert.equal(price(cart({ cubo: 5 }), 'vg').kind, 'gratis');
  assert.equal(price(cart({ roca: 8 }), 'chicureo').kind, 'gratis');
});
test('carrito vacío', () => {
  const p = price(emptyCart(), 'vg');
  assert.equal(p.kind, 'none'); assert.equal(p.total, 0); assert.equal(deliveryText(p), '—');
});
test('líneas y texto de despacho', () => {
  assert.deepEqual(lines(cart({ pack40: 1, cubo: 1 })), [
    { title: '1 × Pack 40 personas', detail: '12 bolsas de cubo + 3 Roca', priceText: '$29.900' },
    { title: '1 × Hielo en cubo', detail: 'Bolsa 2 kg', priceText: '$1.990' },
  ]);
  assert.equal(deliveryText(price(cart({ cubo: 5 }), 'vg')), 'Gratis');
  assert.equal(deliveryText(price(cart({ cubo: 1 }), 'vg')), '$2.500');
});
