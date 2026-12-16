// Prueba de humo: recorre la web en un navegador real y guarda capturas.
// Uso: node scripts/smoke.mjs
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
    try {
      let body = await readFile(file);
      // Las pruebas nunca tocan la planilla real: config.js se sirve sin API_URL.
      if (file.endsWith(join('src', 'config.js'))) {
        body = body.toString().replace(/^export const API_URL = .*$/m, "export const API_URL = '';");
      }
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function check(cond, msg) {
  if (!cond) throw new Error('FALLÓ: ' + msg);
  console.log('ok -', msg);
}

const server = await serve();
const base = 'http://127.0.0.1:' + server.address().port + '/';
await mkdir(join(ROOT, 'screenshots'), { recursive: true });
const shot = (page, name) => page.screenshot({ path: join(ROOT, 'screenshots', name + '.png') });

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(base);

  // 1. Inicio
  await page.getByRole('heading', { name: 'Hielo garantizado' }).waitFor();
  const waHref = await page.getByRole('link', { name: 'Pedir por WhatsApp' }).getAttribute('href');
  check(waHref.includes('text=Hola%20Tres%20Cubos'), 'Inicio: link de WhatsApp con saludo');
  await shot(page, '1-inicio');
  const bizHref = await page.getByRole('link', { name: 'Hablemos por WhatsApp' }).getAttribute('href');
  check(decodeURIComponent(bizHref).includes('pedido fijo de hielo cada semana'), 'Inicio: negocios escriben por WhatsApp, sin precios');
  check(await page.locator('.faq-item').count() === 7, 'Inicio: 7 preguntas frecuentes');

  // 2. Calculadora
  await page.getByRole('button', { name: '¿Cuánto hielo necesito?' }).click();
  const calc = page.locator('#calc-result');
  await calc.waitFor();
  const calcText = (await calc.innerText()).replace(/\s+/g, ' ');
  check(/30 kg/i.test(calcText), 'Calculadora: 30 kg para 40 personas');
  check(calcText.includes('$27.000'), 'Calculadora: total $27.000 (un Pack 40)');
  check(calcText.includes('Ahorras $3.030'), 'Calculadora: ahorro $3.030');
  await shot(page, '3-calculadora');

  // Evento grande: más de lo que hacemos en un día, no se cotiza
  await page.fill('#invitados', '200');
  await page.press('#invitados', 'Tab');
  const bigHref = await page.getByRole('link', { name: 'Consultar por WhatsApp' }).getAttribute('href');
  check(decodeURIComponent(bigHref).includes('evento para 200 personas'), 'Calculadora: 200 personas se consulta por WhatsApp');
  check(await page.getByRole('button', { name: 'Armar este pedido' }).count() === 0, 'Calculadora: 200 personas no se puede armar');
  await shot(page, '3b-evento-grande');
  await page.fill('#invitados', '40');
  await page.press('#invitados', 'Tab');

  // 3. Reparto
  await page.getByRole('button', { name: 'Armar este pedido' }).click();
  await page.getByRole('heading', { name: 'Zona de reparto' }).waitFor();
  await page.locator('[data-action="day"]').first().click();
  await page.locator('[data-action="slot"]:not([disabled])').first().click();
  await page.getByLabel('Dirección').fill('Pasaje Los Quillayes 482');
  await page.getByLabel('Tu nombre').fill('Carolina');
  await shot(page, '4-reparto');

  // 4. Confirmación
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  await page.getByRole('heading', { name: 'Tu pedido' }).waitFor();
  const sendHref = await page.getByRole('link', { name: 'Enviar pedido por WhatsApp' }).getAttribute('href');
  const sent = decodeURIComponent(sendHref.split('?text=')[1]);
  check(sent.includes('Total: $27.000'), 'Confirmación: mensaje con el total');
  check(sent.includes('Dirección: Pasaje Los Quillayes 482'), 'Confirmación: mensaje con la dirección');
  check(sent.includes('Nombre: Carolina'), 'Confirmación: mensaje con el nombre');
  await shot(page, '5-confirmacion');

  // 5. Productos: cubo suelto en Lampa
  await page.goto(base);
  await page.getByRole('button', { name: 'Productos', exact: true }).click();
  await page.getByRole('heading', { name: 'Productos' }).waitFor();
  await shot(page, '2-productos');
  check(await page.getByText('$1.050').count() > 0 && await page.getByText('$1.200').count() > 0, 'Productos: bolsas de 1 kg de cubo ($1.050) y Roca ($1.200)');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Agregar una bolsa de cubo de 2 kg' }).click();
  await page.getByRole('button', { name: 'Agregar una bolsa de cubo de 1 kg' }).click();
  await shot(page, '2b-productos-con-bolsas');
  await page.getByRole('button', { name: 'Elegir entrega' }).click();
  await page.locator('[data-action="zone"][data-id="lampa"]').click();
  const note = await page.locator('#delivery-note').innerText();
  check(note.includes('Con 9 kg más, es gratis'), 'Reparto: aviso de kilos que faltan en Lampa (7 de 16 kg)');
  check((await page.locator('.rep-summary').innerText()).includes('Bolsa 1 kg'), 'Reparto: el resumen muestra la bolsa de 1 kg');

  // 7. Revisión final: casos borde
  // 7a. Pedido de evento editado a mano ya no dice "Es para 40 personas"
  await page.goto(base);
  await page.getByRole('button', { name: '¿Cuánto hielo necesito?' }).click();
  await page.getByRole('button', { name: 'Armar este pedido' }).click();
  await page.getByRole('button', { name: 'Productos', exact: true }).click();
  await page.getByRole('button', { name: 'Quitar un Pack 40 personas' }).click();
  await page.getByRole('button', { name: 'Agregar una bolsa de cubo de 1 kg' }).click();
  await page.getByRole('button', { name: 'Agregar una bolsa Roca de 2 kg' }).click();
  await page.getByRole('button', { name: 'Elegir entrega' }).click();
  await page.getByRole('button', { name: 'Revisar pedido' }).click();
  check(!(await page.locator('.bubble').innerText()).includes('Es para'), 'Revisión: pedido editado a mano no dice "Es para N personas"');

  // 7b. Campo de invitados vacío muestra lo que se va a armar (1 persona)
  await page.getByRole('button', { name: 'Cambiar entrega' }).click();
  await page.getByRole('button', { name: 'Calcular', exact: true }).click();
  await page.getByLabel('¿Cuántas personas van?').fill('');
  check((await page.locator('#calc-result').innerText()).includes('Para 1 persona'), 'Revisión: invitados vacío muestra el cálculo para 1 persona');

  // 7c. Foco con teclado al llegar al máximo de un contador
  await page.getByRole('button', { name: 'Productos', exact: true }).click();
  await page.getByRole('button', { name: 'Agregar un Pack 40 personas' }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  check(focused === 'Quitar un Pack 40 personas', 'Revisión: foco pasa a "Quitar" al llegar al máximo');

  // 7d. Bloque horario vencido deja de estar elegido
  const clockPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  clockPage.on('pageerror', (e) => errors.push(e.message));
  await clockPage.clock.install({ time: new Date(2026, 11, 19, 10, 50) });
  await clockPage.goto(base);
  await clockPage.getByRole('button', { name: 'Productos', exact: true }).click();
  for (let i = 0; i < 5; i++) await clockPage.getByRole('button', { name: 'Agregar una bolsa de cubo de 2 kg' }).click();
  await clockPage.getByRole('button', { name: 'Elegir entrega' }).click();
  await clockPage.locator('[data-action="day"][data-id="2026-12-19"]').click();
  await clockPage.locator('[data-action="slot"][data-id="s1"]').click();
  await clockPage.getByLabel('Dirección').fill('Calle 1');
  await clockPage.clock.setSystemTime(new Date(2026, 11, 19, 11, 5));
  await clockPage.getByRole('button', { name: 'Revisar pedido' }).click();
  check((await clockPage.locator('.bubble').innerText()).includes('[hora]'), 'Revisión: bloque vencido no aparece en el mensaje');
  await clockPage.getByRole('button', { name: 'Cambiar entrega' }).click();
  check((await clockPage.locator('[data-action="slot"][data-id="s1"]').getAttribute('aria-pressed')) === 'false', 'Revisión: bloque vencido ya no figura elegido');

  // 8. Conectada a la planilla de Google (respuesta de mentira)
  const API = 'https://script.google.com/macros/s/PRUEBA/exec';
  const sheet = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  sheet.on('pageerror', (e) => errors.push(e.message));
  sheet.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await sheet.clock.install({ time: new Date(2026, 11, 17, 10, 0) }); // jueves
  await sheet.route('**/src/config.js', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/^export const API_URL = .*$/m, `export const API_URL = '${API}';`);
    await route.fulfill({ response: res, body });
  });
  const posts = [];
  await sheet.route(API + '*', async (route) => {
    if (route.request().method() === 'POST') {
      posts.push(route.request().postData());
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
      ok: true,
      precios: { precio_cubo: 2190, kg_cubo: 2, precio_roca: 2990, kg_roca: 1.5, pack20_cubo: 8, pack20_roca: 2,
        pack20_precio: 19700, pack40_cubo: 12, pack40_roca: 3, pack40_precio: 29900, despacho_vg: 2500,
        despacho_otras: 3000, gratis_desde_vg: 5, gratis_desde_otras: 8, pack20_despacho_fuera: 1500,
        cap_cubo_kg: 80, cap_roca_kg: 20, personas_por_roca: 15 },
      feriados: [{ date: '2026-12-25', name: 'Navidad' }],
      ocupado: { '2026-12-18': { cubo_kg: 72, roca_kg: 0 }, '2026-12-19': { cubo_kg: 80, roca_kg: 19.5 } },
    }) });
  });
  await sheet.context().route('https://wa.me/**', (route) => route.fulfill({ body: 'WhatsApp' }));
  await sheet.goto(base);
  await sheet.getByRole('button', { name: 'Productos', exact: true }).click();
  await sheet.getByText('$2.190').first().waitFor();
  check(true, 'Planilla: la web muestra el precio de la planilla ($2.190)');
  check(await sheet.getByRole('button', { name: 'Agregar una bolsa de cubo de 1 kg' }).count() === 0,
    'Planilla sin precios de 1 kg: no ofrece bolsas de 1 kg');
  for (let i = 0; i < 5; i++) await sheet.getByRole('button', { name: 'Agregar una bolsa de cubo de 2 kg' }).click();
  await sheet.getByRole('button', { name: 'Elegir entrega' }).click();
  const full = sheet.locator('[data-action="day"][data-id="2026-12-19"]');
  check(await full.isDisabled() && /lleno/i.test(await full.innerText()), 'Planilla: sábado lleno aparece como "Lleno" y no se puede elegir');
  await sheet.locator('[data-action="day"][data-id="2026-12-18"]').click();
  await sheet.locator('[data-action="slot"][data-id="s2"]').click();
  await sheet.getByLabel('Dirección').fill('Calle 1');
  check((await sheet.locator('.help-warn').innerText()).includes('8 kg de cubo'), 'Planilla: avisa que el viernes solo quedan 8 kg de cubo');
  await shot(sheet, '7-dia-casi-lleno');
  await sheet.getByRole('button', { name: 'Revisar pedido' }).click();
  check(await sheet.getByRole('link', { name: 'Enviar pedido por WhatsApp' }).count() === 0, 'Planilla: no deja enviar un pedido que no cabe');
  await sheet.getByRole('button', { name: 'Cambiar día o pedido' }).click();
  await sheet.getByRole('button', { name: 'Productos', exact: true }).click();
  await sheet.getByRole('button', { name: 'Quitar una bolsa de cubo de 2 kg' }).click();
  await sheet.getByRole('button', { name: 'Elegir entrega' }).click();
  await sheet.getByRole('button', { name: 'Revisar pedido' }).click();
  const link = sheet.getByRole('link', { name: 'Enviar pedido por WhatsApp' });
  const msg = decodeURIComponent((await link.getAttribute('href')).split('?text=')[1]);
  check(/N° TC-1218-[A-Z2-9]{4}/.test(msg), 'Planilla: el mensaje lleva el número de pedido');
  const popup = sheet.waitForEvent('popup');
  await link.click();
  await (await popup).close();
  for (let i = 0; i < 20 && posts.length === 0; i++) await sheet.waitForTimeout(100);
  const order = JSON.parse(posts[0] || '{}');
  check(order.fecha === '2026-12-18' && order.carro?.cubo === 4 && msg.includes(order.id), 'Planilla: el pedido se anota con el mismo número');

  // 6. Escritorio: página normal a pantalla completa
  const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  desk.on('pageerror', (e) => errors.push(e.message));
  desk.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await desk.emulateMedia({ reducedMotion: 'reduce' });
  await desk.goto(base);
  await desk.getByRole('heading', { name: 'Hielo garantizado' }).waitFor();
  const appW = await desk.evaluate(() => document.getElementById('app').getBoundingClientRect().width);
  check(Math.abs(appW - 1280) < 2, 'Escritorio: la página ocupa todo el ancho (sin marco de teléfono)');
  check(await desk.locator('.top-nav').isVisible(), 'Escritorio: menú arriba visible');
  check(!(await desk.locator('.tabs').isVisible()), 'Escritorio: pestañas de abajo ocultas');
  await shot(desk, '6-escritorio');
  await desk.screenshot({ path: join(ROOT, 'screenshots', '6-escritorio-completa.png'), fullPage: true });

  await desk.locator('.top-nav').getByRole('button', { name: 'Productos', exact: true }).click();
  const box = async (sel) => desk.locator(sel).boundingBox();
  const cubo = await box('section[aria-labelledby="h-cubo"]');
  const roca = await box('section[aria-labelledby="h-roca"]');
  check(Math.abs(cubo.y - roca.y) < 2 && roca.x > cubo.x + 100, 'Escritorio: Cubo y Roca lado a lado');
  await shot(desk, '7-escritorio-productos');
  await desk.evaluate(() => window.scrollTo(0, 300));
  const before = await desk.evaluate(() => window.scrollY);
  await desk.getByRole('button', { name: 'Agregar una bolsa de cubo de 2 kg' }).click();
  const after = await desk.evaluate(() => window.scrollY);
  check(before > 0 && Math.abs(before - after) <= 2, 'Escritorio: tocar + no mueve la página');

  await desk.locator('.top-nav').getByRole('button', { name: 'Calcular', exact: true }).click();
  check((await desk.evaluate(() => window.scrollY)) === 0, 'Escritorio: cambiar de pantalla vuelve arriba');
  const panel = await box('.panel');
  const result = await box('.result');
  check(result.x > panel.x + panel.width - 1 && Math.abs(result.y - panel.y) < 2, 'Escritorio: calculadora en dos columnas');
  await shot(desk, '8-escritorio-calculadora');

  await desk.getByRole('button', { name: 'Armar este pedido' }).click();
  await desk.getByRole('heading', { name: 'Zona de reparto' }).waitFor();
  check(await desk.locator('.rep-summary').isVisible(), 'Escritorio: resumen del pedido al costado en Reparto');
  check((await desk.locator('.rep-summary').innerText()).includes('$27.000'), 'Escritorio: resumen con el total');
  check(!(await desk.locator('.cartbar').isVisible()), 'Escritorio: sin barra repetida en Reparto');
  await desk.locator('[data-action="day"]').first().click();
  await desk.locator('[data-action="slot"]:not([disabled])').first().click();
  await desk.getByLabel('Dirección').fill('Pasaje Los Quillayes 482');
  await shot(desk, '9-escritorio-reparto');
  await desk.getByRole('button', { name: 'Revisar pedido' }).click();
  const deskHref = await desk.getByRole('link', { name: 'Enviar pedido por WhatsApp' }).getAttribute('href');
  check(decodeURIComponent(deskHref).includes('Total: $27.000'), 'Escritorio: pedido completo llega a WhatsApp');
  await shot(desk, '10-escritorio-confirmacion');

  for (const [w, h] of [[768, 1024], [960, 700]]) {
    const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errors.push(e.message));
    await pg.emulateMedia({ reducedMotion: 'reduce' });
    await pg.goto(base);
    await pg.getByRole('heading', { name: 'Hielo garantizado' }).waitFor();
    for (const id of ['inicio', 'productos', 'calculadora', 'reparto']) {
      await pg.evaluate((s) => document.querySelector(`[data-action="go"][data-id="${s}"]:not(.brand)`)?.click(), id);
      const m = await pg.evaluate(() => ({ doc: document.documentElement.scrollWidth, app: document.getElementById('app').getBoundingClientRect().width }));
      check(m.doc <= w && Math.abs(m.app - w) < 2, `${w}px ${id}: sin marco ni scroll horizontal`);
    }
    await pg.screenshot({ path: join(ROOT, 'screenshots', `11-${w}.png`) });
    await pg.close();
  }

  check(errors.length === 0, 'Sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log('\nTODO OK');
} finally {
  await browser.close();
  server.close();
}
