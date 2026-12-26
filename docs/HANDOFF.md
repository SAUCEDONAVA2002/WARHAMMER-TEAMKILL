# Handoff de TeamKill (26 dic 2026)

## Estado (26 dic, 14:30)

En main: fichas en todos los equipos; mapas de 2, 3 y 4 jugadores (3: hexágono al 25 % sin líneas abiertas y mesa rectangular, también en Otro terreno); etapas 11, 12 y 13 (`docs/cotejo-datos.md`, `docs/cotejo-reglas-basicas.md`, `docs/cotejo-facciones.md`); 19 operativos de la etapa 14.

Siguiente:

1. Terminar la etapa 14: 58 operativos "AUSENTE EN LA APP" (Pathfinders 11, Inquisitorial Agents 7, Hunter Clade 6, Phobos 5, Exaction, Hierotek y Novitiates 4, Farstalker, Hearthkyn, Navy Breachers y Wyrmblade 3, Legionaries 2, Gellerpox, Hand of the Archon y Warpcoven 1).
2. Etapa 10 (e2e), que sirve como guion de la prueba en teléfonos (9). Las pantallas nuevas no se han visto en navegador salvo las fichas del lote 1 a 3.

Pendiente de Emil:

- Aplicar en Supabase `supabase/migrations/20261226000001_iniciativa_elegida.sql` (el flujo de GitHub falla, probablemente por secretos sin configurar).
- Ronda 1: la regla pide dos sorteos de iniciativa y la app hace uno. ¿Cambiarlo?

Otros pendientes: Death Korps lleva 14 agentes oficiales y el armado del comando no se ajustó; no hay selector de ardides de 0 PM; varios efectos de facción quedan como texto (lista en `docs/cotejo-facciones.md`); las URL de la rama `docs/reglas-oficiales` están desactualizadas en 22 equipos.

Términos: en Kill Team son "ardides", no "estratagemas". Sin probar contra el Supabase real ni en teléfonos.

## Cómo trabajar

- PC de 8 GB: máximo dos agentes locales pesados a la vez, y un solo `bun test` o `vite build` al mismo tiempo.
- Cada agente en su worktree. Un commit por bloque verificado.
- Verificación: `./node_modules/.bin/tsc --noEmit -p .`, `bun test src --timeout 300000`, `./node_modules/.bin/vite build`.
- `git push` y `gh` con `env -u GITHUB_TOKEN -u GH_TOKEN` (el token del entorno es de otra cuenta y da 403).
- Reglas: fichas en la rama `origin/docs/reglas-oficiales`, carpeta `docs/reglas/equipos/`. Si una ficha contradice el PDF oficial de GW, manda el PDF.
- No subir `supabase/.temp/` ni `graphify-out/`.

## Etapas hechas

| # | Etapa |
|---|---|
| 1, 2b | Equipo de facción y selección antes de la partida |
| 2a | Ardides, habilidades y reglas oficiales de Classified |
| 3 | Granadas |
| 4 | Armas legales |
| 5 | Efectos automáticos |
| 7 | Velocidad |
| 8 | Cobertura en altura |

## Etapas pendientes

| # | Etapa | Agente | Modelo | Esfuerzo | Listo cuando |
|---|---|---|---|---|---|
| 6 | Mapas de 3 jugadores, hexágono y rectangular | general-purpose | Opus 5.6 | alto | 0 líneas entre zonas; rectangular 14 % o menos; hexágono cerrado en 25 % sin líneas abiertas (decisión de Emil, 26 dic) |
| 10 | Prueba e2e de todas las funciones | general-purpose | Opus 5.6 | alto | Cada fila de la lista e2e probada, con resultado |
| 11 | Cotejo de datos de las 50 facciones y sus 393 operativos | general-purpose, una tanda por 5 facciones | Sonnet 5.6 | alto | Cada ficha igual al PDF vigente, diferencias corregidas o listadas |
| 12 | Cotejo de reglas básicas | general-purpose | Opus 5.6 | alto | Cada regla del Core Rules y sus erratas marcada: bien, mal, ausente o manual |
| 13 | Cotejo de reglas de facción, ardides y equipo | general-purpose, por tandas | Sonnet 5.6 | alto | Todo lo del PDF está en la app, con su texto y efecto |
| 14 | Peanas, retratos y operativos ausentes | general-purpose | Sonnet 5.6 | medio | Nada falta, o queda listado con su motivo |
| 9 | Prueba en dos teléfonos y revisión final | Emil y `/code-review high` | Opus 5.6 | alto | Una partida completa sin fallos |

Orden (decidido el 26 dic): fichas y 6, luego 11, 12, 13, 14 y al final 10. La 10 sirve también como guion de la prueba en teléfonos (9).

## Etapa 10: lista e2e

Con `bun run dev`, dos o más sesiones de navegador (una por jugador) y capturas de cada paso. El repo no trae Playwright: pedir permiso antes de instalarlo. Repetir al final la parte de partida contra Supabase real.

| Bloque | Qué probar |
|---|---|
| Entrada | Crear sala, unirse, reconectar, 1v1, 3 y 4 jugadores |
| Comando | Cada facción se puede armar; topes y armas ilegales bloqueados; equipo, tácticas y elecciones previas; el rival no las ve antes de tiempo |
| Mapas | Volkus con 2, 3 y 4; Otro terreno con sus tres cantidades; hexágono o rectangular solo con 3; el mismo mapa en todos los teléfonos |
| Despliegue e iniciativa | Orden, zonas y turnos |
| Estrategia | PM, ardides de estrategia y sus costes variables |
| Activación | PA, mover, correr, cargar, retroceder, puertas, objetivos, órdenes, barra de heridas |
| Disparo | Dados en la app y físicos; cobertura, Vantage, oscurecido; repeticiones; reducción de daño; Área, Ráfaga y el resto de reglas de arma |
| Melee | Golpear y bloquear dado por dado, caída y reacciones |
| Granadas | Usos y descuento |
| Fin de partida | Puntos de inflexión, puntuación, operaciones y victoria |
| Visibilidad | Las acciones solo las ve y ejecuta su dueño |
| Interfaz | 320, 390 y 844 px de ancho, vertical y horizontal; sin errores de consola |

## Etapas 11 a 14: cómo cotejar

- Fuente: el PDF vigente de Warhammer Community de cada equipo, su errata y el Core Rules Update Log. Wahapedia solo si no hay oficial, y marcado como tal.
- Entregar una tabla por facción: dato, valor en la app, valor oficial, página. Sin fuente leída, se marca "sin verificar", nunca "correcto".
- 11: nombre, APL, movimiento, salvación, heridas, armas (ataques, impacto, daño, reglas), habilidades, acciones únicas, composición del equipo y topes.
- 13: regla de facción, ardides de estrategia y de combate, 4 piezas de equipo, tácticas y elecciones previas.
- Corregir "estratagema de tiroteo" en `src/data/factionRealRosters.ts` por "ardid de tiroteo".
- Nueve equipos cuyo PDF vigente no se releyó en el cotejo anterior, y 22 facciones con ardides sin cotejar contra PDF: empezar por ellos.
- 14: `docs/peanas-cotejo.csv` marca correctas las peanas de los 393 operativos de la app con fuente oficial; revisarlo, no rehacerlo. El CSV lista 79 operativos ausentes en la app (72 declassified, 7 de requisición): decidir cuáles se agregan.

## Pendientes conocidos

- Mecánicas sin selector: elección de glifo de Wrecka, mejora de montura de Exoditas, ardid a 0 PM elegido en Ratlings y Véspid, opciones de reconocimiento de Exploradores, kustom choppas de Nobz, tercera táctica de Veterano del Capítulo.
- Siguen como texto: movimiento y acciones gratis, fichas y curas fuera del ataque, decisiones del rival a mitad de la tirada, cambios en el orden de resolución del combate.
- Munición especial de Vigías: comprobar la contradicción del PDF entre Saturate y Rending.
- La regla de la almena al disparar hacia arriba no está en la app.
- El secreto de la selección previa solo lo aplica la app; la base se puede leer (requiere migración).
- Visto una vez y sin reproducir: aviso "El combate ya se resolvió."

## Falta material o decisión de Emil

- No implementar sin su sí: un crítico bloquea 2 normales, Guardia para todos, ardid fijo antes de los dados, turno de reacción general, +1 PV por matar a mano.
- PR #6 (reglas oficiales) sigue sin fusionar.
- Opcional: secretos `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` y `SUPABASE_PROJECT_REF` en GitHub.

## Limpieza pendiente

- Worktrees terminados en `.claude/worktrees/` (`git worktree remove`), después de cerrar los mapas.
