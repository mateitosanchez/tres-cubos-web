import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roomOn, fitsOn, roomText } from '../src/capacity.js';

test('día sin pedidos: 80 kg de cubo y 20 kg de Roca', () => {
  assert.deepEqual(roomOn('2026-12-18', {}), { cubo: 80, roca: 20, full: false });
});
test('día con 64 kg de cubo y 7,5 kg de Roca', () => {
  const ocupado = { '2026-12-18': { cuboKg: 64, rocaKg: 7.5 } };
  assert.deepEqual(roomOn('2026-12-18', ocupado), { cubo: 16, roca: 12.5, full: false });
});
test('día lleno: no cabe ni una bolsa de 1 kg', () => {
  assert.equal(roomOn('2026-12-19', { '2026-12-19': { cuboKg: 80, rocaKg: 19.5 } }).full, true);
  // Queda 1 kg de Roca: cabe una bolsa Roca de 1 kg.
  assert.equal(roomOn('2026-12-19', { '2026-12-19': { cuboKg: 80, rocaKg: 19 } }).full, false);
});
test('un pedido que cabe justo y otro que no', () => {
  const ocupado = { '2026-12-18': { cuboKg: 56, rocaKg: 14 } }; // quedan 24 kg de cubo y 6 de Roca
  assert.equal(fitsOn({ pack40: 1 }, '2026-12-18', ocupado).ok, true);
  const no = fitsOn({ pack40: 1, cubo1: 1 }, '2026-12-18', ocupado);
  assert.equal(no.ok, false);
  assert.equal(roomText(no.room), '24 kg de Rotación y 6 kg de Premium');
  assert.equal(fitsOn({ cubo: 11, cubo1: 2, roca1: 6 }, '2026-12-18', ocupado).ok, true);
});
test('texto cuando no queda de un tipo', () => {
  assert.equal(roomText({ cubo: 0, roca: 1 }), 'nada de Rotación y 1 kg de Premium');
  assert.equal(roomText({ cubo: 3.5, roca: 0.5 }), '3 kg de Rotación y nada de Premium');
});
