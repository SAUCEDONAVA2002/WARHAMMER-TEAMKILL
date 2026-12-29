---
name: reglas-killteam
description: Consulta las reglas oficiales de Kill Team del repo con graphify (grafo en docs/reglas/graphify-out) antes de programar o responder sobre reglas. Úsala siempre que vayas a tocar o explicar dados, críticos, bloqueo, disparo, combate, fases, órdenes, ardides, armas y reglas de arma (Hot, Lethal, Severe, Piercing...), terreno, Volkus, equipo universal, PV o los datos de un equipo u operativo.
---

# Reglas de Kill Team con graphify

`docs/reglas/` es la ley del repo. Su grafo de graphify está en `docs/reglas/graphify-out/graph.json`.
Pregúntale al grafo en vez de leer carpetas enteras: cada consulta devuelve 10 a 40 líneas.

## Cómo consultar (desde la raíz del repo)

```bash
G=docs/reglas/graphify-out/graph.json
graphify explain "Hot" --graph $G                 # un concepto: efecto, cita y todo lo que lo usa
graphify explain "Plasma pistol (supercharge) · Kasrkin" --graph $G
graphify query "plasma pistol Hot sobrecalentamiento" --graph $G --budget 1500
graphify path "Severe" "Kasrkin (equipo)" --undirected --graph $G
graphify section "reglas-generales.md::7. Disparo, paso a paso" --graph $G
graphify section "equipos/kasrkin.md::Kasrkin Sergeant (Sargento Kasrkin)" --graph $G
```

En PowerShell usa `$G = "docs/reglas/graphify-out/graph.json"` y la misma sintaxis.

Nombres de los nodos:
- Reglas de arma universales: su nombre en inglés (`Hot`, `Lethal`, `Severe`, `Piercing Crits`, `Torrent`...).
- Conceptos de reglas: como en `reglas-generales.md`, por ejemplo `Bloquear (disparo)`, `Golpear o bloquear (combate)`, `Ocultarse (Conceal)`.
- Equipos: `<Nombre oficial> (equipo)`. Operativos: su nombre oficial (con `· <Equipo>` si se repite entre equipos, o `(operativo)` si su encabezado se llama igual). Armas: `<Arma> · <Equipo>`. Ardides y reglas de facción: `<Nombre> (<nombre en español>) · <Equipo>`.
- Armas, operativos y reglas de arma están en inglés: pregunta `plasma pistol`, no `pistola de plasma`. Los conceptos generales están en español.
- Discrepancias de la app: `Nota N: ...`, `Fallo N: ...`, `Motor: ...` (de `discrepancias.md`).

Los atributos de cada nodo traen los números (ATQ, IMP, DÑ, reglas, APL, MOV, SALV, heridas, PM) y `seccion`, que es el argumento exacto para `graphify section`. Si un nombre es ambiguo, graphify lista los candidatos: repite con el id o con `archivo.md::Encabezado`.

## Flujo antes de programar una regla

1. `graphify explain` o `graphify query` del concepto y del equipo afectado.
2. `graphify section` de la sección que te señale el grafo, para leer el texto completo (redacción propia, no de Games Workshop).
3. Mira si hay un nodo `Nota`, `Fallo` o `Motor` conectado: dice qué hace hoy la app y qué falta.
4. Para importar datos usa `docs/reglas/equipos/<slug>.json`: ahí van las cadenas exactas de reglas de arma (`Range 8"`) que lee `parseWeaponRules`. El grafo las muestra con ″ solo para que se lean bien.
5. Cita la fuente en el commit o PR con la clave del atributo `cita` (detalle en `docs/reglas/FUENTES.md`), por ejemplo `[LITE §Weapon Rules]` o `[CRUL-N26 Commentary]`.

Si un dato está marcado `inferido` o la cita es solo `WAHA-*` (apoyo), o el grafo no lo tiene, no lo inventes: avísalo.

## Si graphify no está instalado

Instálalo una vez con `uv tool install graphifyy` o `pipx install graphifyy` (el paquete oficial lleva doble y). Mientras tanto lee las secciones directamente: `docs/reglas/reglas-generales.md` y `docs/reglas/equipos/<slug>.md`.

## Si cambian las reglas

Tras editar `docs/reglas/` (fichas, JSON o prosa), regenera el grafo:

```bash
uvx --from graphifyy python docs/reglas/graphify-scripts/construir_grafo.py
```

Las fichas se rehacen solas desde los JSON. Si cambiaste la prosa de `reglas-generales.md`, `discrepancias.md`, `FUENTES.md` o `README.md`, rehaz además su extracción semántica (ver `docs/reglas/graphify-scripts/LEEME.md`).
