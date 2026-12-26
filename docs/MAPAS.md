# Generador de mapas

Código: `src/lib/mapGenerator.ts` (reglas y equilibrio), `src/lib/volkus.ts` (piezas de Volkus), `src/lib/volkusLayouts.ts` (distribuciones guardadas), `src/lib/mapSight.ts` (líneas de tiro con alturas), `src/components/map/` (plano y montaje). Consultado el 21 y 22 de diciembre de 2026.

Hay dos escenarios. **Volkus** es el de siempre: usa las piezas reales de Killzone: Volkus. **Otro terreno** usa piezas genéricas y simétricas, con cantidad a elegir. Los mapas guardados antes de que existiera Volkus se abren como "Otro terreno".

## De dónde sale cada medida

| Dato | Edición | Fuente |
|---|---|---|
| Un tablero mide 30" × 22" | Kill Team 2024 | [1], [2] |
| Zonas de 3" en los bordes largos o de 4" en los cortos: quedan 16" o 22" entre rivales | Kill Team 2024, mapas de Volkus de Approved Ops 2026 | [9] |
| Tres objetivos con 2 jugadores: uno al centro y uno por jugador, acotados desde las líneas del centro | Kill Team 2024, mapas de Approved Ops 2025 | [3] |
| Ficha de objetivo de 40 mm y control a 1" | Kill Team 2024 | [4] |
| Terreno pesado, ligero y Vantage | Kill Team 2024 | [4] |
| Con 3 o 4 jugadores se unen dos tableros por el lado de 30": mesa de 30" × 44" | Kill Team 2021, Critical Ops: Multiplayer | [5] |
| Con 4 jugadores, zonas de 12" × 6" en las esquinas | Kill Team 2021, Critical Ops: Multiplayer | [5] |
| Mesa rectangular de 3: una zona al centro de un borde corto, dos en los bordes largos y 18" entre todas | Kill Team 2021, misión Power Nexus de Critical Ops: Multiplayer, con zonas de otro tamaño | [5] |

No encontramos un paquete multijugador oficial con mapas para la edición 2024. La mesa de 3 y 4 jugadores parte del de 2021.

Decisiones propias, sin respaldo oficial:

- La forma y el sitio exacto de las zonas de 3 jugadores, el tamaño de las piezas y la cantidad de terreno.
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

Las huellas se midieron sobre los mapas oficiales, que están a escala, y se redondearon a ¼". Games Workshop no publica esas medidas: conviene comprobarlas con una regla sobre las piezas.

Alturas, tampoco oficiales:

- Pisos: 3" en el Stronghold A, 3" y 6" en el B, 3½" en las Large Ruin. Son medidas de la comunidad (reseña de Tale of Painters).
- Muros bajos de los Stronghold: 1.4", el punto más bajo de esa misma fuente.
- Small Ruin y Heavy Rubble: estimadas sobre las fotos oficiales. Las puntas y las ventanas rotas se cuentan como huecos.

Cuántas piezas se usan:

- **2 jugadores:** una caja completa.
- **4 jugadores:** dos cajas. Los lados de enfrente repiten el reparto girado 180°.
- **3 jugadores, mesa hexagonal:** una caja sin el Light Rubble I, con los dos Stronghold, dentro del hexágono.
- **3 jugadores, mesa rectangular:** dos cajas, como con 4, repartidas por los dos tableros.

Con 2 jugadores Volkus solo usa los bordes cortos: en los largos no encontramos ninguna distribución que tape todas las líneas entre zonas (0 de 5 búsquedas de 400 000 pasos).

Reglas de colocación propias de Volkus:

- Una pieza se gira, nunca se refleja: en espejo no se podría montar.
- Los pasos se miden contra los muros reales. Dentro de un Stronghold o de una ruina se puede estar.
- Los escombros (G a K) pueden ir bajo un piso elevado, como en los mapas oficiales. Los muros de otra ruina no.
- Toda puerta tiene al menos 2" libres hasta el borde de la mesa.

### Nadie dispara desde su zona a otra

La comprobación usa el borde de cada zona, por donde sale cualquier línea. Pone un punto de tiro cada 0.05" y calcula sin muestreo qué parte del borde rival queda a la vista. Los operativos se cuentan de 1.6" de alto. Tapan los muros más altos que eso, las puertas cerradas y las ventanas con barrotes que no estén a 1" de una zona. No tapan los muros bajos, las puntas rotas ni el terreno ligero.

| Jugadores | Líneas abiertas | Mayor diferencia entre jugadores |
|---|---|---|
| 2 | ninguna | 14 % o menos |
| 4 | ninguna | 14 % o menos |
| 3, mesa rectangular | ninguna | 14 % o menos |
| 3, mesa hexagonal | ninguna | de 25 a 26 % |

En el hexágono la meta era 20 % y no se alcanzó. Los tres huecos entre zonas piden unas 42" de muro alto y una caja trae unas 44", así que las piezas pesadas tienen el sitio casi decidido y no se pueden quitar. Lo mejor que se encontró sin líneas abiertas:

| Piezas fuera | Mayor diferencia |
|---|---|
| ninguna | 25.9 % |
| Light Rubble I | 25.0 % |
| Light Rubble I y J | 26.3 % |
| Light Rubble I y K | 26.3 % |
| Light Rubble J y K | 27.8 % |
| Light Rubble I, J y K | 27.8 % |

Por debajo de 20 % solo salieron mapas con entre 0.2 y 0.3 % de líneas abiertas.

### Cómo se equilibra sin simetría

Las parejas de la caja (A y B, C y D...) no miden lo mismo, así que un reparto simétrico es imposible. Las distribuciones se buscaron fuera de la app y se guardaron. Cada semilla elige una, la gira (menos con 4 y en la mesa rectangular de 3) y mueve piezas y objetivos hasta 20 veces. Un cambio solo se acepta si no abre líneas entre zonas, si la diferencia sigue en 14 % o en la de la distribución guardada, y si cumple las mismas reglas de colocación. Dos semillas pueden salir de la misma distribución y parecerse.

## Por qué 3 jugadores es el caso difícil

En una mesa rectangular no caben tres posiciones iguales, y los mapas oficiales de 2021 para 3 no lo son. La investigación sobre mapas de estrategia llega a lo mismo: "it is impossible to design perfectly symmetrical square 3-player maps" [6]. También es común apoyarse en la simetría para asegurar el equilibrio [7].

Con 3 jugadores se elige la mesa: **hexagonal** o **rectangular**, en Volkus y en "Otro terreno". Un mapa guardado sin mesa elegida es hexagonal.

### Mesa rectangular

Usa los dos tableros completos, 30" × 44". Las zonas de los mapas oficiales de 2021 no sirven tal cual: en Prime Position y Power Nexus una zona sale por tres lados y las otras dos por dos, y con la mesa vacía el terreno alcanzable en el primer movimiento ya difiere más de un tercio. Aquí las tres son iguales:

1. Cada zona mide 12" × 6", como las de 4 jugadores, y sale a la mesa por tres lados.
2. La del jugador 1 va al centro de un borde corto, a 9" de cada esquina. Las otras dos van en los bordes largos, frente a frente, a 8" del otro borde corto.
3. Entre cualquier par de zonas quedan 18" o más. Con la mesa vacía, el terreno más cercano a cada una difiere 3 %.
4. El objetivo 1 va a 5" de la junta de los tableros, hacia el jugador 1: ahí queda a la misma distancia de las tres zonas. El centro de la mesa no lo está. Los otros tres guardan el mismo sitio respecto de cada zona.
5. En Volkus cada pieza se coloca por separado y se mide desde el borde del jugador cuya zona tiene más cerca.
6. En "Otro terreno" cada pieza se coloca tres veces, en el mismo sitio respecto de cada zona. Se mide desde el borde del jugador y desde la línea media de su zona, con los mismos números para los tres. Son 15, 18 o 24 piezas, según la cantidad de terreno.

La mesa no es igual vista desde cada zona, así que ahí las medidas no quedan idénticas como en el hexágono: la diferencia es de 14 % o menos. Para lograrlo, el objetivo de cada jugador va a un costado de su zona.

### Mesa hexagonal

La solución es no usar toda la mesa:

1. Se juega dentro de un hexágono de 30" entre lados opuestos, centrado en los dos tableros. Es la zona más grande de la mesa que queda igual al girarla 120°.
2. Cada jugador toma una esquina alterna. Quedan a 30" entre sí.
3. La zona de cada uno es todo lo que esté a 7" o menos de su esquina. Entre zonas quedan 16", igual que en los mapas oficiales de borde largo.
4. Cada pieza y cada objetivo se coloca tres veces, girado 120°.

Para montarlo sin transportador, cada jugador pone una cinta del centro a su esquina. Esa es su línea. Todas sus medidas son "tantas pulgadas desde el centro" y "tantas a la izquierda o derecha de tu línea", y los números son los mismos para los tres.

En "Otro terreno", con 2 jugadores el plano se repite girado 180° y con 4 se refleja en los dos ejes. En el hexágono de Volkus, los objetivos se reparten igual, pero cada pieza se coloca por separado y se mide desde la línea de un solo jugador.

## Cómo se genera "Otro terreno"

1. La semilla fija todo: la misma semilla, jugadores y cantidad de terreno dan el mismo mapa en cualquier teléfono. Solo se guarda la semilla.
2. Se prueban 60 distribuciones al azar con piezas en pulgadas enteras o medias, sin solapes, con pasos de 2" como mínimo y 2" libres alrededor de cada objetivo.
3. La mejor se retoca de 320 a 480 veces para cortar líneas de tiro entre zonas, repartir la cobertura y dejar los objetivos disputables.
4. Si quedan demasiadas líneas de tiro limpias, se vuelve a empezar, hasta 12 rondas.

La mesa rectangular de 3 jugadores sigue otro camino: parte de 6 distribuciones y prueba 1000 cambios midiendo a los tres jugadores en cada uno. Repite hasta 8 rondas si la diferencia pasa de 14 % o quedan más de 6 % de líneas limpias.

Los dos escenarios se calculan en un Web Worker (`mapWorker.ts`) para no congelar la pantalla. En un teléfono real no se ha medido cuánto tardan.

## Cómo se comprueba el equilibrio

`evaluateMap` no da por buena la simetría: recorre el mapa terminado y mide a cada jugador por separado.

- Camino a su objetivo más cercano, al del centro y a la zona rival más cercana, rodeando el terreno.
- Piezas y contorno para cubrirse a 6" de su zona.
- Líneas de tiro rivales que entran a su zona y líneas de su zona a los objetivos.
- Camino a la plataforma elevada más cercana.
- En Volkus, líneas desde los pisos elevados a su zona, con sus lados abiertos y sus parapetos.
- En Volkus, camino al interior de los Stronghold entrando por la puerta.
- Terreno al que llega antes que nadie.

`bun test src/lib/mapGenerator.test.ts` lo repite en 600 mapas (80 semillas con 2 y con 3 jugadores, 40 con 4, por cada cantidad de terreno) y falla si dos jugadores difieren más de 0.5 %. En la mesa rectangular de "Otro terreno" revisa 90 y el límite es 14 %. Otras pruebas mueven un objetivo o quitan una pieza y exigen que la medición lo note. En Volkus se revisan 22 mapas: piezas de la caja, giro correcto, pisos, puertas, pasos, medidas en pulgadas enteras, líneas entre zonas y diferencia entre jugadores.

## Límites

- El equilibrio es del mapa. No cuenta la facción, la iniciativa ni quién juega mejor.
- En "Otro terreno" quedan líneas de tiro abiertas entre zonas; ahí solo se busca que sean pocas.
- Un operativo más alto que 1.6" puede asomar sobre los escombros y el tramo medio de la Small Ruin F.
- De los parapetos de los Stronghold no hay medidas de cada ventana: el tramo con barrotes se cuenta como una sola.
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
9. Approved Ops 2026, mapas de Killzone: Volkus: https://assets.warhammer-community.com/eng_09-12_kill_team_approved_ops_2026_key_downloads_tournament_companion-vhztk7wb6x-msxmxtfjb5.pdf
