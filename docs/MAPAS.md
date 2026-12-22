# Generador de mapas

Código: `src/lib/mapGenerator.ts` (reglas y equilibrio), `src/lib/volkus.ts` (piezas de Volkus), `src/lib/volkusTrios.ts` (distribuciones para 3), `src/components/map/` (plano y montaje). Consultado el 21 y 22 de diciembre de 2026.

Hay dos escenarios. **Volkus** es el de siempre: usa las piezas reales de Killzone: Volkus. **Otro terreno** usa piezas genéricas y simétricas, con cantidad a elegir. Los mapas guardados antes de que existiera Volkus se abren como "Otro terreno".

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
- La simetría de "Otro terreno". La guía oficial recomienda evitarla; aquí se usa porque el objetivo es que nadie tenga ventaja por su lado.

## Killzone: Volkus

Los nombres y las letras son los de la clave oficial de los mapas [3], [8].

| Letra | Pieza | Huella | Terreno |
|---|---|---|---|
| A | Stronghold | 8" × 6" | Pesado, piso elevado |
| B | Stronghold | 8" × 8" | Pesado, piso elevado |
| C | Large Ruin | 6½" × 4¼" | Pesado, piso elevado |
| D | Large Ruin | 5¾" × 3¾" | Pesado, piso elevado |
| E | Small Ruin | 5½" × 2¾" | Pesado |
| F | Small Ruin | 4¾" × 1½" | Pesado |
| G | Heavy Rubble | 3" × 1" | Pesado |
| H | Heavy Rubble | 2¾" × 1" | Pesado |
| I | Light Rubble | 3½" × 2" | Ligero |
| J | Light Rubble | 2½" × ¾" | Ligero |
| K | Light Rubble | 2" × ¾" | Ligero |

Las huellas se midieron sobre los seis mapas oficiales, que están a escala, y se redondearon a ¼". Games Workshop no publica esas medidas: conviene comprobarlas con una regla sobre las piezas. La altura no aparece en los mapas, así que la app no la muestra.

Cuántas piezas se usan:

- **2 jugadores:** una caja completa.
- **4 jugadores:** dos cajas. Los lados de enfrente repiten el reparto girado 180°.
- **3 jugadores:** una caja completa, con los dos Stronghold, dentro del hexágono.

Reglas de colocación propias de Volkus:

- Una pieza se gira, nunca se refleja: en espejo no se podría montar.
- Los pasos se miden contra los muros reales. Dentro de un Stronghold o de una ruina se puede estar.
- Los escombros (G a K) pueden ir bajo un piso elevado, como en los mapas oficiales. Los muros de otra ruina no.
- Toda puerta tiene al menos 2" libres hasta el borde de la mesa.

### Cómo se equilibra sin simetría

Las parejas de la caja (A y B, C y D...) no miden lo mismo, así que un reparto simétrico es imposible. El generador da una pieza de cada pareja a cada lado, las coloca sueltas y las va moviendo mientras mide a cada jugador por separado. Se queda con el mapa cuando la mayor diferencia es de 14 % o menos y las líneas de tiro limpias entre zonas son 9 % o menos. Si no lo logra en 14 rondas, entrega el mejor que encontró. Así se hacen los mapas de 2 y de 4.

Con 3 jugadores hay once piezas para tres lados y apenas caben: buscando desde cero, solo 25 de 173 intentos de 5 a 25 s quedaron en 14 % o menos. Por eso la búsqueda se hizo antes, fuera de la app, y se guardaron 31 distribuciones que cumplen, contando las de ensayos previos. Cada semilla elige una, la gira 0°, 120° o 240° y mueve piezas y objetivos hasta 60 veces. Un cambio solo se acepta si, medido el mapa de nuevo, sigue en 14 % o menos, con 9 % o menos de líneas limpias y las mismas reglas de colocación. Dos semillas pueden salir de la misma distribución y parecerse.

Medidos con la misma vara:

| Mapas | Mayor diferencia entre jugadores |
|---|---|
| Los 6 oficiales de Volkus en Approved Ops 2025 | de 17 % a 57 % |
| 100 generados para 2 | mediana 9 %, máximo 17 % |
| 100 generados para 3 | mediana 13 %, máximo 14 % |
| 40 generados para 4 | mediana 9 %, máximo 12 % |

La comparación solo dice que el generador es más parejo en estas medidas. Los mapas oficiales también buscan variedad y misiones distintas.

## Por qué 3 jugadores es el caso difícil

En una mesa rectangular no caben tres posiciones iguales, y los mapas oficiales de 2021 para 3 no lo son. La investigación sobre mapas de estrategia llega a lo mismo: "it is impossible to design perfectly symmetrical square 3-player maps" [6]. También es común apoyarse en la simetría para asegurar el equilibrio [7].

La solución es no usar toda la mesa:

1. Se juega dentro de un hexágono de 30" entre lados opuestos, centrado en los dos tableros. Es la zona más grande de la mesa que queda igual al girarla 120°.
2. Cada jugador toma una esquina alterna. Quedan a 30" entre sí.
3. La zona de cada uno es todo lo que esté a 7" o menos de su esquina. Entre zonas quedan 16", igual que en los mapas oficiales de borde largo.
4. Cada pieza y cada objetivo se coloca tres veces, girado 120°.

Para montarlo sin transportador, cada jugador pone una cinta del centro a su esquina. Esa es su línea. Todas sus medidas son "tantas pulgadas desde el centro" y "tantas a la izquierda o derecha de tu línea", y los números son los mismos para los tres.

En "Otro terreno", con 2 jugadores el plano se repite girado 180° y con 4 se refleja en los dos ejes. En Volkus, el hexágono y los objetivos se reparten igual, pero cada pieza se coloca por separado y se mide desde la línea de un solo jugador.

## Cómo se genera "Otro terreno"

1. La semilla fija todo: la misma semilla, jugadores y cantidad de terreno dan el mismo mapa en cualquier teléfono. Solo se guarda la semilla.
2. Se prueban 60 distribuciones al azar con piezas en pulgadas enteras o medias, sin solapes, con pasos de 2" como mínimo y 2" libres alrededor de cada objetivo.
3. La mejor se retoca de 320 a 480 veces para cortar líneas de tiro entre zonas, repartir la cobertura y dejar los objetivos disputables.
4. Si quedan demasiadas líneas de tiro limpias, se vuelve a empezar, hasta 12 rondas.

Los dos escenarios se calculan en un Web Worker (`mapWorker.ts`) para no congelar la pantalla. En una PC, Volkus para 2 o 4 tarda entre 0.8 y 1.5 s de mediana y hasta 7 s en el peor caso; para 3, 0.2 s de mediana y 0.6 s en el peor de 100. En un teléfono real no se ha medido.

## Cómo se comprueba el equilibrio

`evaluateMap` no da por buena la simetría: recorre el mapa terminado y mide a cada jugador por separado.

- Camino a su objetivo más cercano, al del centro y a la zona rival más cercana, rodeando el terreno.
- Piezas y contorno para cubrirse a 6" de su zona.
- Líneas de tiro rivales que entran a su zona y líneas de su zona a los objetivos.
- Camino a la plataforma elevada más cercana.
- Terreno al que llega antes que nadie.

`bun test src/lib/mapGenerator.test.ts` lo repite en 600 mapas (80 semillas con 2 y con 3 jugadores, 40 con 4, por cada cantidad de terreno) y falla si dos jugadores difieren más de 0.5 %. Otras pruebas mueven un objetivo o quitan una pieza y exigen que la medición lo note. En Volkus se revisan 22 mapas: piezas de la caja, giro correcto, pisos, puertas, pasos, medidas en pulgadas enteras y una diferencia máxima de 17 %.

## Límites

- El equilibrio es del mapa. No cuenta la facción, la iniciativa ni quién juega mejor.
- Las líneas de tiro se calculan en planta, solo con terreno pesado. No consideran altura: de Vantage solo se compara cuánto camina cada jugador para subir.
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
8. Killzone: Volkus, Compound Mission Pack: https://assets.warhammer-community.com/eng_kt_volkus_compound_mission_pack-oai8j5hmhd-a6ugpgdgkj.pdf
