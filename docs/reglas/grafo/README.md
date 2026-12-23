# Grafo de reglas

- `notas/`: bóveda Obsidian, una nota por concepto (reglas generales, acciones, reglas de arma, terreno, equipo universal, equipos, reglas de facción, ardides, equipo de facción, operativos, armas, habilidades, palabras clave). Empieza en `notas/00-INICIO.md`.
- `grafo.json`: los mismos datos para programas: `nodos` (`id`, `label`, `tipo`, `fuente`, `resumen`, `equipo` y datos extra como atributos o perfiles) y `aristas` (`source`, `target`, `rel`).
- `pagina/`: visor interactivo (HTML + datos compactos). Ábrelo con cualquier servidor estático, por ejemplo `npx serve docs/reglas/grafo/pagina`.

Tipos de relación principales: `operativo`, `lleva` (arma), `regla` (regla de arma), `se usa con` (Disparar o Combatir), `ardid`, `regla de facción`, `equipo de facción`, `habilidad`, `palabra clave`, `menciona` (el resumen nombra un concepto general), `nombra` (el resumen nombra otra pieza del mismo equipo), y las relaciones fijas entre conceptos (`paso 1`, `requiere`, `afecta`, `tipo`…).

Se regenera desde `docs/reglas/equipos/*.json`; si cambias una ficha, regenera el grafo para que no quede desfasado.
