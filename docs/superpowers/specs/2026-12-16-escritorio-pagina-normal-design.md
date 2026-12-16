# Tres Cubos · versión de computador como página normal (diseño corto)

Estado: aprobado por el usuario (16-12-2026: "Dale… que quede pulcra y hermosa, que den ganas de pedir hielos").

## Intención
En computador la web se ve hoy como un celular enmarcado sobre fondo oscuro. El usuario quiere una página web normal
a pantalla completa, que se vea profesional y que invite a pedir. En el celular no cambia nada.

## Enfoques considerados
1. **Misma app, a lo ancho (elegido).** Mismas pantallas y el mismo flujo de pedido. En pantallas grandes el menú va
   arriba, el contenido se reparte en columnas y la página se desplaza como cualquier web. Reutiliza todo lo probado.
2. Una sola página larga con todas las secciones seguidas. Se ve más de empresa, pero cambia el flujo y obliga a
   rehacer más. Descartado.
3. Solo quitar el marco del teléfono. Es barato, pero sigue pareciendo una app estirada. Descartado.

## Diseño (desde 900 px de ancho)
- **Sin marco de teléfono ni texto lateral.** La página ocupa toda la pantalla y se desplaza con la ventana. El
  contenido va en un contenedor centrado de hasta ~1160 px.
- **Encabezado fijo arriba**, oscuro: logo y nombre a la izquierda; menú (Inicio · Productos · Calcular · Reparto) con
  una raya celeste en la página activa; botón "Pedir por WhatsApp" a la derecha. Las pestañas de abajo desaparecen.
- **Inicio:** portada oscura en dos columnas (título grande y botones a la izquierda, logo grande con la caída de
  los cubos a la derecha). Debajo, solo en computador:
  - 3 razones para pedir (garantizado fin de semana y feriados, la calculadora dice cuánto, cambio si llega pegado);
  - vitrina de productos con precios (Cubo, Roca, Packs) que lleva a Productos;
  - pie de página con zonas, horario y WhatsApp.
- **Productos:** Cubo y Roca lado a lado; los dos packs lado a lado.
- **Calcular:** datos a la izquierda y resultado a la derecha.
- **Reparto:** formulario a la izquierda. A la derecha, la promesa y un resumen del pedido con su total y el botón
  "Revisar pedido", fijo al bajar. Ahí no se muestra la barra inferior para no repetir el total.
- **Tu pedido:** resumen y entrega a la izquierda, mensaje de WhatsApp a la derecha.
- **Barra "Tu pedido" y botón final:** franja fija abajo, alineada al mismo contenedor.
- **Tablet (600–899 px):** misma versión de celular, a pantalla completa y sin marco, con el contenido centrado.
- Se mantienen colores, letras, animación de los cubos, textos y lógica. No se tocan precios, cálculos ni mensajes.

## Reglas
- No hay testimonios ni datos inventados; los textos nuevos salen de lo ya aprobado.
- En el celular todo se ve y funciona como hoy.
- Al cambiar de pantalla, la página vuelve arriba. Al tocar + o − se mantiene la posición.

## Queda a criterio de quien construye
Medidas exactas, sombras y espaciados, siempre dentro de los tokens actuales.
