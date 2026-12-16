import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upcomingDays } from '../src/dates.js';

const at = (y, m, d, h = 9, mi = 0) => new Date(y, m - 1, d, h, mi);

test('martes 15 dic: vie, sáb, dom y Navidad', () => {
  const d = upcomingDays(at(2026, 12, 15, 10));
  assert.deepEqual(d.map((x) => x.id), ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-25']);
  assert.deepEqual(d.map((x) => x.tag), ['Dic', 'Dic', 'Dic', 'Feriado']);
  assert.deepEqual(d.map((x) => x.dow), ['Vie', 'Sáb', 'Dom', 'Vie']);
  assert.equal(d[0].num, '18');
  assert.equal(d[0].full, 'Viernes 18 de diciembre');
  assert.equal(d[3].full, 'Viernes 25 de diciembre (Navidad)');
  assert.deepEqual(d[0].slotIds, ['s1', 's2', 's3']);
});
test('sábado 11:30: hoy todavía, con los bloques que no han empezado', () => {
  const d = upcomingDays(at(2026, 12, 19, 11, 30));
  assert.equal(d[0].id, '2026-12-19'); assert.deepEqual(d[0].slotIds, ['s2', 's3']);
});
test('sábado 12:00: para hoy ya no se puede pedir', () => {
  const d = upcomingDays(at(2026, 12, 19, 12, 0));
  assert.deepEqual(d.map((x) => x.id), ['2026-12-20', '2026-12-25', '2026-12-26', '2026-12-27']);
});
test('sábado 15:30: hoy no aparece', () => {
  assert.equal(upcomingDays(at(2026, 12, 19, 15, 30))[0].id, '2026-12-20');
});
test('a la hora exacta de inicio el bloque ya no se ofrece', () => {
  assert.deepEqual(upcomingDays(at(2026, 12, 19, 11, 0))[0].slotIds, ['s2', 's3']);
});
test('cambio de año', () => {
  const d = upcomingDays(at(2026, 12, 30));
  assert.deepEqual(d.map((x) => x.id), ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-08']);
  assert.equal(d[0].full, 'Viernes 1 de enero (Año Nuevo)'); assert.equal(d[1].tag, 'Ene');
});
test('feriado en día de semana', () => {
  assert.equal(upcomingDays(at(2027, 12, 6))[0].id, '2027-12-08');
});
