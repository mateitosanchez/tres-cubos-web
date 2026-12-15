import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMessage, waLink, missingFields } from '../src/message.js';

const day = { full: 'Sábado 19 de diciembre' };

test('mensaje igual al del prototipo', () => {
  const msg = buildMessage({ cart: { pack40: 1, pack20: 0, cubo: 1, roca: 0 }, zoneId: 'vg', day, slotId: 's1',
    address: 'Pasaje Los Quillayes 482', name: 'Carolina', eventGuests: 40 });
  assert.equal(msg, 'Hola Tres Cubos, quiero hacer este pedido:\n\n' +
    '• 1 × Pack 40 personas (12 bolsas de cubo + 3 Roca): $29.900\n' +
    '• 1 × Hielo en cubo (Bolsa 2 kg): $1.990\n' +
    'Despacho: Incluido\nTotal: $31.890\n\n' +
    'Es para 40 personas (30,5 kg de hielo).\n' +
    'Entrega: sábado 19 de diciembre, entre 11:00 y 14:00\n' +
    'Comuna: Valle Grande\nDirección: Pasaje Los Quillayes 482\nNombre: Carolina\n\n' +
    '¿Me confirman, por favor?');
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
