import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend, cuboFor } from '../src/calculator.js';

test('asado de 40 personas, día normal, Valle Grande: bolsas sueltas (packs apagados)', () => {
  const r = recommend(40, 'normal', 'vg');
  assert.equal(r.target, 30); assert.equal(r.roca, 3); assert.equal(r.cubo, 12); assert.equal(r.cubo1, 0);
  assert.deepEqual(r.cart, { pack40: 0, pack20: 0, cubo: 12, cubo1: 0, roca: 3, roca1: 0 });
  assert.equal(r.p.total, 12 * 3100 + 3 * 3800); assert.equal(r.savings, 0);
});
test('calor sube los kilos', () => { assert.equal(recommend(40, 'calor', 'vg').target, 40); });
test('invitados fuera de rango se acotan', () => {
  for (const [input, g] of [['', 1], [0, 1], [-5, 1], ['abc', 1], [9999, 300], ['12', 12]]) {
    const r = recommend(input, 'normal', 'vg');
    assert.equal(r.g, g); assert.ok(Number.isFinite(r.p.total));
  }
});
test('4 personas: sin packs, completa con una bolsa de 1 kg', () => {
  const r = recommend(4, 'normal', 'vg'); // 3 kg
  assert.equal(r.cart.pack40 + r.cart.pack20, 0);
  assert.equal(r.cart.cubo, 1); assert.equal(r.cart.cubo1, 1);
});
test('la bolsa de 1 kg se usa solo si sale más barato', () => {
  assert.deepEqual(cuboFor(5), { cubo: 2, cubo1: 1 }); // $7.750 en vez de $9.300
  assert.deepEqual(cuboFor(5.25), { cubo: 3, cubo1: 0 }); // 2 de 1 kg saldría más caro
  assert.deepEqual(cuboFor(6), { cubo: 3, cubo1: 0 });
  assert.deepEqual(cuboFor(0), { cubo: 0, cubo1: 0 });
});
test('kilos de las bolsas y rango salen de la configuración', () => {
  const r = recommend(40, 'normal', 'vg');
  assert.equal(r.bagsKg, 30);
  assert.equal(r.rangeMin, 20);
  assert.equal(r.rangeMax, 40);
});

test('evento grande: pasa lo que hacemos en un día', async () => {
  const { overCapacity } = await import('../src/calculator.js');
  assert.equal(overCapacity(recommend(40, 'normal', 'vg').cart), false);
  assert.equal(overCapacity(recommend(130, 'normal', 'vg').cart), false); // 97,5 kg: 79,5 cubo + 18 Roca
  assert.equal(overCapacity(recommend(200, 'normal', 'vg').cart), true); // 150 kg
  assert.equal(overCapacity({ pack40: 0, pack20: 0, cubo: 0, cubo1: 0, roca: 11, roca1: 0 }), true); // 22 kg de Roca
});
