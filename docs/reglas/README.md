# Reglas oficiales de Kill Team para TeamKill

Referencia única de reglas para la app y para cualquier agente que trabaje en ella. Edición de Kill Team de 2024 ("3.ª edición") con las erratas publicadas hasta el 2 de diciembre de 2026 y Approved Ops 2026. Corte: 23 de diciembre de 2026.

## Qué hay aquí

| Archivo | Para qué |
|---|---|
| [FUENTES.md](FUENTES.md) | Documentos oficiales usados, versión, fecha y enlace; jerarquía de fuentes; lista de equipos competitivos. |
| [reglas-generales.md](reglas-generales.md) | Reglas básicas por tema: dados, fases, órdenes, acciones, disparo, combate, daño, ardides, reglas de arma, terreno, Volkus, Close Quarters, equipo universal, misión y PV. |
| [discrepancias.md](discrepancias.md) | Nota de Emil punto por punto, fallos de partida, motor de la app y datos de equipos contra la regla oficial. |
| [equipos/INDICE.md](equipos/INDICE.md) | 50 equipos: 28 competitivos (Classified) y los 22 que ya no lo son pero están en la app. |
| `equipos/<slug>.json` | Datos importables: selección, reglas de facción, 8 ardides, 4 de equipo, fichas con atributos, armas y habilidades. |
| `equipos/<slug>.md` | Lo mismo para leer. |
| [graphify-out/](graphify-out/GRAPH_REPORT.md) | Grafo de graphify para consultar por partes (`graphify query/explain/section --graph docs/reglas/graphify-out/graph.json`). Cómo se construye: [graphify-scripts/LEEME.md](graphify-scripts/LEEME.md). |
| [grafo/](grafo/README.md) | Grafo de conceptos: notas estilo Obsidian con `[[enlaces]]` y `grafo.json` con nodos y aristas. |
| [CLAUDE-reglas.md](CLAUDE-reglas.md) | Bloque para pegar en `CLAUDE.md` / `AGENTS.md`. |

## Cómo se usa

1. Ante cualquier duda de reglas, esta carpeta manda sobre lo que diga el código, los prompts viejos del repo o la memoria de un agente.
2. Si algo no está aquí o está marcado como `inferido` / `apoyo`, se confirma en el documento oficial citado (o en Kill Team: The App) antes de programarlo, y se actualiza esta carpeta con la fuente.
3. Cuando Games Workshop publique una errata nueva, se actualiza `FUENTES.md`, la sección afectada y la ficha del equipo, con fecha.

## Derechos de autor

Todo está escrito con redacción propia y resumida. Los atributos y perfiles van como datos. No se copian los PDF ni el texto de Games Workshop: para el texto exacto, abre el enlace oficial citado.
