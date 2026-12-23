<!-- Pegar este bloque en CLAUDE.md (y en AGENTS.md si se usa). -->

## Reglas de Kill Team: fuente de verdad

- Las reglas del juego están en `docs/reglas/`. Esa carpeta es la ley de este repo: manda sobre el código actual, los prompts antiguos (`PROMPT*.md`, `TWEAK*.md`), `src/lib/officialRules.ts` y cualquier recuerdo previo.
- Antes de tocar lógica de dados, combate, fases, ardides, armas, terreno o PV, lee la sección correspondiente de `docs/reglas/reglas-generales.md` y la ficha del equipo en `docs/reglas/equipos/<slug>.json`.
- Al implementar o corregir una regla, cita en el commit o PR la fuente oficial que da `docs/reglas/FUENTES.md` (documento, versión y sección), por ejemplo `[CRUL-N26 §Guard]`.
- Si un dato está marcado `inferido` o `apoyo`, o no aparece, no lo inventes: avisa y confírmalo en el documento oficial o en Kill Team: The App.
- Si la regla oficial y una petición chocan, dilo antes de programar. Las reglas de casa (por ejemplo +1 PV por baja manual) van como opción de sala, nunca como regla por defecto.
- Datos de equipos: importa desde `docs/reglas/equipos/*.json`; los nombres de reglas de arma van en inglés canónico, como los lee `parseWeaponRules`.
- No copies texto de Games Workshop al repo: resume con tus palabras y enlaza la fuente.
- Pendientes de reglas conocidos: `docs/reglas/discrepancias.md`.
- Para consultar las reglas usa graphify (skill `reglas-killteam`): `graphify query "<duda>" --graph docs/reglas/graphify-out/graph.json`, `graphify explain "<regla, arma u operativo>"` y `graphify section "<archivo.md>::<encabezado>"` con el mismo `--graph`. Devuelve solo lo relevante; no leas `docs/reglas/grafo/` ni carpetas enteras.
- Si cambias `docs/reglas/`, regenera el grafo con `uvx --from graphifyy python docs/reglas/graphify-scripts/construir_grafo.py`.
