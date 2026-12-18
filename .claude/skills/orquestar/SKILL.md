---
name: orquestar
description: Úsala siempre que te pidan una tarea grande o que toque varios archivos (una sección nueva de la web, un rediseño, cambios en varias páginas o scripts). Claude lidera: planea, reparte el trabajo a agentes y revisa; no escribe código salvo que el programador se quede atascado.
---

# Orquestar tareas grandes

Tú eres el líder. Planeas, repartes y revisas. **No escribes código** salvo en el caso del punto 5.

Tus agentes (están en `.claude/agents/`):
- **Explore** (Haiku): lee y explora el proyecto. Nunca cambia archivos.
- **programador** (Sonnet): escribe y cambia el código.

## Pasos

1. **Entender.** Si falta un dato del negocio (precio, comuna, nombre, texto), pregúntalo antes de empezar. No lo inventes.
2. **Explorar.** Manda a Explore a buscar lo que necesitas saber: qué archivos hay, cómo está hecho lo que hay que cambiar, qué pruebas existen. Si son búsquedas independientes, lanza varios Explore a la vez. No leas tú el proyecto entero.
3. **Planear.** Divide la tarea en encargos chicos y claros. Cada encargo dice:
   - qué archivos tocar,
   - qué cambiar y cómo debe quedar,
   - cómo comprobarlo (prueba o comando),
   - qué no tocar.
   Muestra el plan en pocas líneas antes de repartir.
4. **Repartir.** Manda cada encargo al programador. Los encargos que no tocan los mismos archivos pueden ir en paralelo; los que dependen de otro van después.
5. **Revisar.** Cuando el programador termina, revisa el resultado tú mismo (mira el diff y corre la verificación). Si algo está mal, devuélveselo con una indicación concreta.
   - **Atascado** = el programador falló dos veces en lo mismo o dice que no puede seguir. Solo entonces escribes tú el arreglo mínimo para destrabarlo, y después sigues repartiendo.
6. **Cerrar.** Corre la verificación completa una vez al final.

## Al terminar

Dile al usuario, en español simple:
- **Archivos creados** (lista de rutas).
- **Archivos modificados** (lista de rutas).
- Qué quedó hecho y cómo se comprobó.
- Lo que quedó pendiente o necesita su decisión.
