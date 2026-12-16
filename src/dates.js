import { HOLIDAYS, SLOTS } from './config.js';

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DOW_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DELIVERY_WEEKDAYS = [5, 6, 0]; // viernes, sábado, domingo
const LOOKAHEAD_DAYS = 30;
/** Pedidos para el mismo día: solo antes de esta hora (formato 24 h). Después, desde el próximo día de reparto. */
export const SAME_DAY_CUTOFF_HOUR = 12;

const pad = (n) => String(n).padStart(2, '0');

/** YYYY-MM-DD con la fecha local (no UTC). */
function localId(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

/**
 * Próximas fechas de reparto (viernes, sábado, domingo o feriado), empezando hoy.
 * Hoy aparece solo si todavía no son las SAME_DAY_CUTOFF_HOUR (12:00), y con los bloques que no han empezado.
 */
export function upcomingDays(now, count = 4) {
  const holidays = new Map(HOLIDAYS.map((h) => [h.date, h.name]));
  const nowHours = now.getHours() + now.getMinutes() / 60;
  const out = [];
  for (let i = 0; i <= LOOKAHEAD_DAYS && out.length < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const id = localId(d);
    const holiday = holidays.get(id);
    if (!holiday && !DELIVERY_WEEKDAYS.includes(d.getDay())) continue;
    if (i === 0 && nowHours >= SAME_DAY_CUTOFF_HOUR) continue; // para hoy se pide antes de las 12:00
    const slotIds = SLOTS.filter((s) => i > 0 || nowHours < s.startHour).map((s) => s.id);
    if (slotIds.length === 0) continue;
    const month = MONTHS[d.getMonth()];
    out.push({
      id,
      dow: DOW[d.getDay()],
      num: String(d.getDate()),
      tag: holiday ? 'Feriado' : month.charAt(0).toUpperCase() + month.slice(1, 3),
      full: DOW_FULL[d.getDay()] + ' ' + d.getDate() + ' de ' + month + (holiday ? ' (' + holiday + ')' : ''),
      slotIds,
    });
  }
  return out;
}
