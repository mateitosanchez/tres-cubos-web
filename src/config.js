// ============================================================
//  Tres Cubos · configuración del negocio
//  Cambia aquí precios, packs, zonas, horarios y feriados.
//  Los montos van en pesos chilenos, sin puntos.
// ============================================================

/** Número de WhatsApp que recibe los pedidos (código país + número, sin + ni espacios). */
export const WHATSAPP = '56998727343';

/**
 * Dirección del programa de la planilla de Google (Apps Script), la que termina en /exec.
 * Si está, la web toma de la planilla los precios, los feriados y los kilos ya pedidos,
 * y anota ahí cada pedido. Si está vacía, la web funciona solo con los datos de este archivo.
 * Los precios de abajo quedan como respaldo por si la planilla no responde.
 */
export const API_URL = 'https://script.google.com/macros/s/AKfycbyQNRGzdtyAUCVDEpCrgShsI5RzcyXc6QEzCXhFYez-igv1BGRzK5Mpo07zoeLSxFzdOA/exec';

/** Bolsas sueltas. */
export const PRODUCTS = {
  cubo: { price: 1990, kg: 2, max: 60, title: 'Hielo en cubo', detail: 'Bolsa 2 kg' },
  roca: { price: 2990, kg: 1.5, max: 30, title: 'Tres Cubos Roca', detail: 'Bolsa 1,5 kg, para whisky' },
};

/** Packs para eventos: cuántas bolsas de cada tipo trae y su precio. */
export const PACKS = {
  pack40: { price: 29900, cubo: 12, roca: 3, max: 3, title: 'Pack 40 personas', detail: '12 bolsas de cubo + 3 Roca' },
  pack20: { price: 19700, cubo: 8, roca: 2, max: 6, title: 'Pack 20 personas', detail: '8 bolsas de cubo + 2 Roca' },
};

/** Comunas de reparto. "vg" usa las reglas de Valle Grande; el resto, las de "other". */
export const ZONES = [
  { id: 'vg', name: 'Valle Grande', rule: 'Gratis desde 5 bolsas' },
  { id: 'lampa', name: 'Lampa', rule: 'Gratis desde 8 bolsas' },
  { id: 'colina', name: 'Colina', rule: 'Gratis desde 8 bolsas' },
  { id: 'chicureo', name: 'Chicureo', rule: 'Gratis desde 8 bolsas' },
];

/** Reglas de despacho. */
export const DELIVERY = {
  freeMin: { vg: 5, other: 8 }, // bolsas sueltas desde las que el despacho es gratis
  fee: { vg: 2500, other: 3000 }, // costo si no se llega al mínimo
  pack20Fee: 1500, // Pack 20 fuera de Valle Grande
};

/** Calculadora: kilos de hielo por persona según el día. */
export const RATES = [
  { id: 'fresco', name: 'Fresco', kgPerPerson: 0.5, label: '0,5 kg c/u' },
  { id: 'normal', name: 'Normal', kgPerPerson: 0.75, label: '0,75 kg c/u' },
  { id: 'calor', name: 'Calor', kgPerPerson: 1, label: '1 kg c/u' },
];

/** Una bolsa Roca cada cuántas personas (calculadora). */
export let PEOPLE_PER_ROCA = 15;
export function setPeoplePerRoca(n) { PEOPLE_PER_ROCA = n; }

/** Producción diaria: tope de kilos que se pueden prometer cada día. */
export const CAPACITY = { cuboKg: 80, rocaKg: 20 };

/** Bloques de entrega. startHour es la hora de inicio (formato 24 h). */
export const SLOTS = [
  { id: 's1', label: '11:00–14:00', full: 'entre 11:00 y 14:00', startHour: 11 },
  { id: 's2', label: '14:00–17:00', full: 'entre 14:00 y 17:00', startHour: 14 },
  { id: 's3', label: '17:00–20:00', full: 'entre 17:00 y 20:00', startHour: 17 },
];

/**
 * Feriados de Chile en que repartimos (además de viernes, sábado y domingo).
 * Revisar cada año en feriados.cl: algunos se mueven al lunes o viernes.
 */
export const HOLIDAYS = [
  { date: '2026-12-25', name: 'Navidad' },
  { date: '2027-01-01', name: 'Año Nuevo' },
  { date: '2027-03-26', name: 'Viernes Santo' },
  { date: '2027-03-27', name: 'Sábado Santo' },
  { date: '2027-05-01', name: 'Día del Trabajo' },
  { date: '2027-05-21', name: 'Glorias Navales' },
  { date: '2027-06-21', name: 'Pueblos Indígenas' },
  { date: '2027-06-28', name: 'San Pedro y San Pablo' },
  { date: '2027-07-16', name: 'Virgen del Carmen' },
  { date: '2027-08-15', name: 'Asunción de la Virgen' },
  { date: '2027-09-18', name: 'Fiestas Patrias' },
  { date: '2027-09-19', name: 'Glorias del Ejército' },
  { date: '2027-10-11', name: 'Encuentro de Dos Mundos' },
  { date: '2027-10-31', name: 'Iglesias Evangélicas' },
  { date: '2027-11-01', name: 'Todos los Santos' },
  { date: '2027-12-08', name: 'Inmaculada Concepción' },
  { date: '2027-12-25', name: 'Navidad' },
];
