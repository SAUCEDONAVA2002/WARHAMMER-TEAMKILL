# DESIGN.md: contrato visual de Kill Team

Fuente: `DISENO-FINAL-APP.md` y `capturas-diseno/01` a `12` (diseño de Muse aprobado por Emil), mejorado con referencias de juegos móviles. Si algo choca, manda `DISENO-FINAL-APP.md`.

## Prioridad
1. **Se juega en el celular, de pie junto a la mesa y con una mano.** Se diseña a 390 px y se comprueba a 320 px; tableta y escritorio son adaptaciones.
2. UX antes que adorno: lo de cada activación queda a un toque, en la zona del pulgar, y el estado se entiende de un vistazo.
3. Muchas animaciones, siempre como respuesta a algo que pasó en la partida.

## Piel
HUD sci-fi negro y naranja: esquinas cortadas, retícula fina, barras segmentadas, Barlow Condensed en mayúsculas para títulos, cifras y botones; Barlow para reglas.
- Colores solo por token de `src/styles/theme.css`. Naranja = acción o selección. Verde = turno propio, listo, curar. Rojo = daño, herido, destructivo. Azul (`--conceal`) = orden Oculto.
- Un único botón naranja relleno por vista. Sobre naranja el texto es `--on-accent` (oscuro).
- Texto mínimo 12 px. Objetivo táctil mínimo 44 px. Contraste AA.
- Iconos: `lucide-react` o SVG propio. Nunca emojis ni flechas tipográficas como icono.
- Ningún nombre se parte a mitad de palabra ni se corta con puntos suspensivos en 390 y 320 px.

## Correcciones sobre las capturas aprobadas
- `06`: "COMANDAN/TE" partido y media pantalla vacía. El VS ocupa todo el alto, con división diagonal.
- `07`: emoji junto al título y botón descuadrado. Los dados son los protagonistas.
- `08`: las ayudas tapan contenido. Aparecen una vez y no empujan las tarjetas.
- `12`: código partido en dos líneas. Va siempre en una.
- `01` a `04`: cabecera de tres filas antes del contenido. Se reduce a una.

## Referencias aplicadas
- Selección de operadores de shooters tácticos (Rainbow Six, Delta Force): retrato alto que llena el marco, nombre sobre franja inferior, estado con color y con texto.
- VS de juegos de lucha (Dislyte, Street Fighter): corte diagonal, cada lado con el color del jugador, entrada opuesta y choque.
- Ficha de miembro de RPG móvil: figura protagonista y datos alrededor.
- Sala de espera: ranuras de jugador visibles, vacías incluidas.

## Movimiento
- Solo `transform` y `opacity`. Curvas y duraciones por token: `--ease-out`, `--ease-snap`, `--t-tap` 120 ms, `--t-ui` 220 ms, `--t-scene` 480 ms.
- La animación nunca retrasa la acción: el dato cambia al tocar y se puede volver a tocar enseguida.
- Momentos grandes (hasta 1.6 s, se saltan al tocar): VS, iniciativa, cambio de ronda, crítico, baja, victoria.
- Momentos pequeños: pulsación, daño y curación flotantes, sello de Ya jugué, cambio de turno, contador de PV, entrada escalonada de tarjetas (máximo 8 pasos de 40 ms).
- `prefers-reduced-motion`: sin desplazamiento ni escala; quedan fundidos y el estado final.

## Pantalla
`100dvh`, `env(safe-area-inset-*)`, sin marco de teléfono. Marcador arriba, barra de pestañas abajo. Las hojas inferiores usan `BottomSheet`. En horizontal bajo (alto menor a 500 px) las barras se compactan.

## Piezas compartidas
`src/components/hud/`: `HudPanel`, `HudButton`, `IconButton`, `HudChip`, `SegmentedBar`, `StatBlock`, `OrderIcon`, `BottomSheet`, `Pop`. Se usan antes de crear otras.

## Retratos de miniaturas

- Todo retrato de operativo se pinta con `MiniPortrait` (`src/components/hud/MiniPortrait.tsx`): cuerpo completo y centrado. Nunca `object-cover` sobre una miniatura.
- La caja del cuerpo de cada foto está en `src/data/portraitFrames.ts`; una foto sin datos se muestra entera con `contain`.
- El marco pone el tamaño. Para figuras altas conviene un marco vertical (3:4 o más alto).
- Nada tapa el cuerpo: nombre y cifras van fuera del marco o sobre su franja vacía.
