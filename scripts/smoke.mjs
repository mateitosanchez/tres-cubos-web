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
      const body = await readFile(file);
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

  // 2. Calculadora
  await page.getByRole('button', { name: '¿Cuánto hielo necesito?' }).click();
  const calc = page.locator('#calc-result');
  await calc.waitFor();
  const calcText = (await calc.innerText()).replace(/\s+/g, ' ');
  check(/30 kg/i.test(calcText), 'Calculadora: 30 kg para 40 personas');
  check(calcText.includes('$31.890'), 'Calculadora: total $31.890');
  check(calcText.includes('Ahorras $2.950'), 'Calculadora: ahorro $2.950');
  await shot(page, '3-calculadora');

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
  check(sent.includes('Total: $31.890'), 'Confirmación: mensaje con el total');
  check(sent.includes('Dirección: Pasaje Los Quillayes 482'), 'Confirmación: mensaje con la dirección');
  check(sent.includes('Nombre: Carolina'), 'Confirmación: mensaje con el nombre');
  await shot(page, '5-confirmacion');

  // 5. Productos: cubo suelto en Lampa
  await page.goto(base);
  await page.getByRole('button', { name: 'Productos' }).click();
  await page.getByRole('heading', { name: 'Productos' }).waitFor();
  await shot(page, '2-productos');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Agregar una bolsa de cubo' }).click();
  await page.getByRole('button', { name: 'Elegir entrega' }).click();
  await page.locator('[data-action="zone"][data-id="lampa"]').click();
  const note = await page.locator('#delivery-note').innerText();
  check(note.includes('Con 5 bolsas más, es gratis'), 'Reparto: aviso de bolsas que faltan en Lampa');

  // 6. Escritorio
  const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  desk.on('pageerror', (e) => errors.push(e.message));
  await desk.emulateMedia({ reducedMotion: 'reduce' });
  await desk.goto(base);
  await desk.getByRole('heading', { name: 'Hielo garantizado' }).waitFor();
  await shot(desk, '6-escritorio');

  check(errors.length === 0, 'Sin errores en la consola' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log('\nTODO OK');
} finally {
  await browser.close();
  server.close();
}
