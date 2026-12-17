// ============================================================
//  Defor ICE · configuración del negocio
//  Cambia aquí precios, packs, zonas, horarios y feriados.
//  Los montos van en pesos chilenos, sin puntos.
// ============================================================

/** Nombre de la marca, tal como se escribe. */
export const BRAND = 'Defor ICE';

/** Número de WhatsApp que recibe los pedidos (código país + número, sin + ni espacios). */
export const WHATSAPP = '56998727343';

/**
 * Dirección del programa de la planilla de Google (Apps Script), la que termina en /exec.
 * Si está, la web toma de la planilla los precios, los feriados y los kilos ya pedidos,
 * y anota ahí cada pedido. Si está vacía, la web funciona solo con los datos de este archivo.
 * Los precios de abajo quedan como respaldo por si la planilla no responde.
 */
export const API_URL = 'https://script.google.com/macros/s/AKfycbyQNRGzdtyAUCVDEpCrgShsI5RzcyXc6QEzCXhFYez-igv1BGRzK5Mpo07zoeLSxFzdOA/exec';

/**
 * Bolsas sueltas. Todo el hielo es cristalino. Por historia, en el código y en la planilla
 * "cubo" es el Rotación (cubo de 2,5 cm) y "roca" es el Premium (cubo de 3 cm).
 * Cada hielo viene en dos tamaños: "cubo" y "roca" son las bolsas grandes
 * (las que traen los packs) y "cubo1" y "roca1" las de 1 kg.
 * `type` dice de qué hielo es (cuenta para el tope diario de ese hielo).
 * `on` = se vende: si la planilla no trae el precio de una bolsa de 1 kg, no se muestra.
 */
export const PRODUCTS = {
  cubo1: { type: 'cubo', price: 1550, kg: 1, max: 60, on: true, title: 'Defor ICE Rotación', detail: 'Bolsa 1 kg, cubo 2,5 cm' },
  cubo: { type: 'cubo', price: 3100, kg: 2, max: 60, on: true, title: 'Defor ICE Rotación', detail: 'Bolsa 2 kg, cubo 2,5 cm' },
  roca1: { type: 'roca', price: 1900, kg: 1, max: 30, on: true, title: 'Defor ICE Premium', detail: 'Bolsa 1 kg, cubo 3 cm' },
  roca: { type: 'roca', price: 3800, kg: 2, max: 30, on: true, title: 'Defor ICE Premium', detail: 'Bolsa 2 kg, cubo 3 cm' },
};

/**
 * Packs para eventos. Apagados desde el cambio a Defor ICE (17-dic): no se muestran ni se
 * cotizan, aunque la planilla traiga sus precios. Para volver a usarlos, cambia a true.
 */
export const PACKS_ON = false;

/** Cuántas bolsas grandes (2 kg) de cada hielo trae cada pack y su precio. */
export const PACKS = {
  pack40: { price: 27000, cubo: 12, roca: 3, max: 0, title: 'Pack 40 personas', detail: '12 Rotación 2 kg + 3 Premium 2 kg' },
  pack20: { price: 16200, cubo: 8, roca: 1, max: 0, title: 'Pack 20 personas', detail: '8 Rotación 2 kg + 1 Premium 2 kg' },
};

/** Comunas de reparto. "vg" usa las reglas de Valle Grande; el resto, las de "other". */
export const ZONES = [
  { id: 'vg', name: 'Valle Grande' },
  { id: 'lampa', name: 'Lampa' },
  { id: 'colina', name: 'Colina' },
  { id: 'chicureo', name: 'Chicureo' },
];

/** Reglas de despacho. */
export const DELIVERY = {
  freeMinKg: { vg: 10, other: 16 }, // kilos en bolsas sueltas desde los que el despacho es gratis
  fee: { vg: 2500, other: 3000 }, // costo si no se llega al mínimo
  pack20Fee: 1500, // Pack 20 fuera de Valle Grande
};

/** Calculadora: kilos de hielo por persona según el día. */
export const RATES = [
  { id: 'fresco', name: 'Fresco', kgPerPerson: 0.5, label: '0,5 kg c/u' },
  { id: 'normal', name: 'Normal', kgPerPerson: 0.75, label: '0,75 kg c/u' },
  { id: 'calor', name: 'Calor', kgPerPerson: 1, label: '1 kg c/u' },
];

/** Una bolsa Premium ("roca") cada cuántas personas (calculadora). */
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
