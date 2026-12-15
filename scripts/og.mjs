// Genera og.png (1200×630), la imagen que aparece al compartir el link por WhatsApp.
// Uso: node scripts/og.mjs
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const logo = await readFile(ROOT + 'favicon.svg', 'utf8');

const html = `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=IBM+Plex+Mono:wght@500&family=Montserrat:wght@400&display=swap">
<style>
body{margin:0;width:1200px;height:630px;background:#11151B;color:#fff;font-family:Archivo,sans-serif;display:flex;align-items:center;gap:64px;padding:0 88px;box-sizing:border-box;
 background-image:radial-gradient(circle at 85% 20%,rgba(111,208,242,.14),transparent 45%)}
.logo{width:260px;height:260px;flex:none}
.word{font-family:Montserrat,sans-serif;font-size:40px}
h1{margin:18px 0 0;font-stretch:125%;font-weight:900;font-size:66px;line-height:1;text-transform:uppercase}
.days{margin:18px 0 0;font-size:34px;font-weight:700;color:#6FD0F2}
.zones{margin:28px 0 0;font-family:'IBM Plex Mono',monospace;font-size:20px;letter-spacing:.08em;text-transform:uppercase;color:#A9B4BE}
</style></head><body>
<div class="logo">${logo}</div>
<div><div class="word">Tres Cubos</div><h1>Hielo garantizado</h1>
<p class="days">viernes, sábado, domingo y feriados</p>
<p class="zones">Valle Grande · Lampa · Colina · Chicureo</p></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.screenshot({ path: ROOT + 'og.png' });
await browser.close();
console.log('og.png listo');
