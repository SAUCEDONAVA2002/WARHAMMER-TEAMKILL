# Handoff de TeamKill (23 dic 2026)

## Estado

En main: reglas y fallos del 22 dic, fase de estrategia, melee dado por dado, despliegue con iniciativa, fichas de los equipos Classified, peanas, barra de heridas (mantener y arrastrar), mapas Volkus con líneas de tiro, y ardides, habilidades y reglas oficiales de Ángeles de la Muerte, Vigías de la Muerte y Marines de Plaga.

Sin probar: partida real con dos teléfonos, y el despliegue de Vercel tras estos cambios.

## Cómo trabajar

- PC de 8 GB: máximo dos agentes a la vez, y un solo `bun test` o `vite build` al mismo tiempo.
- Cada agente en su worktree. Un commit por bloque verificado.
- Verificación: `./node_modules/.bin/tsc --noEmit -p .`, `bun test src --timeout 300000`, `./node_modules/.bin/vite build`.
- `git push` y `gh` con `env -u GITHUB_TOKEN -u GH_TOKEN` (el token del entorno es de otra cuenta y da 403).
- Reglas: fichas en la rama `origin/docs/reglas-oficiales`, carpeta `docs/reglas/equipos/`. Si una ficha contradice el PDF oficial de GW, manda el PDF. Pasó con el Capitán de los Ángeles.
- No subir `supabase/.temp/`.

## Etapas

| # | Etapa | Agente | Modelo | Esfuerzo | Listo cuando |
|---|---|---|---|---|---|
| 1 | Equipo de facción (4 piezas) y selección antes de la partida: táctica primaria y secundaria de Ángeles, hasta 4 opciones de equipo | general-purpose | Opus 5.6 | alto | Las tres facciones eligen y se ve en la partida, sin migración |
| 2a | Ardides, habilidades y reglas oficiales del resto de equipos Classified, por tandas | general-purpose | Sonnet 5.6 | medio | Cada tanda coincide con su ficha y sin nombres inventados |
| 2b | Equipo de facción y selección para esos equipos (depende de 1) | general-purpose | Sonnet 5.6 | medio | Cada equipo tiene sus 4 piezas |
| 3 | Granadas como equipo universal con usos limitados (depende de 1) | general-purpose | Sonnet 5.6 | alto | Cualquier operativo las usa y se descuentan |
| 4 | Solo combinaciones de armas legales (`opciones_armas`, `seleccion`) | general-purpose | Sonnet 5.6 | alto | No se puede armar una ficha ilegal |
| 5 | Efectos automáticos de ardides y reglas de facción (depende de 2a) | general-purpose | Opus 5.6 | alto | Con pruebas; lo no automático queda listado |
| 6 | Mapas de 3 jugadores: hoy menos de 1 % de líneas abiertas y hasta 37 % de diferencia | general-purpose | Opus 5.6 | alto | 0 líneas y 20 % o menos (meta 15 %) |
| 7 | Puntos de acción y tiempo real más rápidos: medir antes de cambiar | general-purpose | Opus 5.6 | medio | Medición antes y después |
| 8 | Cobertura mejorada en terreno elevado (Vantage) | general-purpose | Sonnet 5.6 | medio | Se aplica sola o queda explicado por qué no |
| 9 | Prueba en dos teléfonos y revisión final | Emil y `/code-review high` | Opus 5.6 | alto | Una partida completa sin fallos |

Orden sugerido en parejas: 1 + 2a, 3 + 6, 2b + 4, 5 + 7, 8, 9.

## Antes de la etapa 2

- Las otras dos facciones quedaron revisadas solo contra `docs/reglas-oficiales`, no contra un PDF nuevo. Dudas abiertas en el campo `dudas` de cada JSON (por ejemplo, Saturate o Rending en la munición especial de los Vigías).

## Falta material o decisión de Emil

- Retratos: 1 de Ángeles, 6 de Vigías, 2 de Marines de Plaga.
- 13 peanas sin confirmación oficial (`docs/peanas-cotejo.csv`).
- Operativos no competitivos y de requisición de Inquisición: fuera de las etapas.
- No implementar sin su sí: un crítico bloquea 2 normales, Guardia para todos, ardid fijo antes de los dados, turno de reacción general, +1 PV por matar a mano.
- PR #6 (reglas oficiales) sigue sin fusionar.
- Opcional: secretos `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` y `SUPABASE_PROJECT_REF` en GitHub.

## Limpieza pendiente

- Worktrees `.claude/worktrees/rel` y `.claude/worktrees/agent-a8470f8f3758b8760` (`git worktree remove`).
