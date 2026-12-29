# Grafo de graphify de las reglas

Salida: `docs/reglas/graphify-out/` (`graph.json`, `GRAPH_REPORT.md`, `.graphify_labels.json`).
Herramienta: [graphify](https://github.com/Graphify-Labs/graphify), paquete PyPI `graphifyy` (doble y), versión usada 0.9.132.
La skill que lo usa en Claude Code: `.claude/skills/reglas-killteam/SKILL.md`.

## Qué entra y por qué

| Parte | Cómo entra | Motivo |
|---|---|---|
| Todos los `.md` (55) | Extractor estructural de graphify: cada encabezado es un nodo | `graphify section` puede leer cualquier sección sin abrir el archivo |
| `equipos/*.json` (50) | `construir_grafo.py` los mapea sin LLM: equipo, operativos, armas, reglas de arma, habilidades, ardides, equipo de facción | El extractor de graphify no saca nada de los JSON, y un LLM perdería números. Así los atributos son exactos. Cada nodo apunta a su ficha `.md` y al encabezado |
| `reglas-generales.md`, `discrepancias.md`, `FUENTES.md`, `README.md` | Extracción semántica con el prompt oficial de graphify (`references/extraction-spec.md`), hecha por un subagente de Claude Code; guardada en `prosa.extraccion.json` | Es prosa: conceptos, citas y discrepancias necesitan lectura |
| `grafo/`, `scripts/`, `CLAUDE-reglas.md`, `_ESQUEMA.md` | Fuera (`docs/reglas/.graphifyignore`) | `grafo/` es el grafo propio anterior (se queda tal cual); lo demás no es regla |

Las reglas de arma universales son nodos únicos (`Hot`, `Lethal`...) unidos a cada arma que las lleva y a la sección 11 de reglas generales. Las reglas de arma propias de un equipo (`Poison*`, `Salvo`...) son nodos del equipo.

Sin claves de API y sin coste: graphify no llama a ningún modelo en estos pasos.

## Regenerar

Después de cambiar fichas o JSON:

```bash
uvx --from graphifyy python docs/reglas/graphify-scripts/construir_grafo.py
```

Si cambió la prosa de alguno de los cuatro archivos de arriba, antes pídele a Claude Code:

> Lee `~/.claude/skills/graphify/references/extraction-spec.md` (aparece tras `graphify install`) y, con un subagente general-purpose, extrae `docs/reglas/reglas-generales.md`, `discrepancias.md`, `FUENTES.md` y `README.md` siguiendo ese prompt (raíz del escaneo `docs/reglas`, chunk 1 de 1) más el anexo de abajo. Guarda el resultado en `docs/reglas/graphify-scripts/prosa.extraccion.json` con rutas relativas a `docs/reglas`.

Anexo usado el 23 dic 2026 (resumen):
1. Una regla de arma universal = un nodo con id `reglas_generales_<nombre>` (p. ej. `reglas_generales_piercing_crits`), etiqueta en inglés, arista `defined_in` a `reglas_generales_11_reglas_de_arma`, atributos `efecto` (≤60 caracteres, redacción propia) y `cita`.
2. Cada concepto de reglas (acciones, órdenes, fases, cobertura, bloqueo, Vantage, Volkus, equipo universal, PM/PV...) con `defined_in` al encabezado donde se explica, y atributos `efecto` y `cita`.
3. Cada clave de `FUENTES.md` como nodo `fuentes_<clave>` con `documento`, `version`, `tipo`; aristas `cites` desde los conceptos.
4. Cada discrepancia (`Nota N`, `Fallo N`, `Motor: ...`) como nodo `rationale` con atributo `estado`, arista `references` a las reglas que toca.
5. Nada inventado, nada copiado de Games Workshop.
