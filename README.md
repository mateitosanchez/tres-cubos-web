# Tres Cubos · página web

Página para celular donde el cliente calcula cuánto hielo necesita, arma su pedido y lo
envía por WhatsApp ya escrito al +56 9 9872 7343.

## Planilla de Google (precios y pedidos)

Desde diciembre de 2026 la web se conecta a la planilla de Google **"Tres Cubos – Operación"**:

- Toma de la hoja **Precios** los precios, packs, despacho, tope diario y reglas de la calculadora,
  y de la hoja **Feriados** los feriados. Si cambias un precio en la planilla, la web lo muestra en
  un minuto o menos, sin tocar el código.
- Vende bolsas de 1 y 2 kg de cada hielo. Las de 1 kg se muestran solo si la hoja **Precios** trae
  su precio (`precio_cubo1`, `precio_roca1`), y el despacho gratis se cuenta en kilos
  (`gratis_desde_vg_kg`, `gratis_desde_otras_kg`).
- Sabe cuántos kilos hay pedidos cada día. Un día sin hielo aparece como **Lleno** y no se puede
  elegir; si el pedido no cabe entero, la web avisa cuántas bolsas quedan y no deja enviarlo.
- Cada pedido enviado desde la web queda anotado solo en la hoja **Pedidos** como "por confirmar",
  con el mismo número (N° TC-…) que va en el mensaje de WhatsApp.

La conexión es la dirección `API_URL` de `src/config.js`. El programa que corre en la planilla está
en `apps-script/Codigo.gs`, y los pasos para instalarlo en `apps-script/INSTALAR.md`.
Si `API_URL` está vacía, o la planilla no responde, la web funciona igual que antes con los datos
de `src/config.js` (sin revisar el tope del día).

## Cambiar precios, zonas, horarios o feriados

Con la planilla conectada, los precios, packs, despacho, kilos por persona y feriados se cambian
**en la planilla**. Lo de abajo es el respaldo que usa la web si la planilla no responde, más lo que
solo está en el código (zonas, bloques de entrega, WhatsApp).

Todo está en **un solo archivo: `src/config.js`**. Ábrelo con cualquier editor de texto.

| Quieres cambiar… | Busca en `src/config.js` |
|---|---|
| El número de WhatsApp | `WHATSAPP` (código país + número, sin + ni espacios) |
| Precio de las bolsas de cubo o Roca (`cubo`/`roca` = 2 kg, `cubo1`/`roca1` = 1 kg) | `PRODUCTS` → `price` |
| Precio o contenido de los packs | `PACKS` |
| Comunas de reparto | `ZONES` |
| Costo del despacho y kilos desde los que es gratis | `DELIVERY` (`freeMinKg`) |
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

Revisa precios, despacho, calculadora, fechas, el mensaje de WhatsApp, el tope diario, la conexión
con la planilla y el programa de la planilla con una planilla de prueba (50 pruebas).

```bash
node scripts/smoke.mjs
```

Recorre la página en un navegador real (pedido de un asado de 40 personas, y un pedido con la
planilla conectada y un día lleno) y guarda capturas en `screenshots/`.

## Publicar

Es una página estática: no necesita servidor. Los datos viven en la planilla de Google.

- **Netlify (lo más simple):** entra a app.netlify.com/drop y arrastra la carpeta del proyecto.
- **GitHub Pages:** sube el proyecto a un repositorio, y en Settings → Pages elige la rama
  `main` y la carpeta raíz.

Cuando cambies `styles.css` o `src/app.js`, sube el número `?v=` en las dos líneas de `index.html`
(por ejemplo, de `?v=2` a `?v=3`). Así los navegadores cargan la versión nueva y no una guardada.

La web está publicada con GitHub Pages en **https://trescubos.github.io/**.
Cada cambio que se sube a la rama `main` se publica solo en uno o dos minutos.

Si algún día se cambia la dirección (por ejemplo, a un dominio propio como `trescubos.cl`),
hay que actualizar en `index.html` las líneas `og:url` y `og:image` con la dirección nueva,
para que WhatsApp muestre la imagen al compartir el link.

## Archivos

- `index.html`, `styles.css`: la página y su diseño.
- `src/app.js`: pantallas y botones.
- `src/config.js`: datos del negocio.
- `src/pricing.js`, `calculator.js`, `dates.js`, `message.js`, `capacity.js`: cálculos (con pruebas en `tests/`).
- `src/remote.js`: conexión con la planilla de Google.
- `apps-script/`: el programa de la planilla y cómo instalarlo.
- `og.png`: imagen al compartir el link (se regenera con `node scripts/og.mjs`).
- `design/prototipo.dc.html`: el prototipo original de Claude Design.
