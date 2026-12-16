import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, waLink, missingFields } from '../src/message.js';

const day = { full: 'Sábado 19 de diciembre' };

test('mensaje igual al del prototipo', () => {
  const msg = buildMessage({ cart: { pack40: 1, pack20: 0, cubo: 1, roca: 0 }, zoneId: 'vg', day, slotId: 's1',
    address: 'Pasaje Los Quillayes 482', name: 'Carolina', eventGuests: 40 });
  assert.equal(msg, 'Hola Tres Cubos, quiero hacer este pedido:\n\n' +
    '• 1 × Pack 40 personas (12 cubo 2 kg + 3 Roca 2 kg): $27.000\n' +
    '• 1 × Hielo en cubo (Bolsa 2 kg): $1.990\n' +
    'Despacho: Incluido\nTotal: $28.990\n\n' +
    'Es para 40 personas (32 kg de hielo).\n' +
    'Entrega: sábado 19 de diciembre, entre 11:00 y 14:00\n' +
    'Comuna: Valle Grande\nDirección: Pasaje Los Quillayes 482\nNombre: Carolina\n\n' +
    '¿Me confirman, por favor?');
});
test('bolsas de 1 kg en el mensaje', () => {
  const msg = buildMessage({ cart: { cubo1: 2, roca1: 1 }, zoneId: 'vg', day, slotId: 's1', address: 'Calle 1' });
  assert.match(msg, /• 2 × Hielo en cubo \(Bolsa 1 kg\): \$2\.100\n• 1 × Tres Cubos Roca \(Bolsa 1 kg, para whisky\): \$1\.200\n/);
  assert.match(msg, /Despacho: \$2\.500\nTotal: \$5\.800/);
});
test('sin evento ni nombre, con faltantes en corchetes', () => {
  const msg = buildMessage({ cart: { pack40: 0, pack20: 0, cubo: 5, roca: 0 }, zoneId: 'lampa', day: null,
    slotId: '', address: '', name: '', eventGuests: 0 });
  assert.match(msg, /Entrega: \[día\], \[hora\]\n/);
  assert.match(msg, /Dirección: \[dirección\]\n/);
  assert.match(msg, /Comuna: Lampa\n/);
  assert.doesNotMatch(msg, /Es para|Nombre:/);
});
test('link de WhatsApp con caracteres especiales', () => {
  const url = waLink('Depto 4 & 5 #2\nÑuñoa');
  assert.ok(url.startsWith('https://wa.me/56998727343?text='));
  assert.equal(decodeURIComponent(url.split('?text=')[1]), 'Depto 4 & 5 #2\nÑuñoa');
});
test('campos faltantes', () => {
  assert.deepEqual(missingFields({ day: null, slotId: '', address: '   ' }), ['día', 'hora', 'dirección']);
  assert.deepEqual(missingFields({ day, slotId: 's2', address: 'Calle 1' }), []);
});

test('mensaje de evento grande lleva personas, kilos y espacios para fecha y comuna', async () => {
  const { bigEventMessage } = await import('../src/message.js');
  const m = bigEventMessage({ guests: 200, kg: 150, rateName: 'Normal' });
  assert.match(m, /evento para 200 personas \(día normal\)/);
  assert.match(m, /unos 150 kg de hielo/);
  assert.match(m, /Fecha: \[día\]/); assert.match(m, /Comuna: \[comuna\]/);
});
