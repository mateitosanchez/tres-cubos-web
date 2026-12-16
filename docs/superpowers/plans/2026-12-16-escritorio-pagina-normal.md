# Escritorio como página normal · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Desde 900 px la web se ve como una página normal a pantalla completa. En celular no cambia nada.

**Architecture:** Se mantienen el mismo estado, las mismas pantallas y el mismo render por `innerHTML`. Se agrega el
markup que solo se ve en computador (menú arriba, extras de Inicio, pie de página, resumen lateral en Reparto) y se
oculta con CSS en pantallas chicas. Las pestañas de abajo se ocultan en computador. Desde 900 px el contenedor
`#app` deja de tener alto fijo y se desplaza la ventana, no `.main`.

**Tech Stack:** HTML, CSS y JS (módulos ES) sin build. Pruebas: `node:test` y una prueba de humo con Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-escritorio-pagina-normal-design.md`

## Global Constraints
- Corte de computador: `@media (min-width: 900px)`. JS usa `matchMedia('(min-width: 900px)')`.
- Contenedor máximo de ~1160 px. Solo tokens de color actuales (`--ink`, `--ink-2`, `--ice`, `--bg`, `--line`, `--muted`, `--muted-dark`, `--rule-dark`).
- No se tocan `config.js`, `pricing.js`, `calculator.js`, `dates.js` ni `message.js`. Las 21 pruebas siguen pasando.
- Sin textos ni datos inventados: no hay testimonios, y los precios salen de `PRODUCTS` y `PACKS`.
- En celular (390×844), la prueba de humo actual pasa sin cambios.

## Review Focus
- Tocar + o − en computador con la página desplazada no debe saltar arriba (scroll de ventana conservado).
- Cambiar de pantalla en computador lleva arriba de la página.
- Elementos duplicados (menú arriba y pestañas, botón lateral y barra): solo uno visible por tamaño, para que
  lectores de pantalla y `getByRole` no vean dos.
- Ventana de 900 a 1000 px: nada se desborda (sin scroll horizontal).
- Tablet de 768 px: sin marco de teléfono y sin scroll horizontal.

---

### Task 1: Prueba de humo de escritorio (rojo)

**Files:** Modify `scripts/smoke.mjs` (reemplaza el bloque "6. Escritorio").

- [ ] **Step 1:** Agregar los chequeos a 1280×800:
  - `#app` mide lo mismo que el viewport;
  - `.top-nav` está visible y `.tabs` está oculto;
  - en Productos, las tarjetas `#h-cubo` y `#h-roca` empiezan a la misma altura (`top`) con `x` distinta;
  - Calcular: `.panel` y `.result` quedan lado a lado;
  - después de bajar y tocar "Agregar una bolsa de cubo", `scrollY` se mantiene (±2 px);
  - al ir a Reparto, `scrollY` es 0;
  - Reparto: `.rep-side` visible con el total y el botón "Revisar pedido"; `.cartbar` oculto;
  - el flujo completo llega al link "Enviar pedido por WhatsApp" con "Total:";
  - a 768×1024: el ancho del documento no supera el viewport y `#app` mide lo mismo que el viewport.
- [ ] **Step 2:** Correr `node scripts/smoke.mjs`. Esperado: FALLA en el chequeo del ancho de `#app`.

### Task 2: Estructura y CSS de escritorio (verde)

**Files:** Modify `index.html`, `src/app.js`, `styles.css`.

- [ ] **Step 1 (`index.html`):** quitar `.stage` y `.stage-side`; queda `<div id="app" class="app"></div>`.
- [ ] **Step 2 (`app.js`):**
  - `header()` con `.top-nav` (4 botones `data-action="go"`, con `aria-current`) y `.top-cta` (link a WhatsApp);
  - en `screenInicio`, `homeMore()` con `.why` (3 razones), `.showcase` (Cubo, Roca y Packs, con precios desde config y botón a Productos);
  - `siteFooter()` después de `main`;
  - en Reparto, `.rep-grid` con `.rep-side`: promesa y `.rep-summary` con líneas, despacho, total y botón `go confirmacion`, que solo se pinta con bolsas;
  - Confirmación en `.conf-grid` de dos columnas;
  - el scroll se guarda y se restaura con `window.scrollY` cuando `wide()`, y con `.main.scrollTop` si no;
  - `go()` sube arriba.
- [ ] **Step 3 (`styles.css`):**
  - se borran los estilos de `.stage`;
  - `.app` reemplaza a `.phone`;
  - hasta 899 px, `.top-nav`, `.top-cta`, `.home-more`, `.site-foot` y `.rep-summary` quedan ocultos;
  - `.screen` tiene `max-width: 640px` centrado;
  - desde 900 px van las grillas, el encabezado fijo, la barra fija abajo, `.cartbar` oculto en Reparto y `.tabs` oculto.
- [ ] **Step 4:** `npm test` (21 pass) y `node scripts/smoke.mjs`. Esperado: "TODO OK".
- [ ] **Step 5:** Revisar las capturas de 1280, 1440 y 960, ajustar y hacer commit.

### Task 3: Revisión y publicación
- [ ] Revisor independiente sobre la rama.
- [ ] Merge a `main` y push. GitHub Pages publica solo.
