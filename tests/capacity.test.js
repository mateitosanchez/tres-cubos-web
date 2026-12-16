import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bagsOf, roomOn, fitsOn, roomText } from '../src/capacity.js';

test('bolsas de un carrito, contando los packs', () => {
  assert.deepEqual(bagsOf({ pack40: 1, pack20: 1, cubo: 2, roca: 1 }), { cubo: 22, roca: 6 });
});
test('día sin pedidos: 40 bolsas de cubo y 13 Roca', () => {
  assert.deepEqual(roomOn('2026-12-18', {}), { cubo: 40, roca: 13, full: false });
});
test('día con 64 kg de cubo y 7,5 kg de Roca', () => {
  const ocupado = { '2026-12-18': { cuboKg: 64, rocaKg: 7.5 } };
  assert.deepEqual(roomOn('2026-12-18', ocupado), { cubo: 8, roca: 8, full: false });
});
test('día lleno', () => {
  const ocupado = { '2026-12-19': { cuboKg: 80, rocaKg: 19 } };
  assert.equal(roomOn('2026-12-19', ocupado).full, true);
});
test('un pedido que cabe justo y otro que no', () => {
  const ocupado = { '2026-12-18': { cuboKg: 56, rocaKg: 15 } }; // quedan 12 cubo y 3 Roca
  assert.equal(fitsOn({ pack40: 1, pack20: 0, cubo: 0, roca: 0 }, '2026-12-18', ocupado).ok, true);
  const no = fitsOn({ pack40: 1, pack20: 0, cubo: 1, roca: 0 }, '2026-12-18', ocupado);
  assert.equal(no.ok, false);
  assert.equal(roomText(no.room), '12 bolsas de cubo y 3 Roca');
});
test('texto cuando no queda de un tipo', () => {
  assert.equal(roomText({ cubo: 0, roca: 1 }), 'ninguna bolsa de cubo y 1 Roca');
  assert.equal(roomText({ cubo: 1, roca: 0 }), '1 bolsa de cubo y ninguna Roca');
});
