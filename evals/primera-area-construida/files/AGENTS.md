# Turnero: reglas para agentes

Fuente única de reglas para cualquier agente que trabaje en este repo. `CLAUDE.md` importa este archivo y no repite nada. Aquí va solo lo que aplica a toda tarea; lo que pertenece a un área está en su guía (tabla al final). Lo vigila `node scripts/check-harness.mjs`.

## Qué es Turnero

- Una API para que consultorios pequeños den turnos por WhatsApp.
- **No es:** una historia clínica ni un sistema de facturación.
- Detalle: `docs/specs/product.md` y `docs/specs/architecture.md`.

## Siempre

- **Canario:** cada respuesta al owner, avisos de avance incluidos, empieza con la palabra «Vale» y sigue normal. Una respuesta que no empiece así indica que el agente perdió instrucciones: hay que compactar o abrir una sesión nueva.
- **Idioma:** español neutro en todo el contenido del repo (UI, comentarios, docs) y en las respuestas.
- **No se inventa nada.** Lo que nadie decidió se escribe «Por decidir», y lo que se dedujo del código se marca «(inferido)» hasta que el owner lo confirme. Ni un spec ni una guía se rellenan con suposiciones.
- **Respuestas cortas:** lo pedido, qué cambió, si se validó y qué falta.
- **Rutas relativas a la raíz del repo**, nunca absolutas.
- **El cambio más chico que resuelve el pedido completo.** Si ves una mejora mayor, menciónala aparte.
- **Si el pedido es ambiguo** y una mala lectura haría perder trabajo, haz una pregunta corta antes de cambiar nada.
- **Decisiones para el owner:** como mucho cinco, en lenguaje llano y cada una con tu recomendación.
- **Sesión larga:** tras 3 rondas de correcciones sobre la misma entrega, avisa y propón seguir en una sesión nueva con una nota de traspaso.

## Comandos

- **Validar el repo:** Por decidir: todavía no hay nada que validar. Debe pasar antes de entregar cualquier cambio, cuando exista.
- **Validar el harness:** `node scripts/check-harness.mjs`.
- **«Pasa» significa** una corrida completa del comando sobre el último commit; la entrega cita el comando y su código de salida. Varias corridas parciales no cuentan, y un paso que falla debe hacer fallar todo el comando.
- **Fricción del entorno:** ninguna registrada.

## Entornos

- **Local:** el único entorno por ahora.
- **Producción:** Por decidir (el owner aún no sabe dónde irá).

## Git y entrega

- **Push y deploy solo con el OK escrito del owner.** PR y merge: Por decidir; hasta entonces, tampoco sin pedido explícito del owner.
- Nada destructivo (`reset --hard`, `push --force`, `clean`, borrar ramas) sin confirmación explícita.
- Un commit por cambio, con mensaje claro.

## Secretos

- Nunca en el repo ni en las respuestas. No leas ni imprimas archivos `.env*` ni carpetas de credenciales salvo que la tarea lo exija.

## Cómo trabajar

- **Antes de diseñar** un cambio que altere cómo funciona un área, lee su spec, no solo su guía.
- **Subagentes:** no reciben la conversación ni las guías cargadas por ruta. El brief lleva el objetivo, los archivos, lo ya descartado y, pegado, el texto de la guía del área.
- **Servicios externos:** antes de diseñar sobre una capacidad de un proveedor (por ejemplo WhatsApp), confírmala con una llamada real mínima. Una prueba que simula al proveedor no demuestra que el proveedor lo haga. Si no se pudo confirmar, la entrega lo dice como «supuesto sin verificar».
- **Revisión:** sobre el cambio final, tras las correcciones, con un esfuerzo acorde al riesgo. Un hallazgo cuenta cuando trae una prueba que falla o una reproducción.
- **Los fallos vienen en familias:** ante un fallo, busca los casos vecinos del mismo defecto y ciérralos en la misma ronda.
- **Pruebas y QA** solo borran lo que ellas mismas crearon.

## Cómo crece este harness

- **Área nueva:** el cambio que construye un área por primera vez crea también su guía en `.claude/rules/`, su spec en `docs/specs/` y su fila en la tabla de abajo.
- **Spec:** dice cómo funciona el área hoy. El cambio que altera el comportamiento actualiza el spec. Sin historia: ni fechas ni «antes era».
- **Decisión tomada:** reemplaza su «Por decidir» en el mismo cambio. Un spec pasa a `status: current` cuando no queda nada por decidir ni inferido.
- **Invariante que costó un fallo:** sube a la guía del área, en una línea. Solo en el spec, nadie lo lee a tiempo.
- **Fricción del entorno que costó una ronda:** se anota en «Comandos».
- Una regla vive en un solo lugar: aquí si aplica a toda tarea, en la guía si es de un área.

## Guías por área

Si tocas un área, lee su guía **antes de editar**; si cambias su comportamiento, lee también su spec.

| Si tocas | Lee la guía | Detalle |
|---|---|---|

## Documentación

- `docs/specs/<área>.md`: cómo funciona cada área hoy.
- `docs/pending/`: lo que queda por hacer, un archivo por pendiente.
