# Diseño: página web de Tres Cubos

Fecha: 2026-12-15 · Estado: borrador, esperando aprobación

## Intención
Tres Cubos es la fábrica familiar de hielo de Jorge Sánchez en Valle Grande (Lampa/Colina).
La página existe para que un cliente, casi siempre desde el celular y llegando desde WhatsApp,
pueda **calcular cuánto hielo necesita, armar su pedido y mandarlo por WhatsApp ya escrito**,
sin que Jorge tenga que responder preguntas una por una. Promesa: hielo garantizado viernes,
sábado, domingo y feriados.

## Objetivos
- Reproducir el prototipo aprobado de Claude Design (5 pantallas: Inicio, Productos,
  Calculadora, Zona y horarios, Confirmación) con su mismo aspecto y comportamiento.
- Que el pedido llegue al WhatsApp +56 9 9872 7343 con productos, total, día, hora,
  comuna, dirección y nombre.
- Que precios, packs, zonas, horarios y feriados se cambien editando **un solo archivo**.
- Publicable gratis como sitio estático.

## No objetivos
- Pagos en línea, base de datos de pedidos, cuentas de usuario, panel de administración.
- Control de stock real (el límite de 3 Pack 40 por pedido es solo una regla de la interfaz).

## Anti-objetivos (sería un fracaso aunque funcione)
- Un cálculo de precio o despacho distinto al del prototipo (el cliente ve un total y Jorge cobra otro).
- Mostrar fechas pasadas o un horario de hoy que ya pasó.
- Que se vea roto o ilegible en un celular.

## Restricciones
- Sin servidor: HTML, CSS y JavaScript que corren en el navegador.
- Sin paso de compilación ni dependencias para usar el sitio (se abre `index.html` y funciona).
- Pruebas con el runner incluido en Node (`node --test`), sin instalar nada.
- Fuentes: Archivo, IBM Plex Mono y Montserrat desde Google Fonts (como el prototipo).

## Enfoques considerados
| Enfoque | Qué implica | Resultado |
|---|---|---|
| **A. Sitio estático HTML + JS** | Una página, lógica en módulos JS, configuración en un archivo | **Elegido**: hace lo que hace el prototipo, gratis, nada que mantener. |
| B. Estático + Google Sheets | Además guarda cada pedido en una planilla | Descartado por ahora; se puede agregar después sin rehacer A. |
| C. App completa (Next.js + BD + admin) | Pedidos, clientes, stock | Descartado: excesivo para ~50 bolsas al día. |

## Decisiones del usuario
- Enfoque A.
- Usar los valores del prototipo tal cual (precios, packs, reglas de despacho, bloques
  horarios, 1 Roca cada 15 personas, domingo incluido).

## Comportamiento (copiado del prototipo)
**Productos y precios**
- Cubo 2 kg $1.990 · Roca 1,5 kg $2.990 (gourmet).
- Pack 20 personas: 8 cubo + 2 Roca, $19.700. Pack 40 personas: 12 cubo + 3 Roca, $29.900.
- Máximos por pedido en los botones +/−: Pack 40: 3, Pack 20: 6, cubo: 60, Roca: 30.

**Despacho**
- Con Pack 40 en el pedido: incluido en todas las zonas.
- Si no hay Pack 40 y hay Pack 20: incluido en Valle Grande; $1.500 en Lampa, Colina y Chicureo.
- Solo bolsas sueltas: gratis desde 5 bolsas en Valle Grande y desde 8 en las otras zonas;
  bajo ese mínimo cuesta $2.500 (Valle Grande) o $3.000 (otras), y se dice cuántas bolsas faltan.

**Calculadora**
- kg por persona: Fresco 0,5 · Normal 0,75 · Calor 1. Invitados 1–300, botones de ±5.
- Roca = redondear(invitados / 15). Cubo = techo((kg objetivo − Roca × 1,5) / 2), mínimo 0.
- Busca la combinación más barata probando 0–3 Pack 40 y 0–6 Pack 20 más bolsas sueltas
  (en empate, la de menos bolsas) y muestra el ahorro frente a comprar todo suelto.
- "Armar este pedido" reemplaza el carrito con esa combinación y va a Zona y horarios.

**Zona y horarios**
- Comunas: Valle Grande, Lampa, Colina, Chicureo. Bloques: 11:00–14:00, 14:00–17:00, 17:00–20:00.
- Campos: nombre (opcional), dirección (obligatoria). Faltan día, hora o dirección → no se
  puede enviar y se dice qué falta.

**Confirmación y WhatsApp**
- Resumen, datos de entrega y vista previa del mensaje; botón abre
  `https://wa.me/56998727343?text=<mensaje>` con el mismo texto que el prototipo.
- El botón "Pedir por WhatsApp" del inicio abre el chat con "Hola Tres Cubos, quiero pedir hielo."

**Navegación**
- Barra inferior con 4 pestañas (Inicio, Productos, Calcular, Reparto), oculta en Confirmación.
- Barra de carrito sobre las pestañas cuando hay productos (kg y total, botón
  "Elegir entrega" / "Revisar pedido").

## Cambios respecto al prototipo (decisiones del constructor)
- **Fechas reales**: en vez de 18/19/20/25 fijos, se muestran las próximas 4 fechas que sean
  viernes, sábado, domingo o feriado, empezando hoy. Para hoy solo se ofrecen bloques cuya
  hora de inicio no haya pasado; si no queda ninguno, hoy no aparece. Feriados de Chile en
  la configuración (2026–2027), con nota para revisarlos cada año.
- **Computador**: la app se muestra como una columna de ancho de celular centrada, sobre
  el fondo oscuro de la marca. En celular ocupa toda la pantalla.
- Se quita el modo "recorrido de demostración" del prototipo (props de la vista del lienzo).
- Etiquetas `<title>`, descripción y vista previa para cuando se comparte el link por WhatsApp.

## Lo que queda al constructor
- Estructura de archivos, nombres y cómo separar lógica (precios, calculadora, fechas,
  mensaje) de la interfaz, con la lógica cubierta por pruebas.
- Publicación (GitHub Pages o Netlify) se decide al final.
