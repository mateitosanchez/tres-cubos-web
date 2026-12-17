import { ZONES, SLOTS, WHATSAPP } from './config.js';
// BRAND y PACKS_ON se leen así para que una copia vieja de config.js en caché no rompa la página.
import * as CFG from './config.js';
const BRAND = CFG.BRAND || 'Defor ICE';
import { price, lines, deliveryText, fmt, fmtKg } from './pricing.js';

/** Texto del pedido que se envía por WhatsApp. */
export function buildMessage({ cart, zoneId, day, slotId, address, name, eventGuests, orderId }) {
  const p = price(cart, zoneId);
  const zone = ZONES.find((z) => z.id === zoneId) || ZONES[0];
  const slot = SLOTS.find((s) => s.id === slotId);
  const addr = (address || '').trim();
  const who = (name || '').trim();

  let msg = 'Hola ' + BRAND + ', quiero hacer este pedido' + (orderId ? ' (N° ' + orderId + ')' : '') + ':\n\n';
  msg += lines(cart).map((l) => '• ' + l.title + ' (' + l.detail + '): ' + l.priceText).join('\n');
  msg += '\nDespacho: ' + deliveryText(p) + '\nTotal: ' + fmt(p.total) + '\n\n';
  if (eventGuests) msg += 'Es para ' + eventGuests + ' personas (' + fmtKg(p.kg) + ' kg de hielo).\n';
  msg += 'Entrega: ' + (day ? day.full.toLowerCase() : '[día]') + ', ' + (slot ? slot.full : '[hora]') + '\n';
  msg += 'Comuna: ' + zone.name + '\n';
  msg += 'Dirección: ' + (addr || '[dirección]') + '\n';
  if (who) msg += 'Nombre: ' + who + '\n';
  msg += '\n¿Me confirman, por favor?';
  return msg;
}

export function waLink(text) {
  return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text);
}

/** Lo que falta para poder enviar el pedido. */
export function missingFields({ day, slotId, address }) {
  const out = [];
  if (!day) out.push('día');
  if (!slotId) out.push('hora');
  if (!(address || '').trim()) out.push('dirección');
  return out;
}

/** Mensaje para un evento más grande de lo que hacemos en un día. */
export function bigEventMessage({ guests, kg, rateName }) {
  return 'Hola ' + BRAND + ', estoy organizando un evento para ' + guests + ' personas'
    + (rateName ? ' (día ' + rateName.toLowerCase() + ')' : '')
    + ' y la calculadora me dice que necesito unos ' + fmtKg(kg) + ' kg de hielo.\n\n'
    + 'Fecha: [día]\nComuna: [comuna]\n\n¿Me pueden ayudar?';
}
