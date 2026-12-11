@AGENTS.md

## Solo para Claude Code

Este archivo no lleva reglas del proyecto: todas están en `AGENTS.md`. Aquí va solo lo propio de esta herramienta.

- Las guías de `.claude/rules/` se cargan solas al leer o editar un archivo de esa área. Se pierden al compactar la conversación: vuelve a leer la guía del área que estás tocando.
- Los subagentes reciben este archivo, pero no la conversación ni las guías cargadas por ruta.
