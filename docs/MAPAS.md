# Generador de mapas

Código: `src/lib/mapGenerator.ts` (reglas y equilibrio), `src/components/map/` (plano y montaje). Consultado el 21 de diciembre de 2026.

## De dónde sale cada medida

| Dato | Edición | Fuente |
|---|---|---|
| Un tablero mide 30" × 22" | Kill Team 2024 | [1], [2] |
| Zonas de 3" en los bordes largos o de 6" en los cortos: quedan 16" o 18" entre rivales | Kill Team 2024, mapas de Approved Ops 2025 | [3] |
| Tres objetivos con 2 jugadores: uno al centro y uno por jugador, acotados desde las líneas del centro | Kill Team 2024, mapas de Approved Ops 2025 | [3] |
| Ficha de objetivo de 40 mm y control a 1" | Kill Team 2024 | [4] |
| Terreno pesado, ligero y Vantage | Kill Team 2024 | [4] |
| Con 3 o 4 jugadores se unen dos tableros por el lado de 30": mesa de 30" × 44" | Kill Team 2021, Critical Ops: Multiplayer | [5] |
| Con 4 jugadores, zonas de 12" × 6" en las esquinas | Kill Team 2021, Critical Ops: Multiplayer | [5] |

No encontramos un paquete multijugador oficial con mapas para la edición 2024. La mesa de 3 y 4 jugadores parte del de 2021.

Decisiones propias, sin respaldo oficial:

- Las zonas de 3 jugadores, el tamaño de las piezas y la cantidad de terreno.
- El terreno nunca entra en una zona de despliegue. En algunos mapas oficiales sí entra.
- La simetría. La guía oficial recomienda evitarla; aquí se usa porque el objetivo es que nadie tenga ventaja por su lado.

## Por qué 3 jugadores es el caso difícil

En una mesa rectangular no caben tres posiciones iguales, y los mapas oficiales de 2021 para 3 no lo son. La investigación sobre mapas de estrategia llega a lo mismo: "it is impossible to design perfectly symmetrical square 3-player maps" [6]. También es común apoyarse en la simetría para asegurar el equilibrio [7].

La solución es no usar toda la mesa:

1. Se juega dentro de un hexágono de 30" entre lados opuestos, centrado en los dos tableros. Es la zona más grande de la mesa que queda igual al girarla 120°.
2. Cada jugador toma una esquina alterna. Quedan a 30" entre sí.
3. La zona de cada uno es todo lo que esté a 7" o menos de su esquina. Entre zonas quedan 16", igual que en los mapas oficiales de borde largo.
4. Cada pieza y cada objetivo se coloca tres veces, girado 120°.

Para montarlo sin transportador, cada jugador pone una cinta del centro a su esquina. Esa es su línea. Todas sus medidas son "tantas pulgadas desde el centro" y "tantas a la izquierda o derecha de tu línea", y los números son los mismos para los tres.

Con 2 jugadores el plano se repite girado 180°. Con 4 se refleja en los dos ejes.

## Cómo se genera

1. La semilla fija todo: la misma semilla, jugadores y cantidad de terreno dan el mismo mapa en cualquier teléfono. Solo se guarda la semilla.
2. Se prueban 60 distribuciones al azar con piezas en pulgadas enteras o medias, sin solapes, con pasos de 2" como mínimo y 2" libres alrededor de cada objetivo.
3. La mejor se retoca de 320 a 480 veces para cortar líneas de tiro entre zonas, repartir la cobertura y dejar los objetivos disputables.
4. Si quedan demasiadas líneas de tiro limpias, se vuelve a empezar, hasta 12 rondas.

El trabajo se reparte en tramos de 9 ms para no congelar la pantalla.

## Cómo se comprueba el equilibrio

`evaluateMap` no da por buena la simetría: recorre el mapa terminado y mide a cada jugador por separado.

- Camino a su objetivo más cercano, al del centro y a la zona rival más cercana, rodeando el terreno.
- Piezas y contorno para cubrirse a 6" de su zona.
- Líneas de tiro rivales que entran a su zona y líneas de su zona a los objetivos.
- Terreno al que llega antes que nadie.

`bun test src/lib/mapGenerator.test.ts` lo repite en 600 mapas (80 semillas con 2 y con 3 jugadores, 40 con 4, por cada cantidad de terreno) y falla si dos jugadores difieren más de 0.5 %. Otras pruebas mueven un objetivo o quitan una pieza y exigen que la medición lo note.

## Límites

- El equilibrio es del mapa. No cuenta la facción, la iniciativa ni quién juega mejor.
- Las líneas de tiro se calculan en planta, solo con terreno pesado. No consideran altura ni Vantage.
- Las medidas suponen piezas del tamaño indicado. Con sustitutos, coloca el centro de la pieza donde marca el plano.
- Si cambia el algoritmo hay que subir `GENERATOR_VERSION`: las semillas guardadas darían otro mapa.

## Fuentes

1. Kill Team Lite Rules, 2024: https://assets.warhammer-community.com/eng_jul25_kt_lite_rules-jmjv4hdamy-qlsqxdf83p.pdf
2. Killzones: https://wahapedia.ru/kill-team3/the-rules/killzones/
3. Approved Ops 2025: https://wahapedia.ru/kill-team3/the-rules/approved-ops-2025/
4. Core Rules, 2024: https://wahapedia.ru/kill-team3/the-rules/core-rules/
5. Critical Ops: Multiplayer, edición 2021: https://wahapedia.ru/kill-team3/the-rules/critical-ops-multiplayer/
6. Togelius y otros, 2013, "Controllable procedural map generation via multiobjective evolution": https://doi.org/10.1007/s10710-012-9174-5
7. "To ensure balance through level design, game designers often rely on nearly (point) symmetric map architectures": https://arxiv.org/abs/2503.18748
