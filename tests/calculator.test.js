import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend } from '../src/calculator.js';

test('asado de 40 personas, día normal, Valle Grande', () => {
  const r = recommend(40, 'normal', 'vg');
  assert.equal(r.target, 30); assert.equal(r.roca, 3); assert.equal(r.cubo, 13);
  assert.deepEqual(r.cart, { pack40: 1, pack20: 0, cubo: 1, roca: 0 });
  assert.equal(r.p.total, 31890); assert.equal(r.savings, 2950);
});
test('calor sube los kilos', () => { assert.equal(recommend(40, 'calor', 'vg').target, 40); });
test('invitados fuera de rango se acotan', () => {
  for (const [input, g] of [['', 1], [0, 1], [-5, 1], ['abc', 1], [9999, 300], ['12', 12]]) {
    const r = recommend(input, 'normal', 'vg');
    assert.equal(r.g, g); assert.ok(Number.isFinite(r.p.total));
  }
});
test('4 personas no recomienda packs', () => {
  const r = recommend(4, 'normal', 'vg');
  assert.equal(r.cart.pack40 + r.cart.pack20, 0);
});
test('kilos de las bolsas y rango salen de la configuración', () => {
  const r = recommend(40, 'normal', 'vg');
  assert.equal(r.bagsKg, 30.5);
  assert.equal(r.rangeMin, 20);
  assert.equal(r.rangeMax, 40);
});
