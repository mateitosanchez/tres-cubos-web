# Web de Tres Cubos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sitio estático para celular donde un cliente calcula su hielo, arma el pedido y lo envía por WhatsApp ya escrito, idéntico en aspecto y reglas al prototipo de Claude Design.

**Architecture:** Lógica pura en módulos ES (`src/config.js`, `pricing.js`, `calculator.js`, `dates.js`, `message.js`) cubierta por `node --test`. Una capa de interfaz (`src/app.js`) guarda el estado en un objeto y vuelve a pintar la pantalla activa en el DOM; los eventos usan atributos `data-action`. `index.html` + `styles.css` reproducen el prototipo.

**Tech Stack:** HTML, CSS, JavaScript (ES modules, sin dependencias), Node 22 `node:test`, Playwright preinstalado solo para la prueba de humo.

**Spec:** `docs/superpowers/specs/2026-12-15-tres-cubos-web-design.md`
**Fuente visual:** prototipo de Claude Design, copia en `design/prototipo.dc.html` (Task 1 la guarda). Colores, tipografías, tamaños y textos salen de ahí.

## Global Constraints

- Sin servidor, sin build, sin dependencias npm. `package.json` solo con `"type": "module"` y `"scripts": {"test": "node --test tests/"}`.
- Los módulos ES no cargan desde `file://`: para ver el sitio en local, `python3 -m http.server 8000` en la raíz.
- WhatsApp: `56998727343`. Link: `https://wa.me/56998727343?text=` + `encodeURIComponent(texto)`.
- Precios (CLP): cubo 2 kg `1990` · Roca 1,5 kg `2990` · Pack 20 (8 cubo + 2 Roca) `19700` · Pack 40 (12 cubo + 3 Roca) `29900`.
- Máximos +/−: pack40 `3`, pack20 `6`, cubo `60`, roca `30`. Invitados `1–300`, botones ±5.
- Despacho: con Pack 40 → incluido; si no, con Pack 20 → incluido en Valle Grande, `1500` en otras; solo sueltas → gratis desde `5` bolsas (Valle Grande) / `8` (otras), si no `2500` / `3000`.
- kg por persona: fresco `0.5` · normal `0.75` · calor `1`. Roca = `Math.round(g/15)`.
- Zonas (id, nombre): `vg` Valle Grande, `lampa` Lampa, `colina` Colina, `chicureo` Chicureo.
- Bloques (id, etiqueta, inicio): `s1` 11:00–14:00 (11) · `s2` 14:00–17:00 (14) · `s3` 17:00–20:00 (17).
- Colores: `#11151B` tinta, `#1B2129` tarjeta oscura, `#6FD0F2` hielo, `#F2F6F8` fondo, `#D9E1E7` borde, `#5B6773` texto secundario, `#A9B4BE` texto sobre oscuro, `#2E3742` separador oscuro.
- Fuentes Google: Archivo (wdth 62..125, wght 100..900), IBM Plex Mono 500, Montserrat 300/400/500.
- Moneda `$31.890` (punto de miles), kg `30,5` (coma decimal, sin `,0`).
- Todo el texto visible en español de Chile, copiado del prototipo.

## Review Focus

1. Invitados vacío, 0, negativo o 9999 en la calculadora → se ajusta a 1–300, nunca NaN ni "$NaN". (Task 2)
2. Cliente entra un sábado a las 18:30 → hoy no aparece; a las 15:30 → hoy aparece solo con 17:00–20:00. (Task 3)
3. Fin de año: el 30 de diciembre las fechas pasan a enero 2027 con mes y feriado correctos. (Task 3)
4. Dirección con `&`, `#`, tildes o salto de línea → el link de WhatsApp lleva el texto completo, sin cortarse. (Task 4)
5. Dirección con solo espacios → cuenta como faltante, no se puede enviar. (Task 4)

---

### Task 1: Proyecto, configuración y precios

**Files:**
- Create: `package.json`, `.gitignore` (`node_modules/`, `.DS_Store`), `design/prototipo.dc.html` (copia del prototipo descargado), `src/config.js`, `src/pricing.js`
- Test: `tests/pricing.test.js`

**Interfaces:**
- Produces (`src/config.js`): `WHATSAPP = '56998727343'`; `PRODUCTS = { cubo:{price:1990,kg:2,max:60,title:'Hielo en cubo',detail:'Bolsa 2 kg'}, roca:{price:2990,kg:1.5,max:30,title:'Tres Cubos Roca',detail:'Bolsa 1,5 kg, para whisky'} }`; `PACKS = { pack40:{price:29900,cubo:12,roca:3,max:3,title:'Pack 40 personas',detail:'12 bolsas de cubo + 3 Roca'}, pack20:{price:19700,cubo:8,roca:2,max:6,title:'Pack 20 personas',detail:'8 bolsas de cubo + 2 Roca'} }`; `ZONES` (array `{id,name,rule}`, `rule` = `'Gratis desde 5 bolsas'` / `'Gratis desde 8 bolsas'`); `DELIVERY = { freeMin:{vg:5,other:8}, fee:{vg:2500,other:3000}, pack20Fee:1500 }`; `RATES` (array `{id,name,kgPerPerson,label}`, labels `'0,5 kg c/u'`, `'0,75 kg c/u'`, `'1 kg c/u'`); `SLOTS` (array `{id,label,full,startHour}`, `full` = `'entre 11:00 y 14:00'` etc.); `HOLIDAYS` (Task 3 lo llena; aquí `[]`).
- Produces (`src/pricing.js`): `fmt(n:number):string`, `fmtKg(k:number):string`, `emptyCart():{pack40,pack20,cubo,roca}` (todo 0), `price(cart, zoneId):{goods,delivery,total,bags,kg,kind,missing}` con `kind` ∈ `'none'|'incluido'|'gratis'|'pack20'|'cobrado'`, `lines(cart):Array<{title,detail,priceText}>` (orden pack40, pack20, cubo, roca; solo cantidades > 0; título `'N × <title>'`), `deliveryText(p):string`.

- [ ] **Step 1: Copiar el prototipo** a `design/prototipo.dc.html` (archivo descargado del handoff) y crear `package.json` y `.gitignore`.

- [ ] **Step 2: Escribir las pruebas que fallan** en `tests/pricing.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmt, fmtKg, price, lines, deliveryText, emptyCart } from '../src/pricing.js';

const cart = (o) => ({ ...emptyCart(), ...o });

test('formatos chilenos', () => {
  assert.equal(fmt(31890), '$31.890');
  assert.equal(fmt(0), '$0');
  assert.equal(fmtKg(30.5), '30,5');
  assert.equal(fmtKg(30), '30');
});
test('pack 40 + 1 cubo en Valle Grande', () => {
  assert.deepEqual(price(cart({ pack40: 1, cubo: 1 }), 'vg'),
    { goods: 31890, delivery: 0, total: 31890, bags: 16, kg: 30.5, kind: 'incluido', missing: 0 });
});
test('pack 20 fuera de Valle Grande suma 1.500', () => {
  const p = price(cart({ pack20: 1 }), 'colina');
  assert.equal(p.total, 21200); assert.equal(p.kind, 'pack20');
  assert.equal(price(cart({ pack20: 1 }), 'vg').kind, 'incluido');
});
test('sueltas bajo el mínimo pagan despacho', () => {
  const p = price(cart({ cubo: 3 }), 'lampa');
  assert.equal(p.delivery, 3000); assert.equal(p.kind, 'cobrado'); assert.equal(p.missing, 5);
  assert.equal(price(cart({ cubo: 4 }), 'vg').delivery, 2500);
  assert.equal(price(cart({ cubo: 5 }), 'vg').kind, 'gratis');
  assert.equal(price(cart({ roca: 8 }), 'chicureo').kind, 'gratis');
});
test('carrito vacío', () => {
  const p = price(emptyCart(), 'vg');
  assert.equal(p.kind, 'none'); assert.equal(p.total, 0); assert.equal(deliveryText(p), '—');
});
test('líneas y texto de despacho', () => {
  assert.deepEqual(lines(cart({ pack40: 1, cubo: 1 })), [
    { title: '1 × Pack 40 personas', detail: '12 bolsas de cubo + 3 Roca', priceText: '$29.900' },
    { title: '1 × Hielo en cubo', detail: 'Bolsa 2 kg', priceText: '$1.990' },
  ]);
  assert.equal(deliveryText(price(cart({ cubo: 5 }), 'vg')), 'Gratis');
  assert.equal(deliveryText(price(cart({ cubo: 1 }), 'vg')), '$2.500');
});
```

- [ ] **Step 3: Correr y ver que fallan.** `npm test` → FAIL (`Cannot find module '../src/pricing.js'`).

- [ ] **Step 4: Implementar `src/config.js` y `src/pricing.js`** con los valores de Global Constraints. `price` sigue exactamente el `price()` del prototipo (líneas 390–404 de `design/prototipo.dc.html`), leyendo precios y reglas desde `config.js`.

- [ ] **Step 5: Correr.** `npm test` → todas PASS.

- [ ] **Step 6: Commit.** `git add -A && git commit -m "Configuración y cálculo de precios y despacho"`

---

### Task 2: Calculadora de hielo

**Files:**
- Create: `src/calculator.js`
- Test: `tests/calculator.test.js`

**Interfaces:**
- Consumes: `price`, `emptyCart` (Task 1); `RATES`, `PACKS` (config).
- Produces: `recommend(guests:any, rateId:string, zoneId:string):{g,target,cubo,roca,cart,p,savings}`; `g` entero 1–300 (`Math.round(Number(guests)||0)` acotado).

- [ ] **Step 1: Pruebas que fallan** en `tests/calculator.test.js`:

```js
test('asado de 40 personas, día normal, Valle Grande', () => {
  const r = recommend(40, 'normal', 'vg');
  assert.equal(r.target, 30); assert.equal(r.roca, 3); assert.equal(r.cubo, 13);
  assert.deepEqual(r.cart, { pack40: 1, pack20: 0, cubo: 1, roca: 0 });
  assert.equal(r.p.total, 31890); assert.equal(r.savings, 2950);
});
test('calor sube los kilos', () => { assert.equal(recommend(40, 'calor', 'vg').target, 40); });
test('invitados fuera de rango se acotan', () => {
  for (const [input, g] of [['', 1], [0, 1], [-5, 1], ['abc', 1], [9999, 300], ['12', 12]]) {
    const r = recommend(input, 'normal', 'vg');
    assert.equal(r.g, g); assert.ok(Number.isFinite(r.p.total));
  }
});
test('4 personas no recomienda packs', () => {
  const r = recommend(4, 'normal', 'vg');
  assert.equal(r.cart.pack40 + r.cart.pack20, 0);
});
```

- [ ] **Step 2: Correr.** `npm test` → FAIL en calculator.

- [ ] **Step 3: Implementar `recommend`** como `recommend()` del prototipo (líneas 406–422): busca 0–3 Pack 40 × 0–6 Pack 20, gana el menor total y en empate menos bolsas; `savings` = total todo suelto − total elegido.

- [ ] **Step 4: Correr.** `npm test` → PASS.

- [ ] **Step 5: Commit.** `git commit -am "Calculadora de hielo para eventos"` (agregar archivos nuevos con `git add`).

---

### Task 3: Fechas de entrega reales y feriados

**Files:**
- Create: `src/dates.js`
- Modify: `src/config.js` (llenar `HOLIDAYS`)
- Test: `tests/dates.test.js`

**Interfaces:**
- Consumes: `HOLIDAYS`, `SLOTS` (config).
- Produces: `upcomingDays(now:Date, count=4):Array<{id:'YYYY-MM-DD', dow:'Vie', num:'18', tag:'Dic'|'Feriado', full:string, slotIds:string[]}>`.

Reglas: recorre desde hoy hasta 30 días; una fecha entra si es viernes, sábado, domingo o está en `HOLIDAYS`. Para hoy, `slotIds` solo trae bloques con `now.getHours() + now.getMinutes()/60 < startHour`; si queda vacío, hoy no entra. `full` = `'Viernes 18 de diciembre'`, con ` (<nombre del feriado>)` si es feriado. `dow` y `tag` de mes en español abreviado con mayúscula inicial (`Ene`…`Dic`). Fechas en hora local del navegador.

`HOLIDAYS` (array `{date, name}`; comentario: "Revisar cada año en feriados.cl"):
2026-12-25 Navidad · 2027-01-01 Año Nuevo · 2027-03-26 Viernes Santo · 2027-03-27 Sábado Santo · 2027-05-01 Día del Trabajo · 2027-05-21 Glorias Navales · 2027-06-21 Pueblos Indígenas · 2027-06-28 San Pedro y San Pablo · 2027-07-16 Virgen del Carmen · 2027-08-15 Asunción de la Virgen · 2027-09-18 Fiestas Patrias · 2027-09-19 Glorias del Ejército · 2027-10-11 Encuentro de Dos Mundos · 2027-10-31 Iglesias Evangélicas · 2027-11-01 Todos los Santos · 2027-12-08 Inmaculada Concepción · 2027-12-25 Navidad.

- [ ] **Step 1: Pruebas que fallan** en `tests/dates.test.js` (`const at = (y,m,d,h=9,mi=0) => new Date(y, m-1, d, h, mi)`):

```js
test('martes 15 dic: vie, sáb, dom y Navidad', () => {
  const d = upcomingDays(at(2026, 12, 15, 10));
  assert.deepEqual(d.map(x => x.id), ['2026-12-18', '2026-12-19', '2026-12-20', '2026-12-25']);
  assert.deepEqual(d.map(x => x.tag), ['Dic', 'Dic', 'Dic', 'Feriado']);
  assert.equal(d[0].full, 'Viernes 18 de diciembre');
  assert.equal(d[3].full, 'Viernes 25 de diciembre (Navidad)');
  assert.deepEqual(d[0].slotIds, ['s1', 's2', 's3']);
});
test('sábado 15:30: hoy solo con el último bloque', () => {
  const d = upcomingDays(at(2026, 12, 19, 15, 30));
  assert.equal(d[0].id, '2026-12-19'); assert.deepEqual(d[0].slotIds, ['s3']);
  assert.deepEqual(d.slice(1).map(x => x.id), ['2026-12-20', '2026-12-25', '2026-12-26']);
});
test('sábado 18:30: hoy ya no aparece', () => {
  assert.equal(upcomingDays(at(2026, 12, 19, 18, 30))[0].id, '2026-12-20');
});
test('cambio de año', () => {
  const d = upcomingDays(at(2026, 12, 30));
  assert.deepEqual(d.map(x => x.id), ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-08']);
  assert.equal(d[0].full, 'Viernes 1 de enero (Año Nuevo)'); assert.equal(d[1].tag, 'Ene');
});
test('feriado en día de semana', () => {
  assert.equal(upcomingDays(at(2027, 12, 6))[0].id, '2027-12-08');
});
```

- [ ] **Step 2: Correr.** `npm test` → FAIL en dates.
- [ ] **Step 3: Implementar `upcomingDays`** y llenar `HOLIDAYS`. El `id` se arma con los componentes locales (no `toISOString`, que cambia de día por zona horaria).
- [ ] **Step 4: Correr.** `npm test` → PASS.
- [ ] **Step 5: Commit.** `"Fechas de entrega reales con feriados de Chile"`

---

### Task 4: Mensaje de WhatsApp y validación

**Files:**
- Create: `src/message.js`
- Test: `tests/message.test.js`

**Interfaces:**
- Consumes: `price`, `lines`, `deliveryText`, `fmt`, `fmtKg` (Task 1); `ZONES`, `SLOTS`, `WHATSAPP` (config).
- Produces: `buildMessage({cart, zoneId, day, slotId, address, name, eventGuests}):string` (`day` es un objeto de `upcomingDays` o `null`); `waLink(text:string):string`; `missingFields({day, slotId, address}):string[]` en orden `'día','hora','dirección'`, dirección faltante si `address.trim() === ''`.

- [ ] **Step 1: Pruebas que fallan:**

```js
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
  assert.match(msg, /Entrega: \[día\], \[hora\]\n/); assert.match(msg, /Dirección: \[dirección\]\n/);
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
```

- [ ] **Step 2: Correr.** FAIL en message.
- [ ] **Step 3: Implementar** según el armado de `msg` del prototipo (líneas 512–520), con `address.trim()`.
- [ ] **Step 4: Correr.** PASS.
- [ ] **Step 5: Commit.** `"Mensaje de pedido para WhatsApp"`

---

### Task 5: Interfaz de las 5 pantallas

Usar el skill **frontend-design** para el acabado: fiel al prototipo, con detalle profesional (estados hover/focus visibles, transición suave entre pantallas, `prefers-reduced-motion` respetado, sombra y fondo de marca en escritorio).

**Files:**
- Create: `index.html`, `styles.css`, `src/app.js`, `scripts/smoke.mjs`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: estado `{screen, guests, rate, zone, dayId, slotId, name, address, cart, eventGuests}` (inicial: `'inicio'`, `40`, `'normal'`, `'vg'`, `''`, `''`, `''`, `''`, `emptyCart()`, `0`); `render()` pinta header, pantalla, barra de carrito, pestañas y pie de confirmación.

Reglas de UI (todas del prototipo salvo donde se dice):
- Estructura y estilos por pantalla = bloques `<sc-if>` del prototipo (Inicio 30–44, Productos 46–140, Calculadora 142–207, Reparto 209–277, Confirmación 279–324, barra carrito 328–336, pestañas 338–345, pie 347–357). Pasar los estilos en línea a clases en `styles.css`; SVG del logo e íconos tal cual.
- Escritorio (≥ 600 px): app de 430 px de ancho y alto `min(100dvh, 900px)`, centrada sobre `#11151B`, bordes redondeados 28 px y sombra. Celular: pantalla completa con `100dvh`.
- Días con `upcomingDays(new Date())` al pintar Reparto; bloques que no están en `slotIds` del día elegido quedan `disabled`; al cambiar de día se limpia `slotId` si ya no sirve.
- Los inputs (invitados, nombre, dirección) actualizan el estado sin volver a pintar mientras se escribe (no perder el foco); invitados se acota con `recommend` al salir del campo.
- Cambiar de pantalla lleva el scroll arriba y mueve el foco al `<h1>` de la pantalla.
- Pie de Confirmación: botón "Enviar pedido por WhatsApp" (`waLink(buildMessage(...))`, `target="_blank"`) solo si no hay `missingFields` y hay productos; si no, botón "Completar la entrega"/"Elegir productos" y nota "Falta: …".

- [ ] **Step 1: Escribir la prueba de humo** `scripts/smoke.mjs` (Playwright, sirve la carpeta con `http.server` de Node en un puerto libre, viewport 390×844):
  1. Inicio muestra "Hielo garantizado" y el link de WhatsApp con `text=Hola%20Tres%20Cubos`.
  2. "¿Cuánto hielo necesito?" → Calculadora muestra `30 KG` y `$31.890` y "Ahorras $2.950".
  3. "Armar este pedido" → Reparto; elegir el primer día y su primer bloque habilitado, escribir dirección `Pasaje Los Quillayes 482`.
  4. "Revisar pedido" → Confirmación: el `href` del botón decodificado contiene `Total: $31.890` y `Dirección: Pasaje Los Quillayes 482`.
  5. Productos: + cubo 3 veces en Lampa muestra "Con 5 bolsas más, es gratis".
  6. Sin errores en consola. Guarda capturas `screenshots/<pantalla>.png` (deviceScaleFactor 1) y una de escritorio 1280×800.
  Agregar `screenshots/` a `.gitignore`.
- [ ] **Step 2: Correr.** `node scripts/smoke.mjs` → FAIL (no existe `index.html`).
- [ ] **Step 3: Implementar** `index.html` (lang `es`, viewport, `theme-color #11151B`, fuentes, `<div id="app">`, `<script type="module" src="src/app.js">`), `styles.css` y `src/app.js`.
- [ ] **Step 4: Correr** `npm test && node scripts/smoke.mjs` → PASS. Revisar las capturas contra el prototipo; corregir diferencias visibles.
- [ ] **Step 5: Commit.** `"Interfaz de la web de Tres Cubos"`

---

### Task 6: Compartir, README y listo para publicar

**Files:**
- Create: `og.png` (1200×630), `scripts/og.mjs`, `favicon.svg`, `README.md`
- Modify: `index.html`

- [ ] **Step 1:** `scripts/og.mjs` genera `og.png` con Playwright desde una plantilla HTML con el logo, "Tres Cubos", "Hielo garantizado · viernes, sábado, domingo y feriados" y "Valle Grande · Lampa · Colina · Chicureo" en los colores de la marca. `favicon.svg` = el logo SVG del prototipo.
- [ ] **Step 2:** En `index.html`: `<title>Tres Cubos · Hielo garantizado en Valle Grande</title>`, `meta description`, `og:title`, `og:description`, `og:image` (`og.png`), `og:type website`, `link rel=icon`.
- [ ] **Step 3:** `README.md` en español simple: cómo verla en local, **cómo cambiar precios/zonas/horarios/feriados en `src/config.js`**, cómo correr pruebas, cómo publicar en GitHub Pages o Netlify (arrastrar carpeta).
- [ ] **Step 4:** `npm test && node scripts/smoke.mjs` → PASS.
- [ ] **Step 5: Commit.** `"Vista previa para compartir y README"`
