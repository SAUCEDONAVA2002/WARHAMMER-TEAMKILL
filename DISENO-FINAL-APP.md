# DISENO-FINAL-APP.md — Diseño final aprobado Kill Team

**Referencia oficial aprobada por Emil (2026-12-17; pantallas de entrada/sala/reglas/Más rediseñadas el 2026-12-18, pendientes de su aprobación visual).** Así quiere que se vea la app Kill Team, tanto en el space de Muse (`mcp-kill-team`) como en la app de Vercel. No cambiar esta presentación sin su aprobación.

## Piel visual: HUD sci-fi negro-naranja
- Fondo negro/carbón, superficies cálidas oscuras, acento naranja, verde solo para turno/acción confirmada, rojo para daño/herido.
- Tipografía técnica condensada en mayúsculas para títulos, stats y botones; texto de reglas legible.
- Esquinas cortadas, retículas finas, barras segmentadas, iconos en marcos, datos densos pero ordenados.
- Animaciones ligeras (<1 s, transform/opacity), respetando `prefers-reduced-motion`.

## Pantalla de partida (navegación)
- Patrones de apps populares: tab bar inferior de 5 destinos con **Combate central destacado** (Mi comando, Rival, Combate, Reglas, Más), bottom sheets sin perder contexto, segmented Mi comando/Rival solo si no duplica la tab bar, buscador colapsado a **solo icono de lupa** que se expande al tocarlo.
- Lo más usado a un toque en zona de pulgar: daño/curar, Ya jugué/Reacción, combate, marcador, turno.
- Nada de botón verde gigante flotante: **Terminar activación** es un pill compacto en la barra de turno, visible solo cuando te toca, sin tapar tarjetas.

## Marcador: scorebug compacto de transmisión
- Una sola fila: icono + nombre corto de cada jugador, barra de salud fina del comando, PV grandes y VS/ronda/fase al centro.
- Segunda línea mínima: turno (TE TOCA), pill Terminar y PM editable.
- Desglose Crit/Tac/Kill, salud/PM de todos y edición de PV en **bottom sheet al tocar el marcador**.
- Marcador + filtros ≤ ~25 % de la pantalla móvil; tarjetas visibles sin scroll. Sin título gigante ni elementos redundantes. Nombres y texto de turno sin truncamiento en 390 px y 320 px.

## Colección de minis (todas)
- Estilo colección de tarjetas (referencia 4 de character sheets): **2 por fila en móvil**, nunca 3 apretadas.
- Orden en tarjeta: franja de estado (Por jugar/Ya jugó/Reacción/Herido) → retrato a color llenando su marco → nombre → **barra de heridas segmentada con número justo debajo del nombre** → bloque **2×2 LPA/MOV/SALV/HERIDAS** con iconos del space Vigías de la Muerte y números grandes → acciones − Daño / Ya jugué / + Curar.
- LPA, Movimiento y Salvación siempre visibles sin abrir detalle.
- Herido (≤ mitad de heridas): MOV efectivo en rojo con el base tachado (−2"), aviso Impacto +1 en todas las armas, marco rojo sin tapar el retrato, reversión automática al curar.

## Character sheet individual
- Al tocar una mini: ficha estilo referencias 5, 6, 7, 8 y 10 con piel HUD negro-naranja.
- Figura protagonista grande con retícula, barra de vida bajo el nombre, stats 2×2 grandes, filas de estado, armas como tarjetas de habilidad (ATK/Impacto/daño/reglas), reglas especiales y glosario colapsable.
- Tira inferior de agentes para cambiar de personaje sin cerrar la ficha.
- Rival: misma presentación, solo lectura, nombres reales de agente.

## Órdenes y reacción
- **Órdenes Oculto / En guardia** por agente con los **símbolos oficiales** de Kill Team (mismos glifos en tarjeta, ficha y selector), visibles en tarjeta; se eligen al inicio de cada activación. Oculto: no es objetivo válido en cobertura y no puede Disparar ni Cargar.
- **Reacción**: cuando todos tus agentes ya jugaron y al rival le quedan listos, el botón «Ya jugué» de cada tarjeta **cambia a «Reacción»** en el mismo lugar (color/etiqueta distinta). Una contraacción de 1 LPA por agente y ronda; se marca usada. Si te quedan agentes por jugar, no hay reacción.

## Flujo de partida
- **Iniciativa como pantalla al empezar cada ronda**: ambos tiran dado 3D de su color, resultado sincronizado, el ganador elige quién empieza, luego al tablero.
- Combate guiado paso a paso: atacante → arma → objetivo → dados → aplicar daño. Dados 3D por color de jugador, defensa siempre 3 dados contra Salvación, Penetración reduce dados, crítico según arma/regla (Letal 5+), éxitos iluminados, popup ¡ÉXITO CRÍTICO! solo en críticos.
- **Log automático** de partida: quién pegó a quién, daño y PV, sin clicks extra.
- **Deshacer último cambio** sincronizado (daño/PV/PM/checks).
- Estratagemas/equipo en la ficha; revancha de un toque al terminar; fin de ronda manual con confirmación (limpia checks/reacciones, +1 PM, nueva iniciativa).
- Salas 2–4 por código (acepta minúsculas/guiones), nombre por defecto «Comandante» sin duplicar ni bloquear, reentrar reanuda, sincronización en vivo entre teléfonos, todo en español, reglas transcritas para móvil (nunca PDF ni inglés).

## Pantallas de entrada: crear / unirse (rediseño 2026-12-18)
Mismo HUD negro-naranja del tablero en **todas** las pantallas, no solo en partida. Flujo intuitivo tipo apps populares: un paso por pantalla, un solo CTA principal en zona de pulgar (con safe-area inferior, nunca tapado por la barra del teléfono) y avance claro sin formularios largos.
- **Crear sala en 3 pasos**: 1) Tú — nombre (por defecto «Comandante», editable, único por sala sin bloquear) y color de dados con swatches; 2) Comando — selector de facción buscable con **lupa**, chips de lealtad y tarjetas de facción **2 por fila** sin tarjetas excesivamente altas; 3) Agentes — colección 2 por fila con contador de elegidos (ej. 5/5) y roster autocompletado si falta alguno.
- **Unirse**: primero el código de 6 caracteres (acepta minúsculas y guiones; código corto se rechaza con aviso visible junto al botón), después los mismos pasos de Tú/Comando/Agentes.
- Errores siempre visibles junto al CTA y con foco al campo que falta; ningún botón «muerto» sin explicación.

## Sala de espera (rediseño 2026-12-18)
- Código de sala grande en casillas, legible de un vistazo, con botones **Copiar** y **Compartir**.
- Jugadores con facción, color y estado **LISTO** evidente; CTA contextual: «Estoy listo» → «Iniciar» solo cuando todos están listos (cualquiera puede iniciar).
- Reentrar con el mismo nombre reanuda la sesión sin duplicar jugador.

## Iniciativa (rediseño 2026-12-18)
- Pantalla VS al empezar cada ronda: ambos jugadores, dados 3D grandes **del color de cada jugador**, resultado sincronizado, el ganador elige quién empieza («Empiezo yo» / ceder) y de ahí al tablero.

## Reglas (rediseño 2026-12-18)
- Buscador colapsado a **solo icono de lupa**, se expande al tocarlo; chips de categorías sin recorte y acordeón compacto por tema.
- Todo transcrito en español y diseñado para celular; nunca PDF ni inglés.

## Más / PV (rediseño 2026-12-18)
- Agrupado sin duplicar el marcador: el marcador va en **una línea** y al tocarlo abre el sheet de PV (Crit/Tac/Kill, PM y edición), el mismo del scorebug.
- Turno/fase con control segmentado sincronizado con el scorebug (el cambio se refleja en ambos).
- Secciones claras: sala y consulta, registro de partida y salir. Código de sala en una sola línea y nombres sin truncamiento.


## Referencias usadas (2026-12-17)
- Pantallas: paneles tipo juego de cartas/inventario/log (25802, 25803) para estructura; HUD sci-fi negro-naranja (25805, 25806 y sobre todo **25804**, referencia principal) para la piel.
- Character sheets: colección cuadrícula (25810, la 4) para todas las minis; selector héroe (25814, la 5), stats en barras segmentadas (25813, la 6), figura grande + tira de agentes (25812, la 7), tarjeta agente con panel (25815, la 8) y perfil soldado (25819, la 10) para personaje individual.
- Marcador: scorebugs de transmisión (25826 VS campeonato, 25827 Flashpoint, 25824 Mundial, 25825 Euro2024) y paneles (25823).
- Capturas de Emil del space (3 por fila → 2 por fila; marcador ocupando media pantalla → scorebug compacto).

## Prompt para Antigravity (app Vercel)
```
Aplica a la app Kill Team de Vercel el diseño final aprobado en DISENO-FINAL-APP.md del repo, sin cambiarlo sin aprobación de Emil. Resumen obligatorio: HUD sci-fi negro-naranja (esquinas cortadas, retículas, barras segmentadas, tipografía condensada); tab bar inferior con Combate central; scorebug compacto de una fila (PV grandes, VS/ronda centro, turno+Terminar+PM en segunda línea, Crit/Tac/Kill y edición PV en bottom sheet); colección de minis 2 por fila en móvil con franja de estado, retrato, nombre, barra de heridas bajo el nombre, stats 2x2 LPA/MOV/SALV/HERIDAS grandes con iconos Vigías y acciones Daño/Ya jugué/Curar; character sheet individual con figura protagonista, armas como tarjetas y tira de agentes; órdenes Oculto/En guardia con símbolos oficiales; Reacción sustituyendo el botón Ya jugué cuando todos activaron; pantalla de iniciativa con dados 3D por color al empezar cada ronda; combate guiado, log automático y deshacer sincronizado; buscador solo lupa; crear/unirse en 3 pasos con CTA único en zona de pulgar (Tú con swatches de color → Comando buscable con chips y tarjetas 2 por fila → Agentes 2 por fila con contador; unirse pide primero el código); sala de espera con código grande en casillas, Copiar/Compartir y estado LISTO evidente; iniciativa VS con dados 3D grandes por color; reglas con lupa colapsada, chips de categorías y acordeón; Más agrupado con marcador en una línea que abre el sheet de PV sin duplicarlo y turno/fase segmentado sincronizado; todo en español, reglas transcritas para móvil. Audita visualmente 390/320 y escritorio portrait/landscape y prueba e2e con dos jugadores antes de entregar: sin textos cortados ni empalmes.
```

## Pantalla completa en Vercel (Antigravity)
- En el space de Muse no se puede aprovechar toda la pantalla; **en la app de Vercel sí y es obligatorio**: full viewport (100dvh/100vw), safe areas (`env(safe-area-inset-*)`), sin márgenes muertos ni marco de teléfono, tab bar pegada al borde inferior y scorebug al superior.

## Animaciones nivel mobile game (Antigravity, no Muse)
- La app de Vercel debe ir **súper animada tipo mobile game**: entradas de tarjetas, VS clash, dados 3D con física, flashes de turno, daño/curación flotante, herido/eliminado, pop de checks y PV, barrido de ronda, popup de crítico, micro-interacciones en cada toque.
- Esto lo implementa **Antigravity en la app de Vercel**, no Muse en el space. En el space las animaciones se mantienen ligeras.

## Capturas de referencia (iguales a estas)
En `capturas-diseno/` del repo (base64 `.b64`, decodificar a JPG):
- `1797545018839_44_ugv4.jpeg.b64` — combate, elección de arma.
- `25830_45_zhqe.jpg.b64`, `25832_46_kqin.jpg.b64`, `25836_47_g71m.jpg.b64`, `25838_48_zz4v.jpg.b64`, `25834_49_kvv6.jpg.b64`, `25828_42_orfv.jpg.b64` — pantallas del space aprobadas por Emil.
- `1797543268290_36_iycf.jpeg.b64` — colección 3 por fila (corregido a 2 por fila).
- `1797544246802_43_c7w3.jpeg.b64` — scorebug compacto y colección 2 por fila.

- **Aprobadas por Emil (2026-12-18)**: 12 capturas del space ya rediseñado, en `capturas-diseno/`: `01-crear-paso1-tu-perfil.jpg.b64`, `02-crear-paso2-comando.jpg.b64`, `03-crear-paso3-agentes.jpg.b64`, `04-unirse-codigo.jpg.b64`, `05-sala-de-espera.jpg.b64`, `06-vs.jpg.b64`, `07-iniciativa.jpg.b64`, `08-tablero-mi-comando.jpg.b64`, `09-ficha-agente.jpg.b64`, `10-combate.jpg.b64`, `11-reglas.jpg.b64`, `12-mas.jpg.b64`. Las fotos que Emil mandó el 2026-12-18 (25871, 25873, 25879, 25877, 25875, 25881, 25887, 25885, 25883, 25869) son el **antes** a rediseñar, no la referencia aprobada.
