# Cotejo de las reglas básicas (etapa 12)

Lo que hace la app contra las reglas de Kill Team publicadas en Warhammer Community, leídas el 26 de diciembre de 2026.
La columna Estado describe la app **después** de las correcciones de esta etapa; lo que cambió está en "Corregido".

## Fuentes

| Clave | Documento | Fecha | Archivo en `assets.warhammer-community.com` |
|---|---|---|---|
| LITE | Lite Rules, 3 págs. | julio de 2025 | `eng_jul25_kt_lite_rules-jmjv4hdamy-qlsqxdf83p.pdf` |
| CRUL | Core Rules Update Log, 9 págs. | 2/12/2026 | `eng_02-12_kt_key_downloads_core_rules_update_log-jkflhrcqzs-zcnt2bj4j3.pdf` |
| UE | Universal Equipment, 7 págs. | 2/12/2026 | `eng_02-12_kt_key_downloads_universal_equipment-nyrjml8iwn-h7nplz9nod.pdf` |
| TC | Approved Ops 2026: Tournament Companion | 9/12/2026 | `eng_09-12_kill_team_approved_ops_2026_key_downloads_tournament_companion-vhztk7wb6x-msxmxtfjb5.pdf` |
| AOUL | Approved Ops Update Log | 2/12/2026 | `eng_02-12_kt_key_downloads_approved_ops_update_log-rceka2kege-xjccqr1ikd.pdf` |

**Límite del cotejo.** El Core Book completo no es descarga gratuita. Las Lite Rules son una versión simplificada, y el Update Log
solo trae los cambios. Lo que está únicamente en el libro se marca "sin verificar", aunque la app lo haga.

## Estados

- **bien**: la app lo aplica, o lo explica si es un texto, igual que la fuente leída.
- **mal**: contradice la fuente y sigue así; se dice por qué.
- **ausente**: la app no lo aplica, no lo impide o no lo explica.
- **manual**: se resuelve en la mesa y la app solo avisa o guarda el resultado.
- **sin verificar**: no hay texto oficial leído.
- "(corregido)": estaba mal y se arregló en esta etapa.

## Preparación, estrategia y PM

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Despliegue por tercios, redondeando hacia arriba y alternando desde quien tiene la iniciativa | bien | `src/lib/deployment.ts:90`, `src/components/entry/deploymentState.ts:26` | LITE 1 |
| Se despliega con orden de Ocultarse | bien | `supabase/migrations/20261216000001_kill_team_multiplayer.sql:74` | LITE 1 |
| Quien tiene la iniciativa elige zona | bien | `src/components/entry/InitiativeGate.tsx:95` | LITE 1 |
| La ronda 1 lleva dos sorteos: uno al azar para la zona y el despliegue, y otra tirada en la primera fase de Estrategia | **mal** | `src/components/entry/InitiativeScreen.tsx:63`: una sola tirada sirve para las dos cosas | LITE 1 |
| 4 puntos de inflexión | bien | `src/components/entry/InitiativeScreen.tsx:19`, `src/components/board/Scorebug.tsx:237` | LITE 1 |
| Cada ronda, el dado más alto decide quién tiene la iniciativa | bien | `src/components/entry/initiativeState.ts:126` | LITE 1 |
| Empate desde la ronda 2: decide quien no tenía la iniciativa | bien (corregido) | `src/components/entry/initiativeState.ts:118`, `supabase/migrations/20261226000001_iniciativa_elegida.sql:59` | LITE 1, CRUL 7 |
| Iniciativa con 3 o 4 jugadores | sin verificar | `src/components/entry/initiativeState.ts:120`: el empate se repite; las reglas son para dos | |
| 2 PM al empezar y 1 más para cada uno en la primera ronda | bien | `local-server/index.ts:1250`, `supabase/migrations/20261222000001_textos_registro.sql:426`: se entregan 3 juntos | LITE 1 |
| Después, 1 PM a quien tiene la iniciativa y 2 al rival | bien (corregido) | `supabase/migrations/20261226000001_iniciativa_elegida.sql:111` | LITE 1 |
| Ardides de estrategia por turnos hasta que todos pasan seguidos | bien | `src/lib/strategyPhase.ts:48`, `src/components/board/useBoardState.ts:530` | LITE 1 |
| Cada ardid, una vez por punto de inflexión | bien | `src/components/board/useBoardState.ts:486` | LITE 1 |
| Los ardides cuestan 1 PM | bien | `src/components/board/useBoardState.ts:499`; las excepciones de facción van en `src/lib/ployCost.ts` | LITE 1 |
| Ardides de tiroteo solo en la fase de Tiroteo, salvo que el ardid diga otra cosa | **ausente** | `src/components/board/useBoardState.ts:486`: no mira la fase, solo ordena la lista | LITE 1, CRUL 8 |
| Repetición de mando: 1 PM, un dado de ataque o defensa tras tirar, sin límite por ronda | bien | `src/lib/combatStages.ts:142` | LITE 1 |
| Precedencia: decide el jugador del agente activo y, si no, quien tiene la iniciativa | manual | sin código | CRUL 3 |

## Activación, acciones y contraacción

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Se alternan las activaciones; se salta a quien ya no tiene agentes listos | bien | `src/components/board/boardUtils.ts:125` | LITE 1 |
| Al activar se elige la orden | bien | `src/components/board/useBoardState.ts:588` | LITE 1 |
| No se gastan más PA que el LPA | bien en el modo completo; manual en el simplificado, que no cuenta PA | `src/components/board/AgentSheetData.tsx:100` | LITE 1 |
| LPA reducido a mitad de activación: solo se gasta hasta el nuevo valor y el cambio vale también para la siguiente | manual | `src/data/tokens.ts:115` | CRUL 8 |
| No repetir la misma acción en una activación, salvo permiso | **ausente** | `src/lib/operativeActions.ts:108`: las acciones comunes no llevan tope | LITE 1 |
| Reposicionar: 1 PA, hasta Mov, no con enemigo en zona de control, no con Cargar ni Retroceder | bien (texto y combinaciones); distancia manual | `src/data/glossary.ts:741`, `src/lib/operativeActions.ts:142` | LITE 1 |
| Correr: 1 PA, 3", sin trepar, no con Cargar | bien (texto y combinaciones); distancia manual | `src/data/glossary.ts:754` | LITE 1 |
| Retroceder: 2 PA, solo con enemigo en zona de control, no con Reposicionar ni Cargar | bien (texto y combinaciones); distancia manual | `src/data/glossary.ts:767` | LITE 1 |
| Cargar: 1 PA, Mov + 2", acaba en zona de control enemiga, no con Reposicionar, Correr ni Retroceder | bien (texto y combinaciones); distancia manual | `src/data/glossary.ts:780` | LITE 1 |
| Cargar: si entra en la zona de control de un enemigo sin otro agente propio, no puede salir de ella | **ausente** | `src/data/glossary.ts:780`: el texto no lo dice | LITE 1 |
| Oculto no carga | **ausente** como bloqueo; el texto lo dice | `src/lib/operativeActions.ts:108`, `src/data/glossary.ts:780` | LITE 1 |
| Oculto no dispara, salvo Silenciosa | bien | `src/data/combatRules.ts:193`, `src/components/board/OrderSheet.tsx:8` (texto corregido) | LITE 1, 3 |
| No disparar con un enemigo en zona de control | manual | `src/data/glossary.ts:793` | LITE 1 |
| Recoger y Colocar marcador | sin verificar | `src/data/glossary.ts:818` | |
| Contraacción: todos los tuyos agotados, rival con listos, agente agotado con orden de Trabarse, una vez por punto de inflexión | bien | `src/lib/kt24Rules.ts:119` | LITE 1, CRUL 3 |
| Contraacción: una acción gratis de 1 PA que no sea Guardia, y como mucho 2" | manual | `src/components/board/useBoardState.ts:594` solo marca que reaccionó; texto y registro corregidos en `src/data/glossary.ts:943` y `src/lib/backend.ts` | LITE 1, CRUL 3 |
| Coste modificado al contraactuar: se mira el coste ya cambiado | manual | sin código | CRUL 6 |
| Guardia y En guardia | **ausente** | `src/lib/officialRules.ts:49` tiene una función `canGuard` sin usar | CRUL 4, 6 y 8 |

## Disparo

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Blanco válido: visible y, si está Oculto, sin cobertura | bien para la orden y la cobertura; la visibilidad es manual | `src/lib/vantage.ts:33` | LITE 1, 2 |
| El blanco no puede estar en la zona de control de otro agente tuyo | manual (texto corregido) | `src/data/glossary.ts:793` | LITE 2 |
| 6 es crítico y 1 falla siempre | bien | `src/lib/kt24Rules.ts:379` | LITE 2 |
| 3 dados de defensa | bien | `src/lib/kt24Rules.ts:458` | LITE 2 |
| Cobertura: retiene un éxito normal sin tirarlo | bien | `src/lib/kt24Rules.ts:497` | LITE 2 |
| Cobertura: terreno intermedio en la zona de control del blanco y a más de 2" del tirador | manual (texto corregido) | `src/components/board/combat/CombatSetup.tsx:333`, `src/data/glossary.ts:976` | LITE 2 |
| Bloqueos: normal a normal, dos normales a un crítico, crítico a uno cualquiera | bien; la app los asigna sola con el menor daño | `src/lib/kt24Rules.ts:534` | LITE 2 |
| Daño normal y crítico de lo que no se bloquea | bien | `src/lib/kt24Rules.ts:639` | LITE 2 |
| Oscurecido: qué efecto tiene | sin verificar; la app descarta un éxito y trata los críticos como normales | `src/lib/kt24Rules.ts:417` | |
| El mismo terreno no da cobertura y oscurece a la vez; elige el defensor | manual (texto corregido) | `src/components/board/combat/CombatSetup.tsx:333` deja marcar las dos, porque pueden venir de piezas distintas | CRUL 3 |
| Un dado retenido sin tirar no se repite, y ninguno se repite dos veces | bien | `src/lib/powers.ts:60` | CRUL 6, 7 |
| Los cambios de atributos entran al acabar la acción; los de reglas de arma, al momento | manual | sin código | CRUL 3 |
| Elevado: Preciso contra un blanco más bajo, a partir de 2" y de 4" | sin verificar | `src/lib/vantage.ts:18` | |
| Elevado: la salvación por cobertura mejorada existe, Buscar ligera puede negarla y el Área la hereda | bien | `src/lib/vantage.ts:47`, `src/components/board/combat/useCombatFlow.ts:65` | CRUL 7 |
| Elevado: en qué consiste la salvación mejorada (un crítico o un éxito más) | sin verificar | `src/lib/vantage.ts:63` | |
| Disparar hacia arriba: la almena por encima de la línea, en la zona de control del blanco, es intermedia | **ausente** | anotado ya en `docs/HANDOFF.md` | CRUL 4 |

## Combate cuerpo a cuerpo

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Los dos eligen una de sus armas cuerpo a cuerpo | bien (corregido) | `src/components/board/combat/useCombatFlow.ts:70`, `src/components/board/combat/buildCombat.ts` | LITE 2 |
| Qué pasa si el atacado no lleva arma cuerpo a cuerpo | sin verificar en general; en la app no replica | `src/components/board/combat/useCombatFlow.ts:110` | |
| Empieza el atacante, se alternan y, si uno se queda sin éxitos, el otro gasta los suyos | bien | `src/lib/fight.ts:67` | LITE 2 |
| Golpear hace el daño normal o crítico | bien | `src/lib/fight.ts:178` | LITE 2 |
| Bloquear: normal a normal; crítico a uno cualquiera; dos normales no paran un crítico | bien | `src/lib/fight.ts:151` | LITE 2 |
| El combate acaba en cuanto cae uno | bien | `src/lib/fight.ts:90` | CRUL 3 |

## Heridas

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| "Injured" (Herido en la app): **menos** de la mitad de las heridas iniciales | bien (corregido el aviso, el color y el texto; el cálculo ya lo estaba) | `src/lib/kt24Rules.ts:70`, `src/lib/kt24Rules.ts:75` | LITE 2 |
| Herido: 2" menos de Movimiento y 1 peor en Impacto | bien | `src/lib/kt24Rules.ts:83`, `src/lib/kt24Rules.ts:87` | LITE 2 |
| Movimiento mínimo de 2" y LPA entre 1 y 4 al calcular la ficha | sin verificar | `src/lib/kt24Rules.ts:87` | |
| El cambio de LPA no pasa de 1 arriba o abajo | sin verificar | `src/lib/tokens.ts:56`, `src/components/board/useBoardState.ts:598` | |
| Incapacitado con 0 heridas | bien | `src/lib/kt24Rules.ts:79` | LITE 2 |
| Un incapacitado hace como mucho una acción gratis antes de retirarse, aunque luego se cure | manual | sin código | CRUL 3, 8 |
| "Wounded" (cualquier herida perdida) como estado aparte | **ausente** | la app usa Herido para "injured" | LITE 2 |

## Reglas de armas

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Preciso; dos veces cuenta como Preciso 2 | bien (texto ampliado) | `src/lib/kt24Rules.ts:157`, `src/data/glossary.ts:130` | LITE 3 |
| Equilibrado, Incesante, Implacable | bien | `src/lib/combatStages.ts:144` | LITE 3 |
| Área: a todos los visibles para el blanco principal, sin importar la orden; hereda cobertura y oscurecido | bien (texto corregido); quién está al alcance es manual | `src/components/board/combat/useCombatFlow.ts:57`, `src/data/glossary.ts:82` | LITE 3, CRUL 6 |
| Ráfaga: otros blancos válidos, no en zona de control de los tuyos | bien (texto corregido); quién está al alcance es manual | `src/components/board/combat/SpreadPrompt.tsx:32`, `src/data/glossary.ts:74` | LITE 3, CRUL 3 |
| Brutal | bien | `src/lib/fight.ts:151` | LITE 3 |
| Devastadora: daño inmediato por crítico retenido, sin gastar el dado | bien (texto corregido); con distancia, el daño a los demás es manual y la app lo recuerda | `src/lib/kt24Rules.ts:639`, `src/components/board/combat/CombatLive.tsx:121`, `src/lib/fight.ts:96`, `src/data/glossary.ts:98` | LITE 3 |
| Las defensas que rebajan un dado no rebajan Devastadora | bien | `src/lib/kt24Rules.ts:639`, `src/lib/fight.ts:96`: se suma aparte | CRUL 6 |
| Pesada: ni moverse antes ni después, también al contraactuar | manual (texto corregido) | `src/components/board/combat/weaponNotices.ts:10`, `src/data/glossary.ts:106` | LITE 3, CRUL 3 |
| Sobrecalentamiento: 1D6 por acción, con el Impacto ya modificado | bien | `src/lib/combatStages.ts:188`, `src/lib/kt24Rules.ts:521` | LITE 3, CRUL 8 |
| Letal | bien | `src/lib/kt24Rules.ts:379` | LITE 3 |
| Limitada | manual: avisa y no cuenta los usos; las granadas de equipo sí se cuentan | `src/components/board/combat/weaponNotices.ts:17` | LITE 3 |
| Penetración y Críticos de penetración | bien | `src/lib/kt24Rules.ts:458` | LITE 3 |
| Castigador, Desgarradora, Severo | bien (texto de Severo ampliado) | `src/lib/kt24Rules.ts:417` | LITE 3, CRUL 3 |
| Alcance | manual (texto corregido) | `src/components/board/combat/weaponNotices.ts:17`, `src/data/glossary.ts:10` | LITE 3, CRUL 6 |
| Saturación | bien | `src/lib/kt24Rules.ts:497` | LITE 3 |
| Buscar y Buscar ligera: no quitan la salvación por cobertura | bien | `src/lib/vantage.ts:33` | LITE 3 |
| Choque | bien | `src/lib/fight.ts:169` | LITE 3 |
| Silenciosa | bien | `src/data/combatRules.ts:193` | LITE 3 |
| Aturdidor: 1 LPA menos hasta acabar la siguiente activación | bien | `src/data/tokens.ts:115` | LITE 3 |

## Terreno y movimiento

La app no conoce posiciones ni distancias, así que nada de esto se aplica solo.

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Zona de control: 1", visible y mutua | manual | sin código | LITE 2 |
| Trepar y caer: se suma lo vertical y se redondea una vez | **ausente** | sin texto en la app | CRUL 9 |
| Saltar: hasta 4" en línea recta desde un elevado de más de 2" | **ausente** | sin texto en la app | CRUL 3 |
| Techo: por debajo pasan las peanas de 50 mm o menos y la ovalada de 60 x 35 mm | **ausente** | sin texto en la app | CRUL 3 |
| Terreno bloqueante: cuándo se interpone | **ausente** | sin texto en la app | CRUL 2 |
| Volkus: huecos bloqueantes, puertas, bidones, almenas rotas y nivel alto del Stronghold B | **ausente** como texto; el mapa dibuja las piezas y calcula líneas de tiro, sin cotejar aquí con estas erratas | `src/lib/volkus.ts`, `src/lib/mapSight.ts` | CRUL 1, 2, 4 y 5 |
| Definición base de Ligero, Pesado, Accesible, Insignificante y Expuesto | sin verificar | | |
| Gallowdark, Tomb World y Bheta-Decima | **ausente** | la app no ofrece esos mapas | CRUL 4, 8 |

## Equipo universal

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Depósito de munición, comunicaciones, minas, alambre, barricadas ligeras, pesada y portátil, carga de brecha | bien como texto; colocación y efecto manuales | `src/data/loadouts.ts:25` a `:88` | UE 1, 2, 3 y 6 |
| Escaleras: trepar cuenta 1" | texto **incompleto**: falta que la escalera esté en la zona de control durante toda la subida, y que se pueden atravesar | `src/data/loadouts.ts:61` | UE 2, 6 |
| Granadas de fragmentación y perforante, dos usos por partida | bien | `src/data/grenades.ts:27`, `src/lib/grenades.ts` | UE 2 |
| Aturdidora: 3+, o 2+ si es blanco válido | bien | `src/data/grenades.ts:35` | UE 2, 5 |
| Humo: oscurece y dura 1D3 activaciones | bien como texto; manual | `src/data/grenades.ts:33` | UE 4 |
| Humo: contra quien está dentro, Penetración 2 baja a 1 (salvo a 2" o menos) | **ausente** | `src/data/grenades.ts:33` no lo dice y la tirada no lo aplica | UE 4, 6 |

## Puntuación

| Regla | Estado | Dónde | Página oficial |
|---|---|---|---|
| Tabla de la operación de eliminación (Kill Op) | sin verificar | `src/lib/killOp.ts:32` | no está en TC ni en AOUL |

## Corregido en esta etapa

| Qué hacía | Qué hace ahora | Prueba |
|---|---|---|
| Biblioteca: Alcance, Ráfaga, Área, Devastadora, Pesada, Herido, cobertura, oscurecido y contraacción contradecían la regla o el propio motor | Textos según la fuente | `src/data/glossary.test.ts` |
| El aviso de Herido salía con la mitad exacta, y la barra se ponía roja ahí | Solo por debajo de la mitad | `src/lib/kt24Rules.test.ts` |
| El registro decía que la contraacción costaba LPA | Dice que es una acción de 1 PA gratis | sin prueba propia |
| Quien no llevaba arma cuerpo a cuerpo combatía con la de disparo, y se defendía con un perfil inventado (3 dados a 4+, daño 2/3) | No puede combatir ni replica. Afecta a tres agentes: el Cráneo-Tomo (Inquisitorial Agents), la Baliza Repetidora de Vox (Spectre Squad) y la Servotorreta (Tempestus Aquilons), cuyas fichas ya dicen que no replican | `src/components/board/combat/buildCombat.test.ts` |
| Con dos jugadores, el empate de iniciativa se repetía | Decide quien no la tenía en la ronda anterior | `src/components/entry/initiativeState.test.ts` |
| Si quien ganaba la tirada le daba la iniciativa al rival, los PM se repartían al revés | 1 PM a quien la recibe y 2 al otro | `src/lib/initiativeSql.test.ts` |

**Falta aplicar la migración** `supabase/migrations/20261226000001_iniciativa_elegida.sql` en Supabase. Hasta entonces, en línea
el empate se repite como antes y los PM siguen yendo a quien ganó la tirada.

## Decisiones de Emil: no se tocaron

| Idea | Qué dice la regla oficial | Página |
|---|---|---|
| Un crítico bloquea dos normales | Un crítico bloquea un éxito, normal o crítico. Al revés sí: al defender un disparo, dos normales paran un crítico | LITE 2 |
| Guardia para todos | Es una acción de Close Quarters (Gallowdark y Tomb World). Se pierde si el agente hace cualquier acción, se mueve o se vuelve a colocar; no se puede hacer al contraactuar; quien interrumpe con ella no contraactúa en ese punto de inflexión | CRUL 3, 4 |
| Ardid fijo antes de los dados | No hay una ventana fija. Repetición de mando se usa después de tirar. Los ardides de tiroteo no se usan fuera de la fase de Tiroteo salvo que lo digan | LITE 1, CRUL 8 |
| Turno de reacción general | No aparece en las fuentes leídas. Lo que hay es la contraacción, la réplica en combate, la interrupción de Guardia y las reglas de cada equipo | LITE 1 y 2, CRUL 3 y 4 |
| +1 PV por matar a mano | No aparece en las fuentes leídas. La tabla de eliminación oficial no está en un PDF gratuito | sin verificar |

## Pendiente, por orden de peso

1. Ronda 1 con dos sorteos de iniciativa. Cambia el flujo de entrada: necesita el sí de Emil.
2. Ardides de tiroteo cerrados fuera de su fase. Antes hay que revisar qué ardides dicen lo contrario.
3. Tope de una vez por activación en las acciones comunes, y Cargar bloqueado con orden de Ocultarse. Antes hay que listar los equipos con permiso para repetir o para cargar ocultos; si no, la app impediría jugadas legales.
4. Textos de trepar, caer, saltar, techo, bloqueante y las erratas de Volkus.
5. Humo contra Penetración 2, y el texto completo de las escaleras.
6. Vocabulario: la app llama "En guardia" y también "Trabarse" a la orden Engage, y En guardia es el estado oficial de la acción Guardia. "Herido" traduce "injured", cuando "wounded" es otra cosa.
7. Con el Core Book en la mano: oscurecido, elevado, límites de Movimiento y LPA, tipos de terreno, marcadores y la tabla de eliminación.
