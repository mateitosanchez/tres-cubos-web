import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, PACKS, DELIVERY, RATES, HOLIDAYS, CAPACITY } from '../src/config.js';
import * as config from '../src/config.js';
import { applyRemote, loadRemote, live, newOrderId, sendOrder } from '../src/remote.js';
import { price } from '../src/pricing.js';

const respuesta = {
  ok: true,
  precios: {
    precio_cubo: 2190, kg_cubo: 2, precio_roca: 3190, kg_roca: 1.5, max_cubo_pedido: 50, max_roca_pedido: 20,
    pack20_cubo: 8, pack20_roca: 2, pack20_precio: 21500, pack20_max: 6, pack20_despacho_fuera: 1500,
    pack40_cubo: 12, pack40_roca: 3, pack40_precio: 31900, pack40_max: 3,
    despacho_vg: 2500, despacho_otras: 3500, gratis_desde_vg: 5, gratis_desde_otras: 8,
    cap_cubo_kg: 80, cap_roca_kg: 20, personas_por_roca: 13, kg_fresco: 0.5, kg_normal: 0.75, kg_calor: 1,
  },
  feriados: [{ date: '2027-01-01', name: 'Año Nuevo' }],
  ocupado: { '2026-12-18': { cubo_kg: 64, roca_kg: 7.5 } },
};

test('una respuesta mala no cambia nada', () => {
  assert.equal(applyRemote({ ok: true, precios: { precio_cubo: 'mil' } }), false);
  assert.equal(PRODUCTS.cubo.price, 3100);
  assert.equal(live.connected, false);
});

test('los precios de la planilla reemplazan a los del archivo', () => {
  assert.equal(applyRemote(respuesta, { now: 123 }), true);
  assert.equal(PRODUCTS.cubo.price, 2190);
  assert.equal(PRODUCTS.cubo.max, 50);
  // Packs apagados (PACKS_ON = false): la planilla no los cambia.
  assert.equal(PACKS.pack40.price, 27000);
  assert.equal(PACKS.pack40.max, 0);
  assert.equal(DELIVERY.fee.other, 3500);
  assert.equal(config.PEOPLE_PER_ROCA, 13);
  assert.deepEqual(HOLIDAYS, [{ date: '2027-01-01', name: 'Año Nuevo' }]);
  assert.equal(CAPACITY.cuboKg, 80);
  assert.equal(RATES.find((r) => r.id === 'normal').label, '0,75 kg c/u');
  assert.deepEqual(live.ocupado, { '2026-12-18': { cuboKg: 64, rocaKg: 7.5 } });
  assert.equal(live.loadedAt, 123);
  // El cálculo del carrito usa los precios nuevos.
  assert.equal(price({ pack40: 0, pack20: 0, cubo: 2, roca: 0 }, 'lampa').total, 2 * 2190 + 3500);
});

test('si la planilla no responde, no se cae', async () => {
  const lento = () => Promise.reject(new Error('sin internet'));
  assert.equal(await loadRemote('https://x/exec', { fetchImpl: lento }), false);
  assert.equal(await loadRemote('', { fetchImpl: lento }), false);
  const malo = async () => ({ ok: false, json: async () => ({}) });
  assert.equal(await loadRemote('https://x/exec', { fetchImpl: malo }), false);
});

test('carga desde la planilla', async () => {
  const ok = async () => ({ ok: true, json: async () => ({ ...respuesta, ocupado: {} }) });
  assert.equal(await loadRemote('https://x/exec', { fetchImpl: ok }), true);
  assert.deepEqual(live.ocupado, {});
});

test('número de pedido', () => {
  assert.equal(newOrderId('2026-12-18', () => 0), 'TC-1218-AAAA');
  assert.match(newOrderId('2026-12-18'), /^TC-1218-[A-Z2-9]{4}$/);
});

test('anotar pedido manda texto plano con sendBeacon', () => {
  let sent = null;
  const nav = { sendBeacon: (url, body) => { sent = { url, body }; return true; } };
  assert.equal(sendOrder('https://x/exec', { id: 'TC-1' }, nav), true);
  assert.equal(sent.url, 'https://x/exec');
  assert.equal(sent.body.type, 'text/plain;charset=utf-8');
  assert.equal(sendOrder('', { id: 'TC-1' }, nav), false);
});

test('planilla antigua (sin bolsas de 1 kg): no se ofrecen y el despacho gratis pasa a kilos', () => {
  applyRemote(respuesta);
  assert.equal(PRODUCTS.cubo1.on, false);
  assert.equal(PRODUCTS.roca1.on, false);
  assert.equal(PRODUCTS.roca.kg, 1.5);
  assert.equal(PRODUCTS.roca.detail, 'Bolsa 1,5 kg, cubo 3 cm');
  assert.deepEqual(DELIVERY.freeMinKg, { vg: 10, other: 16 });
});

test('planilla nueva: bolsas de 1 y 2 kg y despacho gratis en kilos', () => {
  applyRemote({ ...respuesta, precios: { ...respuesta.precios,
    precio_cubo1: 1050, kg_cubo1: 1, max_cubo1_pedido: 40, precio_roca: 2050, kg_roca: 2,
    precio_roca1: 1200, kg_roca1: 1, max_roca1_pedido: 20, pack20_roca: 1,
    gratis_desde_vg_kg: 12, gratis_desde_otras_kg: 18 } });
  assert.deepEqual([PRODUCTS.cubo1.on, PRODUCTS.cubo1.price, PRODUCTS.cubo1.max], [true, 1050, 40]);
  assert.deepEqual([PRODUCTS.roca1.on, PRODUCTS.roca1.price, PRODUCTS.roca1.detail], [true, 1200, 'Bolsa 1 kg, cubo 3 cm']);
  assert.equal(PRODUCTS.roca.detail, 'Bolsa 2 kg, cubo 3 cm');
  assert.equal(PRODUCTS.cubo1.detail, 'Bolsa 1 kg, cubo 2,5 cm');
  assert.equal(PACKS.pack20.detail, '8 Rotación 2 kg + 1 Premium 2 kg');
  assert.deepEqual(DELIVERY.freeMinKg, { vg: 12, other: 18 });
  assert.equal(price({ cubo1: 3 }, 'vg').total, 3 * 1050 + 2500);
});
