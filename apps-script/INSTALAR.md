# Cómo dejar conectada la planilla de Google (una sola vez, ~15 minutos)

Lo hace el dueño de la cuenta de Google donde va a vivir la planilla. Se necesita el archivo
`tres-cubos-operacion.xlsx` (está en la carpeta del negocio, en `05-herramientas/planilla-google/`)
y el archivo `Codigo.gs` de esta misma carpeta.

## 1. Subir la planilla

1. Entra a [drive.google.com](https://drive.google.com) con la cuenta del negocio.
2. **Nuevo → Subir archivo** y elige `tres-cubos-operacion.xlsx`.
3. Ábrela con doble clic y luego **Archivo → Guardar como Hojas de cálculo de Google**.
   Se abre una copia nueva: esa es la que se usa. Puedes borrar el `.xlsx` subido.
4. Cámbiale el nombre (arriba a la izquierda) a **Tres Cubos – Operación**.
5. **Archivo → Configuración**: Configuración regional **Chile** y Zona horaria
   **(GMT-03:00) Santiago**. Guardar.
6. Revisa la pestaña **Próximos días**: debe mostrar las fechas desde hoy y "hay hielo" en los
   viernes, sábados y domingos.

## 2. Pegar el programa

1. En la planilla: **Extensiones → Apps Script**. Se abre otra pestaña.
2. Arriba a la izquierda cambia "Proyecto sin título" por **Tres Cubos**.
3. Borra todo lo que aparece en el archivo `Código.gs` y pega el contenido completo de
   `Codigo.gs`. Guarda con el ícono del disquete.
4. En el engranaje (**Configuración del proyecto**), elige Zona horaria **America/Santiago**.

## 3. Probar y dar permiso

1. Vuelve al editor (ícono `< >`). En la barra de arriba elige la función **probar** y aprieta
   **Ejecutar**.
2. Google pide permiso. Elige tu cuenta. Si dice "Google no verificó esta app", aprieta
   **Configuración avanzada → Ir a Tres Cubos (no seguro)**. Es tu propio programa: el aviso
   sale porque no es una app publicada. Aprieta **Permitir**.
3. Abajo, en el registro, deben aparecer los precios (por ejemplo `"precio_cubo": 1990`).

## 4. Publicarlo para la web

1. **Implementar → Nueva implementación**.
2. En el engranaje de "Seleccionar tipo", elige **Aplicación web**.
3. Descripción: `v1`. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**.
4. **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
5. Esa URL va en `src/config.js`, en `API_URL`. Si se la pasas a Claude, la deja puesta y
   publicada.

"Cualquier persona" es necesario para que la web pueda leer precios y anotar pedidos. El
programa solo entrega precios, feriados y kilos por día; nunca nombres, teléfonos ni direcciones.
La planilla en sí sigue privada.

## 5. Compartir con Jorge

1. En la planilla: **Compartir**, escribe el correo de Jorge y déjalo como **Editor**.
2. En su celular, Jorge instala la app **Google Sheets** y abre la planilla desde ahí.

## 6. Aviso diario (opcional)

1. En la hoja **Precios**, escribe el correo en "Correo que recibe el aviso diario".
2. En Apps Script elige la función **instalarAviso** y aprieta **Ejecutar**.
   Desde ahí, todos los días a las 10:00 llega un correo si hay pedidos de la web que llevan
   más de 12 horas "por confirmar".

## Si algún día se cambia el programa

Pega el código nuevo, guarda, y luego **Implementar → Administrar implementaciones → lápiz →
Versión: Nueva versión → Implementar**. La URL `/exec` no cambia, así que la web no hay que tocarla.

## Si algo falla

- La web no muestra "Lleno" ni los precios nuevos: abre la URL `/exec` en el navegador. Debe
  mostrar un texto que empieza con `{"ok":true`. Si muestra un error, revisa que las pestañas se
  llamen **Precios**, **Pedidos** y **Feriados** y que la columna C de Precios no se haya tocado.
- Si la planilla falla, la web sigue funcionando con los precios guardados en su código y deja
  pedir por WhatsApp igual, solo que sin revisar el tope del día.
