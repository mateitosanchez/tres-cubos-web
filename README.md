# Tres Cubos · página web

Página para celular donde el cliente calcula cuánto hielo necesita, arma su pedido y lo
envía por WhatsApp ya escrito al +56 9 9872 7343.

## Cambiar precios, zonas, horarios o feriados

Todo está en **un solo archivo: `src/config.js`**. Ábrelo con cualquier editor de texto.

| Quieres cambiar… | Busca en `src/config.js` |
|---|---|
| El número de WhatsApp | `WHATSAPP` (código país + número, sin + ni espacios) |
| Precio de la bolsa de cubo o Roca | `PRODUCTS` → `price` |
| Precio o contenido de los packs | `PACKS` |
| Comunas de reparto | `ZONES` |
| Costo del despacho y mínimos para despacho gratis | `DELIVERY` |
| Kilos por persona de la calculadora | `RATES` |
| Bloques de entrega | `SLOTS` |
| Feriados (revisar cada año en feriados.cl) | `HOLIDAYS` |

Los montos van sin puntos: `1990`, no `1.990`.

Después de cambiar algo, corre las pruebas (abajo). Si cambiaste un precio, algunas
pruebas van a fallar a propósito porque revisan los precios actuales: actualiza el número
en la prueba que falle.

## Ver la página en tu computador

Los navegadores no abren este tipo de página con doble clic. En la carpeta del proyecto:

```bash
python3 -m http.server 8000
```

y abre `http://localhost:8000` en el navegador.

## Pruebas

```bash
npm test
```

Revisa precios, despacho, calculadora, fechas y el mensaje de WhatsApp (21 pruebas).

```bash
node scripts/smoke.mjs
```

Recorre la página en un navegador real (pedido de un asado de 40 personas) y guarda
capturas en `screenshots/`.

## Publicar

Es una página estática: no necesita servidor ni base de datos.

- **Netlify (lo más simple):** entra a app.netlify.com/drop y arrastra la carpeta del proyecto.
- **GitHub Pages:** sube el proyecto a un repositorio, y en Settings → Pages elige la rama
  `main` y la carpeta raíz.

Cuando cambies `styles.css` o `src/app.js`, sube el número `?v=` en las dos líneas de `index.html`
(por ejemplo, de `?v=2` a `?v=3`). Así los navegadores cargan la versión nueva y no una guardada.

La web está publicada con GitHub Pages en **https://mateitosanchez.github.io/tres-cubos-web/**.
Cada cambio que se sube a la rama `main` se publica solo en uno o dos minutos.

Si algún día se cambia la dirección (por ejemplo, a un dominio propio como `trescubos.cl`),
hay que actualizar en `index.html` las líneas `og:url` y `og:image` con la dirección nueva,
para que WhatsApp muestre la imagen al compartir el link.

## Archivos

- `index.html`, `styles.css`: la página y su diseño.
- `src/app.js`: pantallas y botones.
- `src/config.js`: datos del negocio.
- `src/pricing.js`, `calculator.js`, `dates.js`, `message.js`: cálculos (con pruebas en `tests/`).
- `og.png`: imagen al compartir el link (se regenera con `node scripts/og.mjs`).
- `design/prototipo.dc.html`: el prototipo original de Claude Design.
