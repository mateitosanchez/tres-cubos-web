import { WHATSAPP, PRODUCTS, PACKS, ZONES, RATES, SLOTS, DELIVERY, PEOPLE_PER_ROCA, API_URL, CAPACITY } from './config.js';
import { fmt, fmtKg, price, lines, deliveryText, emptyCart, zoneRule, BAGS } from './pricing.js';
import { recommend, clampGuests, MAX_GUESTS, overCapacity } from './calculator.js?v=8';
import { upcomingDays, SAME_DAY_CUTOFF_HOUR } from './dates.js?v=9';
import { buildMessage, waLink, missingFields, bigEventMessage } from './message.js?v=11';
import { live, applyStored, loadRemote, sendOrder, newOrderId } from './remote.js?v=11';
import { roomOn, fitsOn, roomText } from './capacity.js?v=11';
// BRAND y PACKS_ON se leen así para que una copia vieja de config.js en caché no rompa la página.
import * as CFG from './config.js';
const BRAND = CFG.BRAND || 'Defor ICE';
const PACKS_ON = CFG.PACKS_ON === true;

// ---------- Estado ----------
const state = {
  screen: 'inicio',
  guests: 40,
  rate: 'normal',
  zone: 'vg',
  dayId: '',
  slotId: '',
  name: '',
  address: '',
  cart: emptyCart(),
  eventGuests: 0,
  orderId: '', // número del pedido; se renueva cuando cambia algo del pedido
};

const root = document.getElementById('app');

// ---------- Utilidades ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const zoneOf = (id) => ZONES.find((z) => z.id === id) || ZONES[0];
const days = () => upcomingDays(new Date());
const currentDay = () => days().find((d) => d.id === state.dayId) || null;
/** Computador: página normal que se desplaza con la ventana (ver styles.css, 900px). */
const WIDE = window.matchMedia('(min-width: 900px)');
const phoneText = `+${WHATSAPP.slice(0, 2)} ${WHATSAPP.slice(2, 3)} ${WHATSAPP.slice(3, 7)} ${WHATSAPP.slice(7)}`;

// ---------- Íconos ----------
const ic = (path, size = 20, sw = 2.2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const I = {
  minus: ic('<path d="M5 12h14"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  minusL: ic('<path d="M5 12h14"/>', 22),
  plusL: ic('<path d="M12 5v14M5 12h14"/>', 22),
  wa: ic('<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5z"/>', 22, 2),
  arrow: ic('<path d="M5 12h14M13 6l6 6-6 6"/>', 18),
  back: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>', 18),
  cal: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', 18, 2),
  clock: ic('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 18, 2),
  pin: ic('<path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>', 18, 2),
  user: ic('<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>', 18, 2),
  home: ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>', 22, 1.8),
  box: ic('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5"/><path d="M12 12v9"/>', 22, 1.8),
  calc: ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" stroke-width="2.4"/>', 22, 1.8),
  refresh: ic('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>', 26, 1.8),
  calL: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', 26, 1.8),
  calcL: ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" stroke-width="2.4"/>', 26, 1.8),
  truck: ic('<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>', 22, 1.8),
};

/** Logo: vaso con tres cubos. */
function logo(size, stroke, label, drop = false) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="${size > 60 ? 'hero-logo' : ''}${drop ? ' drop' : ''}" width="${size}" height="${size}" viewBox="0 0 64 64" ${a11y}>
<path d="M14 12 L18.4 52.6 Q18.8 56 22.2 56 L41.8 56 Q45.2 56 45.6 52.6 L50 12" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M16.3 30 L47.7 30" stroke="currentColor" stroke-width="${stroke * 0.78}" stroke-linecap="round"/>
<g class="cube cube-a"><g transform="rotate(-14 24 29.5)"><rect x="18.5" y="24" width="11" height="11" rx="2" fill="#6FD0F2"/><rect x="20.3" y="25.8" width="2.7" height="2.7" rx="0.6" fill="#FFFFFF"/></g></g>
<g class="cube cube-b"><g transform="rotate(12 39.5 28.5)"><rect x="34" y="23" width="11" height="11" rx="2" fill="#6FD0F2"/><rect x="35.8" y="24.8" width="2.7" height="2.7" rx="0.6" fill="#FFFFFF"/></g></g>
<g class="cube cube-c"><rect x="26" y="40" width="12" height="12" rx="2" fill="#6FD0F2"/><rect x="27.9" y="41.9" width="2.9" height="2.9" rx="0.6" fill="#FFFFFF"/></g>
</svg>`;
}

// ---------- Piezas ----------
function stepper(id, n, max, nameOne) {
  return `<div class="stepper">
<button type="button" class="step" data-action="dec" data-id="${id}" aria-label="Quitar ${nameOne}" ${n <= 0 ? 'disabled' : ''}>${I.minus}</button>
<span class="count" id="count-${id}" aria-live="polite">${n}</span>
<button type="button" class="step" data-action="inc" data-id="${id}" aria-label="Agregar ${nameOne}" ${n >= max ? 'disabled' : ''}>${I.plus}</button>
</div>`;
}

function lineRows(ls) {
  return ls.map((l) => `<div class="line"><div><div class="line-title">${esc(l.title)}</div><div class="line-detail">${esc(l.detail)}</div></div><div class="line-price">${l.priceText}</div></div>`).join('');
}

function opt(action, id, pressed, inner, cls = '', extra = '') {
  return `<button type="button" class="opt ${cls}" data-action="${action}" data-id="${id}" aria-pressed="${pressed}" ${extra}>${inner}</button>`;
}

/** Bolsas que se venden de un hielo, de la más chica a la más grande: ['cubo1', 'cubo']. */
const sizesOf = (type) => BAGS.filter((id) => PRODUCTS[id].type === type && PRODUCTS[id].on)
  .sort((a, b) => PRODUCTS[a].kg - PRODUCTS[b].kg);
/** "Bolsas de 1 y 2 kg" · "Bolsa de 2 kg" */
function sizesText(type) {
  const kgs = sizesOf(type).map((id) => fmtKg(PRODUCTS[id].kg));
  return (kgs.length > 1 ? 'Bolsas de ' : 'Bolsa de ') + kgs.join(' y ').replace(/ y (?=.* y )/g, ', ') + ' kg';
}
const fromPrice = (type) => Math.min(...sizesOf(type).map((id) => PRODUCTS[id].price));

/** Una fila por tamaño de bolsa: kilos, precio y cuántas. */
function sizeRows(type, name) {
  const c = state.cart;
  return `<div class="sizes">${sizesOf(type).map((id) => {
    const pr = PRODUCTS[id];
    const kg = fmtKg(pr.kg);
    return `<div class="size-row"><div class="size-info"><span class="size-kg">${kg} kg</span><span class="size-price">${fmt(pr.price)}</span></div>${stepper(id, c[id], pr.max, `una bolsa ${name} de ${kg} kg`)}</div>`;
  }).join('')}</div>`;
}

// ---------- Pantallas ----------
function screenInicio() {
  const wa = waLink(`Hola ${BRAND}, quiero pedir hielo.`);
  return `<div class="hero">
<div class="hero-in">
<div class="hero-art">
${bags()}
<p class="hero-tag">Hielo de familia, hecho en Valle Grande</p>
</div>
<div class="hero-text">
<h1 class="hero-title" tabindex="-1">Hielo garantizado</h1>
<p class="hero-days">viernes, sábado, domingo y feriados</p>
<p class="hero-copy">Hielo cristalino, hecho con agua purificada. Te lo llevamos a la hora que acordemos. Repartimos en Valle Grande, Lampa, Colina y Chicureo.</p>
<div class="hero-actions">
<a class="btn btn-ink" href="${wa}" target="_blank" rel="noopener">${I.wa}Pedir por WhatsApp</a>
<button type="button" class="btn btn-white" data-action="go" data-id="calculadora">¿Cuánto hielo necesito?</button>
</div>
<p class="hero-promise">Si llega pegado o aguado, te lo cambiamos</p>
</div>
</div>
</div>
${homeMore()}`;
}

/** Debajo de la portada: vitrina de productos, cómo pedir, negocios y preguntas. */
function homeMore() {
  const step = (n, title, text) => `<li class="how-step"><span class="how-num" aria-hidden="true">${n}</span><div><h3>${title}</h3><p>${text}</p></div></li>`;
  return `<div class="home-more">
<section class="showcase" aria-labelledby="h-show">
<div class="wrap show-in">
<div class="show-text">
<h2 class="show-title" id="h-show">Lo que hay</h2>
<p class="show-copy">Todo nuestro hielo es cristalino: transparente, sin burbujas, sin olor ni sabor. El Rotación (cubo de 2,5 cm) sirve para todo y el Premium (cubo de 3 cm) es para whisky y coctelería. Despacho gratis desde ${fmtKg(DELIVERY.freeMinKg.vg)} kg en Valle Grande y desde ${fmtKg(DELIVERY.freeMinKg.other)} kg en las otras comunas.</p>
</div>
<div class="ficha">
<p class="ficha-head">Información de la bolsa</p>
${fichaRows()}
<p class="ficha-foot">Hecho en nuestra fábrica de Valle Grande. Mantener en el congelador.</p>
</div>
</div>
</section>
<section class="how" aria-labelledby="h-how">
<div class="wrap">
<h2 class="show-title" id="h-how">Cómo pedir</h2>
<ol class="how-list">
${step(1, 'Elige tu hielo', 'Bolsas de Rotación o Premium, o dinos cuántas personas van y la calculadora arma el pedido.')}
${step(2, 'Dinos cuándo y dónde', 'Comuna, día y bloque horario. Repartimos viernes, sábado, domingo y feriados.')}
${step(3, 'Envíalo por WhatsApp', 'Se abre WhatsApp con tu pedido ya escrito. Te respondemos para confirmar, todos los días de 11:00 a 20:00.')}
</ol>
<div class="how-actions">
<button type="button" class="btn btn-ice" data-action="go" data-id="calculadora">Calcular mi hielo${I.arrow}</button>
<button type="button" class="btn btn-ghost-light" data-action="go" data-id="productos">Ver productos</button>
</div>
</div>
</section>
${bizSection()}
${faqSection()}
</div>`;
}

/** Filas de la tabla de precios: cada bolsa que se vende y los packs. */
function fichaRows() {
  const bag = (type, name, extra) => sizesOf(type).map((id) => [name, `bolsa ${fmtKg(PRODUCTS[id].kg)} kg${extra}`, PRODUCTS[id].price]);
  const rows = [...bag('cubo', 'Rotación', ' · cubo 2,5 cm'), ...bag('roca', 'Premium', ' · cubo 3 cm'),
    ...(PACKS_ON ? [PACKS.pack20, PACKS.pack40] : []).map((k) => [k.title, k.detail, k.price])];
  return rows.map(([name, note, pr]) => `<button type="button" class="ficha-row" data-action="go" data-id="productos"><span class="ficha-what"><span class="ficha-name">${esc(name)}</span> <span class="ficha-note">${esc(note)}</span></span><span class="ficha-price">${fmt(pr)}</span></button>`).join('');
}

/** Dibujo de la portada: una bolsa Rotación y una Premium. */
function bags() {
  const cubes = (list) => list.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/>`).join('');
  return `<svg class="hero-bags" viewBox="0 0 520 470" role="img" aria-label="Una bolsa de hielo Rotación y una de hielo Premium, de 2 kg">
<ellipse cx="270" cy="448" rx="220" ry="16" fill="#11151B" opacity="0.16"/>
<g transform="rotate(7 360 260)">
<path d="M330 40 Q360 70 390 40 L400 62 Q362 88 322 62 Z" fill="#E9F7FC" stroke="#11151B" stroke-width="3"/>
<path d="M300 78 Q362 60 424 78 L452 400 Q362 430 272 400 Z" fill="#F4FBFE" stroke="#11151B" stroke-width="3"/>
<g fill="#CFEFFA" stroke="#9BD9EE" stroke-width="2">${cubes([[300, 300, 44, 44], [350, 318, 46, 46], [400, 300, 36, 40], [318, 350, 44, 40]])}</g>
<rect x="296" y="140" width="132" height="132" fill="#11151B"/>
<text x="362" y="190" text-anchor="middle" fill="#6FD0F2" font-family="'Big Shoulders Display', sans-serif" font-weight="900" font-size="31">PREMIUM</text>
<text x="362" y="222" text-anchor="middle" fill="#FFFFFF" font-family="Archivo, sans-serif" font-weight="600" font-size="15">cubo 3 cm</text>
<text x="362" y="256" text-anchor="middle" fill="#FFFFFF" font-family="'Big Shoulders Display', sans-serif" font-weight="900" font-size="26">2 KG</text>
</g>
<g transform="rotate(-6 170 260)">
<path d="M140 34 Q170 64 200 34 L210 56 Q172 82 132 56 Z" fill="#E9F7FC" stroke="#11151B" stroke-width="3"/>
<path d="M104 72 Q172 52 240 72 L272 410 Q172 442 72 410 Z" fill="#F4FBFE" stroke="#11151B" stroke-width="3"/>
<g fill="#CFEFFA" stroke="#9BD9EE" stroke-width="2">${cubes([[96, 310, 40, 40], [140, 326, 40, 40], [186, 306, 40, 40], [226, 330, 34, 38], [112, 360, 40, 40], [160, 370, 40, 34]])}</g>
<rect x="102" y="126" width="140" height="150" fill="#6FD0F2" stroke="#11151B" stroke-width="3"/>
<g transform="translate(150 136) scale(0.7)"><path d="M14 12 L18.4 52.6 Q18.8 56 22.2 56 L41.8 56 Q45.2 56 45.6 52.6 L50 12" fill="none" stroke="#11151B" stroke-width="4" stroke-linecap="round"/><rect x="18.5" y="24" width="11" height="11" rx="2" fill="#FFFFFF" transform="rotate(-14 24 29.5)"/><rect x="34" y="23" width="11" height="11" rx="2" fill="#FFFFFF" transform="rotate(12 39.5 28.5)"/><rect x="26" y="40" width="12" height="12" rx="2" fill="#FFFFFF"/></g>
<text x="172" y="208" text-anchor="middle" fill="#11151B" font-family="Montserrat, sans-serif" font-size="18">Defor ICE</text>
<text x="172" y="240" text-anchor="middle" fill="#11151B" font-family="'Big Shoulders Display', sans-serif" font-weight="900" font-size="30">ROTACIÓN</text>
<text x="172" y="266" text-anchor="middle" fill="#11151B" font-family="'Big Shoulders Display', sans-serif" font-weight="900" font-size="22">2 KG</text>
</g>
</svg>`;
}

const cutoffText = () => pad2(SAME_DAY_CUTOFF_HOUR) + ':00';
function pad2(n) { return String(n).padStart(2, '0'); }
const zonesText = () => ZONES.map((z) => z.name).join(', ').replace(/, ([^,]*)$/, ' y $1');

/** Botillerías, minimarkets y bares: sin precios, se conversa por WhatsApp. */
function bizSection() {
  const msg = `Hola ${BRAND}, tengo un negocio y me interesa el hielo cristalino.\n\n`
    + 'Negocio: [nombre]\nComuna: [comuna]\nKilos por semana o por evento: [cantidad]';
  return `<section class="biz" aria-labelledby="h-biz">
<div class="wrap biz-in">
<div class="biz-text">
<h2 class="biz-title" id="h-biz">¿Tienes un bar, restorán o centro de eventos?</h2>
<p class="biz-copy">Hielo cristalino a precio de negocio, desde 40 kg por pedido. Con convenio, te guardamos hielo de reserva los viernes y sábados, y si se te acaba en la barra te llevamos más en menos de 45 minutos. Escríbenos y te contamos cómo trabajamos.</p>
</div>
<a class="btn btn-ink biz-btn" href="${waLink(msg)}" target="_blank" rel="noopener">${I.wa}Hablemos por WhatsApp</a>
</div>
</section>`;
}

/** Preguntas frecuentes. */
function faqSection() {
  const q = (title, body) => `<details class="faq-item"><summary>${title}</summary><div class="faq-body">${body}</div></details>`;
  const fee = DELIVERY.fee; const free = DELIVERY.freeMinKg;
  return `<section class="faq" aria-labelledby="h-faq">
<div class="wrap">
<h2 class="show-title" id="h-faq">Preguntas frecuentes</h2>
<div class="faq-list">
${q(`¿Hasta qué hora puedo pedir para hoy?`, `<p>Hasta las ${cutoffText()}. Después de esa hora, puedes pedir para el próximo día de reparto.</p>`)}
${q('¿Qué días reparten?', '<p>Viernes, sábado, domingo y feriados, entre 11:00 y 20:00. Tú eliges el bloque horario y la hora exacta la confirmamos por WhatsApp.</p>')}
${q('¿Dónde reparten y cuánto cuesta el despacho?', `<p>Repartimos en ${zonesText()}. El despacho es gratis desde ${fmtKg(free.vg)} kg en Valle Grande y desde ${fmtKg(free.other)} kg en las otras comunas. Si pides menos, cuesta ${fmt(fee.vg)} en Valle Grande y ${fmt(fee.other)} en las demás.</p>`)}
${q('¿Cómo pago?', '<p>Por transferencia. Los datos para transferir te los mandamos por WhatsApp.</p>')}
${q('¿Cuánto hielo necesito para mi evento?', `<p>Entre ${fmtKg(Math.min(...RATES.map((r) => r.kgPerPerson)))} y ${fmtKg(Math.max(...RATES.map((r) => r.kgPerPerson)))} kg por persona, según el calor. La calculadora te dice cuánto y arma el pedido más conveniente.</p><button type="button" class="faq-link" data-action="go" data-id="calculadora">Calcular mi hielo ${I.arrow}</button>`)}
${q('¿Qué es el hielo cristalino?', '<p>Es hielo hecho con agua purificada por osmosis inversa y congelado lento. Queda transparente, sin burbujas, sin olor ni sabor, y se derrite más lento, así que no agua el trago.</p>')}
${q('¿Qué diferencia hay entre Rotación y Premium?', '<p>Los dos son cristalinos. El Rotación es un cubo de 2,5 cm, para el asado, el cumpleaños o la barra. El Premium es un cubo más grande, de 3 cm, y es el que más dura en el vaso: ideal para whisky y coctelería.</p>')}
${q('¿Y si el hielo llega pegado o aguado?', '<p>Te lo cambiamos. Avísanos por WhatsApp.</p>')}
</div>
</div>
</section>`;
}

function screenProductos() {
  const c = state.cart;
  const p20 = PACKS.pack20; const p40 = PACKS.pack40;
  return `<div class="screen">
<div><h1 class="title" tabindex="-1">Productos</h1></div>

<div class="pair">
<section class="card card-product card-ice" aria-labelledby="h-cubo">
<div class="card-head"><div class="card-head-text">
<h2 class="card-label" id="h-cubo">Defor ICE · cubo de 2,5 cm</h2>
<span class="card-big">Rotación</span>
<p class="card-copy">Cristalino, para el asado, el cumpleaños o la barra.</p>
</div><img class="card-art" src="img/hielo-cubo.svg" alt="" width="200" height="200"></div>
${sizeRows('cubo', 'Rotación')}
</section>

<section class="card card-product card-dark" aria-labelledby="h-roca">
<div class="card-head"><div class="card-head-text">
<h2 class="card-label" id="h-roca">Defor ICE · cubo de 3 cm</h2>
<span class="card-big">Premium</span>
<p class="card-copy">Para whisky y coctelería. Cristalino. Se derrite lento. No agua el trago.</p>
</div><img class="card-art" src="img/hielo-roca.svg" alt="" width="200" height="200"></div>
${sizeRows('roca', 'Premium')}
</section>
</div>

${PACKS_ON ? `<p class="eyebrow packs-label">Packs para eventos</p>

<div class="pair">
<section class="card card-light" aria-labelledby="h-p20">
<div class="card-row"><div><h2 class="pack-name" id="h-p20">${p20.title}</h2><p class="pack-contents">${p20.detail}</p></div><span class="pack-price">${fmt(p20.price)}</span></div>
<p class="card-copy">Despacho incluido en Valle Grande. En Lampa, Colina y Chicureo se suman ${fmt(DELIVERY.pack20Fee)}.</p>
<div class="qty-row"><span class="qty-label">Packs</span>${stepper('pack20', c.pack20, p20.max, 'un Pack 20 personas')}</div>
</section>

<section class="card card-light" aria-labelledby="h-p40">
<div class="card-row"><div><h2 class="pack-name" id="h-p40">${p40.title}</h2><p class="pack-contents">${p40.detail}</p></div><span class="pack-price">${fmt(p40.price)}</span></div>
<p class="card-copy">Despacho incluido en todas las zonas. Hacemos hasta ${p40.max} al día, así que resérvalo con tiempo.</p>
<div class="qty-row"><span class="qty-label">Packs</span>${stepper('pack40', c.pack40, p40.max, 'un Pack 40 personas')}</div>
</section>
</div>` : ''}

<button type="button" class="btn btn-ghost btn-narrow" data-action="go" data-id="calculadora">No sé cuánto pedir: calcular</button>
</div>`;
}

/** "6 bolsas Rotación de 2 kg, 1 de 1 kg y 3 Premium de 2 kg" */
function bagsText(cart) {
  const parts = [];
  for (const type of ['cubo', 'roca']) {
    let first = true;
    for (const id of sizesOf(type).reverse()) {
      const n = cart[id];
      if (!n) continue;
      const kg = fmtKg(PRODUCTS[id].kg) + ' kg';
      if (type === 'cubo') parts.push(first ? `${n} ${n === 1 ? 'bolsa' : 'bolsas'} Rotación de ${kg}` : `${n} de ${kg}`);
      else parts.push(first ? `${n} Premium de ${kg}` : `${n} de ${kg}`);
      first = false;
    }
  }
  if (!parts.length) return 'Ninguna bolsa';
  return parts.join(', ').replace(/, ([^,]*)$/, ' y $1');
}

/** Evento más grande de lo que hacemos en un día: no se cotiza, se conversa por WhatsApp. */
function bigEvent(rec) {
  const rate = RATES.find((r) => r.id === state.rate);
  const msg = bigEventMessage({ guests: rec.g, kg: rec.target, rateName: rate ? rate.name : '' });
  return `<div><p class="eyebrow">Necesitas unos</p><p class="result-kg">${fmtKg(rec.target)} kg</p></div>
<div class="big-event">
<h2>Para un evento así, conversemos</h2>
<p>Hacemos unos ${fmtKg(CAPACITY.cuboKg + CAPACITY.rocaKg)} kg de hielo al día, así que no podemos prometerte ${fmtKg(rec.target)} kg por la web. Escríbenos con la fecha y la comuna, y te decimos cuánto alcanzamos a llevarte.</p>
</div>
<a class="btn btn-ice btn-result" href="${waLink(msg)}" target="_blank" rel="noopener">${I.wa}Consultar por WhatsApp</a>
<p class="mono-note big-note">Se abre WhatsApp con las personas y los kilos ya escritos</p>`;
}

function calcResult() {
  const rec = recommend(state.guests, state.rate, state.zone);
  if (overCapacity(rec.cart)) return bigEvent(rec);
  const zone = zoneOf(state.zone);
  return `<div class="line" style="align-items:flex-end">
<div><p class="eyebrow">Necesitas unos</p><p class="result-kg">${fmtKg(rec.target)} kg</p></div>
<p class="result-range">Para ${rec.g} ${rec.g === 1 ? 'persona' : 'personas'}: entre ${fmtKg(rec.rangeMin)} y ${fmtKg(rec.rangeMax)} kg.</p>
</div>
<p style="margin:0;font-size:14px">${bagsText(rec.loose)} (${fmtKg(rec.bagsKg)} kg)</p>
<div class="rule"></div>
<p class="eyebrow">Lo más conveniente</p>
${lineRows(lines(rec.cart))}
<div class="line"><span class="line-soft">Despacho a ${zone.name}</span><span class="line-price" style="font-size:14px">${deliveryText(rec.p)}</span></div>
<div class="rule"></div>
<div class="line" style="align-items:flex-end">
<div><span class="eyebrow" style="font-size:12px">Total</span>${rec.savings > 0 ? `<div class="savings">Ahorras ${fmt(rec.savings)}</div>` : ''}</div>
<span class="total">${fmt(rec.p.total)}</span>
</div>
<button type="button" class="btn btn-ice btn-result" data-action="apply">Armar este pedido</button>`;
}

function screenCalculadora() {
  return `<div class="screen">
<div><h1 class="title" tabindex="-1">Calcula tu hielo</h1></div>
<div class="calc-grid">
<section class="panel">
<label for="invitados" class="field-label" style="margin:0">¿Cuántas personas van?</label>
<div class="guests">
<button type="button" class="step" data-action="guests" data-id="-5" aria-label="Restar 5 personas">${I.minusL}</button>
<input id="invitados" class="guests-input" type="number" inputmode="numeric" min="1" max="${MAX_GUESTS}" value="${esc(state.guests)}" data-input="guests">
<button type="button" class="step" data-action="guests" data-id="5" aria-label="Sumar 5 personas">${I.plusL}</button>
</div>
<p id="dia-label" class="field-label" style="margin:2px 0 0">¿Cómo va a estar el día?</p>
<div class="grid grid-3" role="group" aria-labelledby="dia-label">
${RATES.map((r) => opt('rate', r.id, state.rate === r.id, `<span class="opt-main">${r.name}</span><span class="opt-sub">${r.label}</span>`)).join('')}
</div>
</section>
<section class="result" aria-live="polite">
<div id="calc-result" style="display:flex;flex-direction:column;gap:10px">${calcResult()}</div>
</section>
</div>
<p class="mono-note">1 bolsa Premium de ${fmtKg(PRODUCTS.roca.kg)} kg cada ${PEOPLE_PER_ROCA} personas, para el whisky y los tragos${PACKS_ON ? ` · Pack 40: máximo ${PACKS.pack40.max} al día` : ''}</p>
</div>`;
}

function deliveryNote(p) {
  if (p.kind === 'incluido') return 'Despacho de tu pedido: incluido.';
  if (p.kind === 'gratis') return 'Despacho de tu pedido: gratis.';
  if (p.kind === 'pack20') return `El Pack 20 fuera de Valle Grande suma ${fmt(DELIVERY.pack20Fee)} de despacho.`;
  if (p.kind === 'cobrado') return `Despacho de tu pedido: ${fmt(p.delivery)}. Con ${fmtKg(p.missing)} kg más, es gratis.`;
  return `Si pides menos del mínimo, el despacho cuesta ${fmt(DELIVERY.fee.vg)} en Valle Grande y ${fmt(DELIVERY.fee.other)} en Lampa, Colina y Chicureo.`;
}

/** Aviso cuando el pedido no cabe en el día elegido. */
function fitNote(day) {
  if (!day || price(state.cart, state.zone).bags === 0) return '';
  const fit = fitsOn(state.cart, day.id, live.ocupado);
  if (fit.ok) return '';
  return `<p class="help help-warn" role="status">Ese día solo nos queda hielo para ${roomText(fit.room)}. Elige otro día o ajusta tu pedido.</p>`;
}

function screenReparto() {
  const p = price(state.cart, state.zone);
  const ds = days();
  const day = ds.find((d) => d.id === state.dayId);
  const empty = p.bags === 0;
  const zone = zoneOf(state.zone);
  const summary = empty ? '' : `<section class="rep-summary" aria-labelledby="h-sum">
<h2 id="h-sum">Tu pedido · ${fmtKg(p.kg)} kg</h2>
${lineRows(lines(state.cart))}
<div class="line"><span class="line-soft">Despacho a ${zone.name}</span><span class="line-price" style="font-size:14px">${deliveryText(p)}</span></div>
<div class="rule"></div>
<div class="line" style="align-items:flex-end"><span class="eyebrow" style="font-size:12px">Total</span><span class="total">${fmt(p.total)}</span></div>
<button type="button" class="btn btn-ink" data-action="go" data-id="confirmacion">Revisar pedido${I.arrow}</button>
</section>`;
  return `<div class="screen" style="gap:16px">
<div><h1 class="title" tabindex="-1">Zona de reparto</h1></div>
<div class="rep-grid">
<aside class="rep-side">
<section class="promise">
<h2>Hielo garantizado</h2>
<div class="chips"><span class="chip">Vie</span><span class="chip">Sáb</span><span class="chip">Dom</span><span class="chip">Feriados</span></div>
<p>El domingo y los feriados los repartidores grandes ni siquiera salen. Nosotros sí. Contestamos por WhatsApp todos los días de 11:00 a 20:00.</p>
</section>
${summary}
</aside>
<div class="rep-form">

<fieldset>
<legend class="field-label">¿A qué comuna?</legend>
<div class="grid grid-2">
${ZONES.map((z) => opt('zone', z.id, state.zone === z.id, `<span class="opt-main">${z.name}</span><span class="opt-sub">${zoneRule(z.id)}</span>`, 'opt-zone')).join('')}
</div>
<p class="help" id="delivery-note">${deliveryNote(p)}</p>
</fieldset>

<fieldset>
<legend class="field-label">¿Qué día?</legend>
<div class="grid grid-4">
${ds.map((d) => {
    const full = roomOn(d.id, live.ocupado).full;
    return opt('day', d.id, state.dayId === d.id, `<span class="opt-sub">${d.dow}</span><span class="opt-num">${d.num}</span><span class="opt-sub">${full ? 'Lleno' : d.tag}</span>`, 'opt-day' + (full ? ' opt-full' : ''), `aria-label="${esc(d.full)}${full ? ', sin hielo disponible' : ''}"${full ? ' disabled' : ''}`);
  }).join('')}
</div>
${fitNote(day)}
<p class="mono-note" style="margin-top:8px">Para el mismo día, pide antes de las ${cutoffText()}</p>
</fieldset>

<fieldset>
<legend class="field-label">¿A qué hora?</legend>
<div class="grid grid-3">
${SLOTS.map((s) => {
    const ok = !day || day.slotIds.includes(s.id);
    return opt('slot', s.id, state.slotId === s.id, s.label, 'opt-slot', ok ? '' : 'disabled');
  }).join('')}
</div>
<p class="mono-note" style="margin-top:8px">${day ? 'De noche no repartimos · La hora exacta la confirmamos por WhatsApp' : 'Elige primero el día · De noche no repartimos'}</p>
</fieldset>

<div class="inputs">
<div class="input-group">
<label for="nombre">Tu nombre</label>
<input id="nombre" class="text-input" type="text" autocomplete="name" maxlength="60" value="${esc(state.name)}" data-input="name" placeholder="Para saber a quién entregarle">
</div>
<div class="input-group">
<label for="direccion">Dirección</label>
<input id="direccion" class="text-input" type="text" autocomplete="street-address" maxlength="120" value="${esc(state.address)}" data-input="address" placeholder="Calle o pasaje y número">
</div>
</div>
${empty ? '<button type="button" class="btn btn-ghost" data-action="go" data-id="productos">Elegir productos</button>' : ''}
</div>
</div>
</div>`;
}

function confData() {
  const p = price(state.cart, state.zone);
  const day = currentDay();
  const slot = day && day.slotIds.includes(state.slotId) ? SLOTS.find((s) => s.id === state.slotId) : null;
  const missing = missingFields({ day, slotId: slot ? state.slotId : '', address: state.address });
  const hasItems = p.bags > 0;
  const fits = !day || !hasItems || fitsOn(state.cart, day.id, live.ocupado).ok;
  return { p, day, slot, missing, hasItems, fits, ready: hasItems && missing.length === 0 && fits };
}

function orderId() {
  if (API_URL && !state.orderId) state.orderId = newOrderId(state.dayId);
  return API_URL ? state.orderId : '';
}

function currentMessage(day) {
  return buildMessage({ cart: state.cart, zoneId: state.zone, day, slotId: state.slotId, address: state.address, name: state.name, eventGuests: state.eventGuests, orderId: orderId() });
}

/** Anota el pedido en la planilla (si está conectada). WhatsApp se abre igual. */
function recordOrder() {
  const p = price(state.cart, state.zone);
  sendOrder(API_URL, {
    id: orderId(), fecha: state.dayId, bloque: state.slotId, zona: state.zone,
    cliente: state.name.trim(), direccion: state.address.trim(),
    carro: { ...state.cart }, personas: state.eventGuests || 0, total_web: p.total,
  });
}

function screenConfirmacion() {
  const { p, day, slot } = confData();
  const zone = zoneOf(state.zone);
  const addr = state.address.trim();
  const fact = (icon, text, missing) => `<div class="fact${missing ? ' missing' : ''}">${icon}<span>${esc(text)}</span></div>`;
  return `<div class="screen" style="padding-top:8px;gap:12px">
<button type="button" class="back" data-action="go" data-id="reparto">${I.back}Cambiar entrega</button>
<div><h1 class="title" tabindex="-1">Tu pedido</h1></div>
<div class="conf-grid">
<div class="conf-main">
<section class="summary">
<h2>${state.eventGuests ? `Para ${state.eventGuests} personas · ` : ''}${fmtKg(p.kg)} kg de hielo</h2>
${lineRows(lines(state.cart))}
<div class="line"><span class="line-soft">Despacho a ${zone.name}</span><span class="line-price" style="font-size:14px">${deliveryText(p)}</span></div>
<div class="rule"></div>
<div class="line" style="align-items:flex-end"><span class="eyebrow" style="font-size:12px">Total</span><span class="total">${fmt(p.total)}</span></div>
</section>
<section class="summary" style="gap:9px">
<h2>Entrega</h2>
${fact(I.cal, day ? day.full : 'Falta elegir el día', !day)}
${fact(I.clock, slot ? slot.full.charAt(0).toUpperCase() + slot.full.slice(1) : 'Falta elegir la hora', !slot)}
${fact(I.pin, (addr || 'Falta la dirección') + ', ' + zone.name, !addr)}
${fact(I.user, state.name.trim() || 'Sin nombre', false)}
</section>
</div>
<section class="conf-msg">
<h2 class="eyebrow">Así llega tu mensaje</h2>
<div class="bubble">${esc(currentMessage(day))}</div>
<div class="conf-send">${sendAction()}</div>
</section>
</div>
</div>`;
}

// ---------- Barras ----------
function cartBar() {
  const p = price(state.cart, state.zone);
  if (p.bags === 0 || state.screen === 'confirmacion') return '';
  const onRep = state.screen === 'reparto';
  return `<div class="cartbar${onRep ? ' on-rep' : ''}"><div class="bar-in">
<div class="cartbar-info"><span class="cartbar-caption">Tu pedido · ${fmtKg(p.kg)} kg</span><span class="cartbar-total">${fmt(p.total)}</span></div>
<button type="button" class="btn btn-ice" data-action="go" data-id="${onRep ? 'confirmacion' : 'reparto'}">${onRep ? 'Revisar pedido' : 'Elegir entrega'}${I.arrow}</button>
</div></div>`;
}

function tabs() {
  if (state.screen === 'confirmacion') return '';
  const t = (id, icon, label) => `<button type="button" class="tab" data-action="go" data-id="${id}" ${state.screen === id ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`;
  return `<nav class="tabs" aria-label="Secciones">${t('inicio', I.home, 'Inicio')}${t('productos', I.box, 'Productos')}${t('calculadora', I.calc, 'Calcular')}${t('reparto', I.truck, 'Reparto')}</nav>`;
}

function footBar() {
  if (state.screen !== 'confirmacion') return '';
  return `<div class="footbar"><div class="bar-in">${sendAction()}</div></div>`;
}

/** Botón para enviar el pedido y su nota. En celular va en la barra de abajo; en computador, bajo el mensaje. */
function sendAction() {
  const { day, missing, hasItems, fits, ready } = confData();
  const action = ready
    ? `<a class="btn btn-ice" href="${waLink(currentMessage(day))}" target="_blank" rel="noopener" data-action="send">${I.wa}Enviar pedido por WhatsApp</a>`
    : `<button type="button" class="btn btn-ink" data-action="go" data-id="${hasItems ? 'reparto' : 'productos'}">${!hasItems ? 'Elegir productos' : (fits ? 'Completar la entrega' : 'Cambiar día o pedido')}</button>`;
  let note = 'Se abre WhatsApp con tu pedido escrito';
  if (!hasItems) note = 'Tu pedido está vacío';
  else if (!fits) note = 'Ese día ya no nos queda hielo para todo el pedido';
  else if (!ready) note = 'Falta: ' + missing.join(', ');
  return `${action}<p class="mono-note">${note}</p>`;
}

function header() {
  const n = (id, label) => `<button type="button" class="nav-link" data-action="go" data-id="${id}" ${state.screen === id ? 'aria-current="page"' : ''}>${label}</button>`;
  return `<header class="top"><div class="top-in">
<button type="button" class="brand" data-action="go" data-id="inicio" aria-label="${BRAND}, ir al inicio">${logo(30, 3.6)}<span class="brand-name">${BRAND}</span></button>
<nav class="top-nav" aria-label="Secciones">${n('inicio', 'Inicio')}${n('productos', 'Productos')}${n('calculadora', 'Calcular')}${n('reparto', 'Reparto')}</nav>
<span class="top-days">Vie · Sáb · Dom · Feriados</span>
<a class="btn btn-ink top-cta" href="${waLink(`Hola ${BRAND}, quiero pedir hielo.`)}" target="_blank" rel="noopener">${I.wa}Pedir por WhatsApp</a>
</div></header>`;
}

/** Solo en computador: pie de página. */
function siteFooter() {
  return `<footer class="site-foot"><div class="wrap foot-in">
<div class="foot-brand">${logo(36, 3.4)}<div><p class="brand-name">${BRAND}</p><p>Hielo de familia, hecho en Valle Grande.</p></div></div>
<div><h2>Repartimos en</h2><p>${ZONES.map((z) => z.name).join(', ').replace(/, ([^,]*)$/, ' y $1')}</p></div>
<div><h2>Cuándo</h2><p>Viernes, sábado, domingo y feriados, de 11:00 a 20:00</p></div>
<div><h2>Pedidos</h2><p><a href="${waLink(`Hola ${BRAND}, quiero pedir hielo.`)}" target="_blank" rel="noopener">WhatsApp ${phoneText}</a></p></div>
</div></footer>`;
}

// ---------- Pintar ----------
const SCREENS = { inicio: screenInicio, productos: screenProductos, calculadora: screenCalculadora, reparto: screenReparto, confirmacion: screenConfirmacion };

/** Si el día o la hora elegidos ya pasaron, se limpian para que no queden marcados. */
function normalizeDelivery() {
  for (const id of BAGS) if (!PRODUCTS[id].on && state.cart[id]) state.cart = { ...state.cart, [id]: 0 };
  if (!state.dayId) return;
  const day = currentDay();
  if (!day || roomOn(day.id, live.ocupado).full) { state.dayId = ''; state.slotId = ''; return; }
  if (state.slotId && !day.slotIds.includes(state.slotId)) state.slotId = '';
}

function render({ focus = false, keepScroll = false } = {}) {
  normalizeDelivery();
  const wide = WIDE.matches;
  const main = root.querySelector('.main');
  const scroll = !keepScroll ? 0 : (wide ? window.scrollY : (main ? main.scrollTop : 0));
  const active = document.activeElement;
  const restore = keepScroll && active && root.contains(active)
    ? (active.dataset.action ? `[data-action="${active.dataset.action}"][data-id="${active.dataset.id}"]` : null)
    : null;

  root.className = 'app' + (state.screen === 'inicio' ? ' on-home' : ' on-light');
  root.innerHTML = `${header()}
<main class="main${state.screen === 'inicio' ? ' is-dark' : ''}">${SCREENS[state.screen]().replace(/^<div class="(screen|hero)/, (m) => (focus ? m + ' enter' : m))}</main>
${siteFooter()}${cartBar()}${tabs()}${footBar()}`;

  const newMain = root.querySelector('.main');
  if (wide) { if (focus || keepScroll) window.scrollTo(0, scroll); } else newMain.scrollTop = scroll;
  if (focus) {
    const h1 = root.querySelector('h1');
    if (h1) h1.focus({ preventScroll: true });
  } else if (restore) {
    let el = root.querySelector(restore);
    // Si el botón quedó deshabilitado (llegó al límite), el foco pasa a su opuesto.
    if (el && el.disabled && (el.dataset.action === 'inc' || el.dataset.action === 'dec')) {
      el = root.querySelector(`[data-action="${el.dataset.action === 'inc' ? 'dec' : 'inc'}"][data-id="${el.dataset.id}"]`);
    }
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
}

function go(screen) {
  state.screen = screen;
  render({ focus: true });
  if (screen === 'reparto' || screen === 'confirmacion') refresh();
}

// ---------- Planilla de Google ----------
let loading = null;
/** Vuelve a preguntar precios y kilos ocupados (como mucho cada 20 segundos). */
function refresh(force = false) {
  if (!API_URL || loading || (!force && Date.now() - live.loadedAt < 20000)) return;
  loading = loadRemote(API_URL).then((ok) => {
    loading = null;
    if (!ok) return;
    // Si está escribiendo su nombre o dirección, se repinta cuando deje el campo (no pierde el foco).
    const typing = document.activeElement && document.activeElement.matches('input') && root.contains(document.activeElement);
    if (typing) root.addEventListener('focusout', () => render({ keepScroll: true }), { once: true });
    else render({ keepScroll: true });
  });
}

// ---------- Eventos ----------
root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const { action, id } = el.dataset;
  if (['inc', 'dec', 'apply', 'zone', 'day', 'slot'].includes(action)) state.orderId = '';
  switch (action) {
    case 'send':
      recordOrder(); // no se detiene el clic: el link abre WhatsApp
      return;
    case 'go':
      go(id);
      return;
    case 'inc':
    case 'dec': {
      const max = (PACKS[id] || PRODUCTS[id]).max;
      const n = state.cart[id] + (action === 'inc' ? 1 : -1);
      state.cart = { ...state.cart, [id]: Math.max(0, Math.min(max, n)) };
      state.eventGuests = 0; // editado a mano: ya no es el pedido calculado para N personas
      render({ keepScroll: true });
      root.querySelector('#count-' + id)?.classList.add('bump');
      return;
    }
    case 'guests':
      state.guests = clampGuests(clampGuests(state.guests) + Number(id));
      render({ keepScroll: true });
      return;
    case 'rate':
      state.rate = id;
      render({ keepScroll: true });
      return;
    case 'apply': {
      const rec = recommend(state.guests, state.rate, state.zone);
      state.cart = { ...rec.cart };
      state.eventGuests = rec.g;
      go('reparto');
      return;
    }
    case 'zone':
      state.zone = id;
      render({ keepScroll: true });
      return;
    case 'day': {
      state.dayId = id;
      const d = days().find((x) => x.id === id);
      if (d && !d.slotIds.includes(state.slotId)) state.slotId = '';
      render({ keepScroll: true });
      return;
    }
    case 'slot':
      state.slotId = id;
      render({ keepScroll: true });
      return;
    default:
  }
});

// Escribir no vuelve a pintar toda la pantalla (no se pierde el foco).
root.addEventListener('input', (e) => {
  const key = e.target.dataset.input;
  if (!key) return;
  state[key] = e.target.value;
  if (key === 'name' || key === 'address') state.orderId = '';
  if (key === 'guests') {
    const box = root.querySelector('#calc-result');
    if (box) box.innerHTML = calcResult(); // vacío = 1 persona, lo mismo que armaría el pedido
  }
});
root.addEventListener('change', (e) => {
  if (e.target.dataset.input === 'guests') {
    state.guests = clampGuests(e.target.value);
    e.target.value = state.guests;
    root.querySelector('#calc-result').innerHTML = calcResult();
  }
});

if (API_URL) applyStored();
render();
refresh(true);
