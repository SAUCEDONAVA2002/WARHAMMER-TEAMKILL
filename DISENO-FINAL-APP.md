# DISENO-FINAL-APP.md — Diseño final aprobado Kill Team

**Referencia oficial aprobada por Emil (2026-12-17).** Así quiere que se vea la app Kill Team, tanto en el space de Muse (`mcp-kill-team`) como en la app de Vercel. No cambiar esta presentación sin su aprobación.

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

## Referencias usadas (2026-12-17)
- Pantallas: paneles tipo juego de cartas/inventario/log (25802, 25803) para estructura; HUD sci-fi negro-naranja (25805, 25806 y sobre todo **25804**, referencia principal) para la piel.
- Character sheets: colección cuadrícula (25810, la 4) para todas las minis; selector héroe (25814, la 5), stats en barras segmentadas (25813, la 6), figura grande + tira de agentes (25812, la 7), tarjeta agente con panel (25815, la 8) y perfil soldado (25819, la 10) para personaje individual.
- Marcador: scorebugs de transmisión (25826 VS campeonato, 25827 Flashpoint, 25824 Mundial, 25825 Euro2024) y paneles (25823).
- Capturas de Emil del space (3 por fila → 2 por fila; marcador ocupando media pantalla → scorebug compacto).

## Prompt para Antigravity (app Vercel)
```
Aplica a la app Kill Team de Vercel el diseño final aprobado en DISENO-FINAL-APP.md del repo, sin cambiarlo sin aprobación de Emil. Resumen obligatorio: HUD sci-fi negro-naranja (esquinas cortadas, retículas, barras segmentadas, tipografía condensada); tab bar inferior con Combate central; scorebug compacto de una fila (PV grandes, VS/ronda centro, turno+Terminar+PM en segunda línea, Crit/Tac/Kill y edición PV en bottom sheet); colección de minis 2 por fila en móvil con franja de estado, retrato, nombre, barra de heridas bajo el nombre, stats 2x2 LPA/MOV/SALV/HERIDAS grandes con iconos Vigías y acciones Daño/Ya jugué/Curar; character sheet individual con figura protagonista, armas como tarjetas y tira de agentes; órdenes Oculto/En guardia con símbolos oficiales; Reacción sustituyendo el botón Ya jugué cuando todos activaron; pantalla de iniciativa con dados 3D por color al empezar cada ronda; combate guiado, log automático y deshacer sincronizado; buscador solo lupa; todo en español, reglas transcritas para móvil. Audita visualmente 390/320 y escritorio portrait/landscape y prueba e2e con dos jugadores antes de entregar: sin textos cortados ni empalmes.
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
