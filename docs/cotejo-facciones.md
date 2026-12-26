# Cotejo de reglas de facción, ardides y equipo (etapa 13)

Valores de la app contra el PDF vigente de cada equipo en Warhammer Community (assets.warhammer-community.com,
descargados el 26 de diciembre de 2026), con su registro de cambios. La app resume cada texto con redacción propia.
Las páginas son las del PDF. Cuando una tarjeta y una errata posterior no coinciden, manda la errata (lo tachado en
el registro de cambios está retirado; pdftotext no lo muestra, se comprobó renderizando la página).
Cada fila de la tabla se corrigió o añadió: el texto completo está en `src/data/factionRealRosters.ts` (reglas y
ardides) y `src/data/loadouts.ts` (equipo y elecciones). Todos los ardides cuestan 1 PM.

## Elucidian Starstriders

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Apoyo Orbital, Séquito de élite | Warrant of Trade: Patente de corso | 4 |
| Regla de facción | no estaba | Privateer Support Assets: Apoyos corsarios de la nave | 5 |
| Ardid de estrategia `strat-1` | Patente de Corso: Gana +1 PM adicional o repite tu tirada de iniciativa gracias a la red de sensores orbitales. | Lethal Proximity: Proximidad letal | 5 |
| Ardid de estrategia `strat-2` | Disciplina de abordaje: Las armas de los Voidsmen ganan Equilibrado al disparar a objetivos a 6" o menos. | Stake Claim: Reclamar | 5 |
| Ardid de estrategia `strat-5` | no estaba | Undaunted Explorers: Exploradores impávidos | 6 |
| Ardid de estrategia `strat-6` | no estaba | Quick March: Marcha rápida | 6 |
| Ardid de tiroteo `fire-3` | Salva orbital de precisión: Dispara con el apoyo orbital ignorando cobertura ligera contra un blanco visible para Elucia. | Combined Arms: Armas combinadas | 6 |
| Ardid de tiroteo `fire-4` | Intercepción letal: La Asesina del Culto de la Muerte golpea primero incluso cuando el enemigo inició el combate. | Survivalist: Superviviente | 6 |
| Ardid de tiroteo `fire-7` | no estaba | Great Endurance: Gran resistencia | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Well-Drilled: Bien adiestrados | 7 |
| Equipo `es-armoured-undersuit` | no estaba | Armoured Undersuit: Mono blindado | 7 |
| Equipo `es-hot-shot-capacitor-packs` | no estaba | Hot Shot Capacitor Packs: Condensadores de alta potencia | 7 |
| Equipo `es-improved-coordinates-uplink` | no estaba | Improved Coordinates Uplink: Enlace de coordenadas mejorado | 8 |
| Equipo `es-rapid-gunnery` | no estaba | Rapid Gunnery: Artillería rápida | 8 |
| Errata, Reputación que mantener (Elucia Vhane) | hasta 4 usos | hasta 5 usos en vez de 4 | 9 |
| Errata, Compañero leal (Cánido) | sin cambio de orden | puede cambiar su orden a En guardia para Cargar | 9 |

Queda como texto: apoyos de la nave (no son armas seleccionables), Patente de corso y ardides.

## Gellerpox Infected

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Tecnoplaga de Nurgle, Cuerpo pútrido | Techno-Curse: Tecnomaldición | 4 |
| Regla de facción | no estaba | Mutoid Vermin: Alimañas mutoides | 5 |
| Regla de facción | no estaba | Nightmare Hulks: Moles de pesadilla | 5 |
| Regla de facción | no estaba | Revoltingly Resilient: Resistencia repugnante | 5 |
| Ardid de estrategia `strat-1` | Marea de inmundicia: Las alimañas y mutantes pueden avanzar 2" adicionales y ganar Desgarradora en combate. | Plagueridden Determination: Determinación plagosa | 6 |
| Ardid de estrategia `strat-2` | Bendición de la Gellerpox: Los Hulks Pesadilla recuperan 1D3 heridas y mejoran su salvación contra armas sin Penetración. | Blessings of Infection: Bendiciones de la infección | 6 |
| Ardid de estrategia `strat-5` | no estaba | Drawn to the Hum: Atraídos por el zumbido | 6 |
| Ardid de estrategia `strat-6` | no estaba | Rust Emanations: Emanaciones de óxido | 6 |
| Ardid de tiroteo `fire-3` | Aplastamiento monstruoso: Inflige 1D3 heridas mortales al instante cuando un Hulk finaliza una carga en zona de control. | Revolting Technology: Tecnología repugnante | 7 |
| Ardid de tiroteo `fire-4` | Nube de esporas: Considera Oscurecido a un Hulk aliado hasta el final de la secuencia de disparo enemiga. | Barge: Embestida | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Putrescent Demise: Muerte putrescente | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Frightening Onslaught: Acometida aterradora | 7 |
| Equipo `gp-mutoid-vermin` | no estaba | Mutoid Vermin: Alimañas mutoides | 8 |
| Equipo `gp-polluted-stockpile` | no estaba | Polluted Stockpile: Arsenal contaminado | 8 |
| Equipo `gp-mutated-symptoms` | no estaba | Mutated Symptoms: Síntomas mutados | 8 |
| Equipo `gp-plague-bellows` | no estaba | Plague Bellows: Fuelles de plaga | 8 |
| Elección previa `gp-barrelwarp` | no estaba | Barrelwarp: Deformacañones | 4 |
| Elección previa `gp-screaming-rustspikes` | no estaba | Screaming Rustspikes: Púas chirriantes | 4 |
| Elección previa `gp-viral-vox-static` | no estaba | Viral Vox-static: Estática vox viral | 4 |

## Blooded

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Sed de Sangre, Bajo la mirada oscura | Blooded: Los Sangrientos | 5 |
| Ardid de estrategia `strat-1` | Ofrenda impía: Sacrifica un soldado herido para ganar inmediatamente 2 fichas de Sed de Sangre y +1 PM. | Glory Kill: Muerte gloriosa | 6 |
| Ardid de estrategia `strat-2` | Crueldad desatada: Tus agentes Sangrientos ganan Equilibrado al disparar o combatir contra enemigos ya heridos. | Reckless Aspirant: Aspirante temerario | 6 |
| Ardid de estrategia `strat-5` | no estaba | Malevolent Grit: Tesón malévolo | 6 |
| Ardid de estrategia `strat-6` | no estaba | Bitter Demise: Muerte amarga | 7 |
| Ardid de tiroteo `fire-3` | ¡Mátalos a todos!: Cuando un aliado queda incapacitado en combate cercano, un Sangriento cercano realiza una carga gratuita. | Callous Disregard: Desprecio despiadado | 7 |
| Ardid de tiroteo `fire-4` | Escudo de carne: Desvía un impacto recibido hacia un soldado amigo adyacente en lugar del líder. | Dark Favour: Favor oscuro | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Moment of Repute: Momento de renombre | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Reward Earned: Recompensa ganada | 7 |
| Equipo `bl-chaos-sigil` | no estaba | Chaos Sigil: Sigilo del Caos | 8 |
| Equipo `bl-sinister-trophies` | no estaba | Sinister Trophies: Trofeos siniestros | 8 |
| Equipo `bl-symbols-of-bloody-worship` | no estaba | Symbols of Bloody Worship: Símbolos de culto sangriento | 8 |
| Equipo `bl-wicked-blades` | no estaba | Wicked Blades: Hojas perversas | 9 |

## Exaction Squad

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Lex Imperialis, Arresto y coerción | Ruthless Efficiency: Eficiencia implacable | 5 |
| Regla de facción | no estaba | Marked for Justice: Señalado por la justicia | 5 |
| Regla de facción | no estaba | Repress: Reprimir | 5 |
| Ardid de estrategia `strat-1` | Orden de ejecución: Marca un objetivo enemigo como prioritario; tus Arbites ganan Incesante al dispararle o combatirle. | Guilt Reveals Itself: La culpa se revela | 6 |
| Ardid de estrategia `strat-2` | Muro de escudos: Los agentes con escudo de asalto mejoran su salvación en +1 frente a disparos frontales. | Inviolate Jurisdiction: Jurisdicción inviolable | 6 |
| Ardid de estrategia `strat-5` | no estaba | Dispense Justice: Impartir justicia | 6 |
| Ardid de estrategia `strat-6` | no estaba | Terminal Decree: Decreto terminal | 7 |
| Ardid de tiroteo `fire-3` | Fuego de contención: Dispara con una escopeta de combate contra un enemigo que acabe de terminar un movimiento a 6". | Long Arm of the Emperor's Law: El largo brazo de la ley del Emperador | 7 |
| Ardid de tiroteo `fire-4` | ¡En nombre de la Lex!: Impide que un enemigo en zona de control de un Arbites realice la acción de Retroceder. | Exact Punishment: Castigo exacto | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Brutal Backup: Refuerzo brutal | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Execution Order: Orden de ejecución | 8 |
| Equipo `ex-reinforced-mirror-visor` | no estaba | Reinforced Mirror-Visor: Visor espejo reforzado | 8 |
| Equipo `ex-manacles` | no estaba | Manacles: Grilletes | 8 |
| Equipo `ex-strobing-phosphor-lumen` | no estaba | Strobing Phosphor-Lumen: Lumen estroboscópico | 8 |
| Equipo `ex-special-issue-shells` | no estaba | Special Issue Shells: Cartuchos especiales | 9 |

## Death Korps

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Órdenes de Guardia, Estoicismo de Krieg | Guardsmen Orders: Órdenes de la Guardia | 5 |
| Regla de facción | no estaba | Death Korps Kill Team: Selección del comando | 5 |
| Ardid de estrategia `strat-1` | ¡Fijen bayonetas!: Todas las armas cuerpo a cuerpo del comando ganan Equilibrado y +1 al daño normal tras Cargar. | Siege Warfare: Guerra de asedio | 6 |
| Ardid de estrategia `strat-2` | ¡Caven trincheras!: Los soldados con orden de Ocultarse retienen automáticamente un dado de defensa adicional en cobertura. | Take Cover: ¡A cubierto! | 6 |
| Ardid de estrategia `strat-5` | no estaba | Clear the Line: Despejar la línea | 7 |
| Ardid de estrategia `strat-6` | no estaba | Regroup: Reagrupamiento | 7 |
| Ardid de tiroteo `fire-3` | En la vida, vergüenza: Un soldado incapacitado realiza inmediatamente un disparo o golpe gratuito antes de ser retirado. | In Life, Shame: En la vida, vergüenza | 8 |
| Ardid de tiroteo `fire-4` | Fuego de artillería coordinado: Otorga Saturación a los ataques contra un enemigo marcado por tu Observador. | In Death, Atonement: En la muerte, expiación | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Inspirational Leadership: Liderazgo inspirador | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Combined Arms: Armas combinadas | 7 |
| Equipo `dk-chronometer` | no estaba | Chronometer: Cronómetro | 8 |
| Equipo `dk-comm-beads` | no estaba | Comm-Beads: Microcomunicadores | 8 |
| Equipo `dk-hand-axes` | no estaba | Hand Axes: Hachas de mano | 9 |
| Equipo `dk-gas-bombardment` | no estaba | Gas Bombardment: Bombardeo de gas | 9 |

Pendiente: la selección oficial de Death Korps es de 14 agentes (pág. 5) y la app juega con 10; los ardides a 0 PM por dejar Soldados fuera no tienen selector.

## Hunter Clade

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Imperativos Doctrinales, Red de datos Skitarii | Doctrina Imperatives: Imperativos doctrinales | 5 |
| Ardid de estrategia `strat-1` | Sobrecarga doctrinal: Anula la penalización del Imperativo Doctrinal activo para todo tu comando durante este turno. | Debilitating Irradiation: Irradiación debilitante | 6 |
| Ardid de estrategia `strat-2` | Acecho sicario: Tus Sicarios pueden cambiar su orden gratuitamente tras realizar una acción de Reposicionar. | Neurostatic Interference: Interferencia neurostática | 6 |
| Ardid de estrategia `strat-5` | no estaba | Scouting Protocol: Protocolo de exploración | 7 |
| Ardid de estrategia `strat-6` | no estaba | Accelerant Agents: Agentes aceleradores | 7 |
| Ardid de tiroteo `fire-3` | Protocolo de asalto neurobinario: Un Sicario gana +1 ataque y Letal 5+ en combate cercano contra enemigos heridos. | Control Edict: Edicto de control | 7 |
| Ardid de tiroteo `fire-4` | Calibración de Auspex: Ignora la cobertura y el estado Oscurecido del blanco al disparar con un Skitarii. | Scrapcode Overload: Sobrecarga de código basura | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Command Override: Anulación de mando | 8 |
| Ardid de tiroteo `fire-8` | no estaba | Omnissiah's Imperative: Imperativo del Omnissiah | 8 |
| Equipo `hc-rad-bombardment` | no estaba | Rad Bombardment: Bombardeo radiactivo | 8 |
| Equipo `hc-redundancy-systems` | no estaba | Redundancy Systems: Sistemas redundantes | 9 |
| Equipo `hc-refractor-field` | no estaba | Refractor Field: Campo refractor | 9 |
| Equipo `hc-extremis-mind-link` | no estaba | Extremis Mind-Link: Vínculo mental extremis | 9 |
| Elección previa `hc-protector` | no estaba | Protector Imperative: Protector | 6 |
| Elección previa `hc-conqueror` | no estaba | Conqueror Imperative: Conquistador | 6 |
| Elección previa `hc-bulwark` | no estaba | Bulwark Imperative: Baluarte | 6 |
| Elección previa `hc-aggressor` | no estaba | Aggressor Imperative: Agresor | 6 |

## Kommandos

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Astutos pero Brutales, Especialistas del Kañón | Throat Slittas: Degolladores | 4 |
| Ardid de estrategia `strat-1` | ¡Waaagh! Snikrot: Durante este punto de inflexión, tus Kommandos ganan Equilibrado en todos sus combates cuerpo a cuerpo. | Dakka! Dakka! Dakka!: ¡Dakka, dakka, dakka! | 4 |
| Ardid de estrategia `strat-2` | ¡Ezto ez un truko!: Un Kommando en cobertura ignora el primer impacto normal recibido en cada disparo. | Waaagh!: ¡Waaagh! | 5 |
| Ardid de estrategia `strat-5` | no estaba | Skulk About: Escabullirse | 5 |
| Ardid de estrategia `strat-6` | no estaba | Sssshhhh!: ¡Shhhh! | 5 |
| Ardid de tiroteo `fire-3` | ¡Por Gorko (o Morko)!: Al quedar incapacitado en combate, un Kommando golpea con un dado adicional antes de retirarse. | Just a Scratch: Solo un rasguño | 5 |
| Ardid de tiroteo `fire-4` | ¡Kargad chikoz!: Suma +2" a la distancia de carga de un Kommando oculto que asalte desde terreno pesado. | Krump 'Em!: ¡A por ellos! | 6 |
| Ardid de tiroteo `fire-7` | no estaba | Kunnin' but Brutal: Astutos pero brutales | 6 |
| Ardid de tiroteo `fire-8` | no estaba | Shake It Off: Sacudírselo | 6 |
| Equipo `km-choppas` | no estaba | Choppas: Choppas | 6 |
| Equipo `km-dynamite` | no estaba | Dynamite: Dinamita | 7 |
| Equipo `km-harpoon` | no estaba | Harpoon: Arpón | 7 |
| Equipo `km-collapsible-stocks` | no estaba | Collapsible Stocks: Culatas plegables | 7 |

## Legionaries

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Marcas de los Dioses Oscuros, Veteranos de la Larga Guerra | Marks of Chaos: Marcas del Caos | 4 |
| Regla de facción | no estaba | Astartes: Astartes | 6 |
| Ardid de estrategia `strat-1` | Furia eterna: Los Legionarios marcados por Khorne o Slaanesh ganan Incesante en combate cuerpo a cuerpo. | Blood for the Blood God: Sangre para el Dios de la Sangre | 6 |
| Ardid de estrategia `strat-2` | Miasma y hechicería: Los Legionarios de Nurgle o Tzeentch reducen en 1 la Penetración sufrida o repiten un dado. | Implacable: Implacables | 6 |
| Ardid de estrategia `strat-5` | no estaba | Quicksilver Speed: Velocidad de mercurio | 7 |
| Ardid de estrategia `strat-6` | no estaba | Fickle Fates: Hados volubles | 7 |
| Ardid de tiroteo `fire-3` | Muerte al Falso Emperador: Repite todos los dados de ataque fallidos en combate contra enemigos del Imperium. | Unending Bloodshed: Carnicería sin fin | 7 |
| Ardid de tiroteo `fire-4` | Dádiva oscura: Al eliminar a un enemigo, el Legionario recupera 1D3 heridas y gana +1 PA temporal. | Mutability and Change: Mutabilidad y cambio | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Malignant Aura: Aura maligna | 8 |
| Ardid de tiroteo `fire-8` | no estaba | Sickening Captivation: Cautivación nauseabunda | 8 |
| Equipo `lg-warded-armour` | no estaba | Warded Armour: Armadura protegida | 8 |
| Equipo `lg-tainted-rounds` | no estaba | Tainted Rounds: Munición mancillada | 8 |
| Equipo `lg-chaos-talismans` | no estaba | Chaos Talismans: Talismanes del Caos | 9 |
| Equipo `lg-malefic-blades` | no estaba | Malefic Blades: Hojas maléficas | 9 |

## Novitiates

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Actos de Fe, Devoción incandescente | Acts of Faith: Actos de fe | 5 |
| Ardid de estrategia `strat-1` | Milagro del Emperador: Gana 1D3 puntos de Fe adicionales en la fase de estrategia para todo tu comando. | Ardent Vengeance: Venganza ardiente | 6 |
| Ardid de estrategia `strat-2` | Defensoras de la Fe: Mejora la salvación de tus Noviciadas en marcadores de objetivo mediante fervor sagrado. | Defenders of the Faith: Defensoras de la fe | 6 |
| Ardid de estrategia `strat-5` | no estaba | Blessed Rejuvenation: Rejuvenecimiento bendito | 6 |
| Ardid de estrategia `strat-6` | no estaba | Righteous Advance: Avance justiciero | 6 |
| Ardid de tiroteo `fire-3` | Golpe de redención: Gasta puntos de Fe para ascender un dado de ataque en combate a éxito crítico. | Glorious Martyrdom: Martirio glorioso | 7 |
| Ardid de tiroteo `fire-4` | Intercesión sagrada: Evita la primera baja de una Noviciada cercana dejándola con 1 herida restante. | Blazing Inferno: Infierno ardiente | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Blinding Aura: Aura cegadora | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Guided by Faith: Guiada por la fe | 7 |
| Equipo `nv-icon-of-faith` | no estaba | Icon of Faith: Icono de fe | 8 |
| Equipo `nv-sanctified-rounds` | no estaba | Sanctified Rounds: Munición santificada | 8 |
| Equipo `nv-auto-chastisers` | no estaba | Auto-Chastisers: Autocastigadores | 8 |
| Equipo `nv-holy-embrocations` | no estaba | Holy Embrocations: Ungüentos sagrados | 8 |

## Pathfinders

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Marcadores Telemétricos, El Arte de la Guerra | Markerlights: Marcadores láser | 6 |
| Regla de facción | no estaba | Pulse weapons: Armas de pulso | 6 |
| Ardid de estrategia `strat-1` | Fuego coordinado Mont'ka: Los Rastreadores que reposicionen ganan Equilibrado con sus carabinas de pulso a 6". | Recon Sweep: Barrido de reconocimiento | 7 |
| Ardid de estrategia `strat-2` | Emboscada Kauyon: Los Rastreadores inmóviles ganan Incesante frente a enemigos con marcadores telemétricos. | Suppressing Fire: Fuego de supresión | 7 |
| Ardid de estrategia `strat-5` | no estaba | Bonded: Vinculados | 8 |
| Ardid de estrategia `strat-6` | no estaba | Take Cover: ¡A cubierto! | 8 |
| Ardid de tiroteo `fire-3` | Red de drones: Transfiere un impacto sufrido por un Rastreador a un dron aliado a 3" o menos. | A Worthy Cause: Una causa digna | 8 |
| Ardid de tiroteo `fire-4` | Señal telemétrica digna: Añade 2 marcadores telemétricos extra a un blanco visible tras activar al Especialista en Comunicaciones. | Supporting Fire: Fuego de apoyo | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Saviour Protocols: Protocolos de salvación | 9 |
| Ardid de tiroteo `fire-8` | no estaba | Point-Blank Fusillade: Descarga a quemarropa | 9 |
| Equipo `pf-target-analysis-optic` | no estaba | Target Analysis Optic: Óptica de análisis de blancos | 9 |
| Equipo `pf-high-intensity-markerlight` | no estaba | High-Intensity Markerlight: Marcador láser de alta intensidad | 9 |
| Equipo `pf-photon-grenade` | no estaba | Photon Grenade: Granada de fotones | 10 |
| Equipo `pf-orbital-survey-uplink` | no estaba | Orbital Survey Uplink: Enlace de reconocimiento orbital | 10 |

Queda como texto: dinamita (un uso por batalla) y culatas plegables de Kommandos; Marcas del Caos de Legionaries (se eligen por agente y no hay selector); actos de fe y fichas de Marcador láser (sin contador automático).

## Phobos Strike Team

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Guerra de Guerrilla, Especialistas Phobos | Omni-scrambler: Inhibidor omnidireccional | 5 |
| Regla de facción | no estaba | Terror: Terror | 5 |
| Regla de facción | no estaba | Astartes: Astartes | 6 |
| Regla de facción | no estaba | Multi-spectrum Array: Matriz multiespectro | 6 |
| Ardid de estrategia `strat-6` | no estaba | Guerrilla Warfare: Guerra de guerrillas | 6 |
| Ardid de estrategia `strat-1` | Vanguardia: Tus agentes Phobos ignoran terreno ligero al mover y suman +1" a Reposicionar. | And They Shall Know No Fear: Y no conocerán el miedo | 7 |
| Ardid de estrategia `strat-2` | Doctrina de sigilo: Los Phobos con orden de Ocultarse retienen un éxito de defensa adicional en cobertura. | Deadly Shots: Disparos mortales | 7 |
| Ardid de estrategia `strat-5` | no estaba | Lethal Assaults: Asaltos letales | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Patient Ambush: Emboscada paciente | 7 |
| Ardid de tiroteo `fire-3` | Fuego de supresión táctico: Un agente en Guardia dispara inmediatamente aunque tenga orden de Ocultarse. | Critical Shot: Disparo crítico | 8 |
| Ardid de tiroteo `fire-4` | Desenganche táctico: Retrocede hasta 3" tras combatir cuerpo a cuerpo para evitar quedar expuesto. | Transhuman Physiology: Fisiología transhumana | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Stealth Assault: Asalto sigiloso | 8 |
| Equipo `ps-purity-seals` | no estaba | Purity Seals: Sellos de pureza | 8 |
| Equipo `ps-additional-utility-grenades` | no estaba | Additional Utility Grenades: Granadas utilitarias adicionales | 9 |
| Equipo `ps-combat-blades` | no estaba | Combat Blades: Cuchillas de combate | 9 |
| Equipo `ps-special-issue-ammunition` | no estaba | Special Issue Ammunition: Munición especial | 9 |

## Void-Dancer Troupe

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Saedath Teatral, Cinturones Flip-Belt | Saedath: Saedath | 3 |
| Regla de facción | no estaba | Harlequin's Panoply: Panoplia arlequín | 4 |
| Ardid de estrategia `strat-1` | Crescendo de Cegorach: Todos los Arlequines ganan +1" de Movimiento y Equilibrado en combate este turno. | Darting Salvo: Salva fugaz | 4 |
| Ardid de estrategia `strat-2` | Ilusión prismática: Los disparos realizados a más de 6" contra tus Arlequines sufren Oscurecimiento. | Rising Crescendo: Crescendo creciente | 4 |
| Ardid de estrategia `strat-5` | no estaba | Prismatic Blur: Borrón prismático | 4 |
| Ardid de estrategia `strat-6` | no estaba | Cegorach's Jest: La broma de Cegorach | 5 |
| Ardid de tiroteo `fire-3` | Acto culminante: Completa inmediatamente el Saedath realizando una segunda carga o golpe crítico. | Murderous Entrance: Entrada asesina | 5 |
| Ardid de tiroteo `fire-4` | Cortina de sombras: El Vidente de Sombras anula la línea visual hacia un Arlequín aliado hasta la próxima activación. | The Curtain Falls: Cae el telón | 5 |
| Ardid de tiroteo `fire-7` | no estaba | Elusive Target: Blanco esquivo | 5 |
| Ardid de tiroteo `fire-8` | no estaba | Domino Field: Campo dominó | 6 |
| Equipo `vd-wraithbone-talisman` | no estaba | Wraithbone Talisman: Talismán de hueso espectral | 6 |
| Equipo `vd-shrieker-toxin-rounds` | no estaba | Shrieker Toxin Rounds: Munición tóxica chillona | 6 |
| Equipo `vd-death-mask` | no estaba | Death Mask: Máscara mortuoria | 6 |
| Equipo `vd-understudys-mask` | no estaba | Understudy's Mask: Máscara del suplente | 7 |

## Warpcoven

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Hechicería de Tzeentch, Todo es Polvo | Boons of Tzeentch: Dones de Tzeentch | 5 |
| Regla de facción | no estaba | Astartes: Astartes | 6 |
| Ardid de estrategia `strat-1` | Bendición del Arquitecto: Lanza un poder psíquico adicional sin coste de PA durante la activación de un Hechicero. | Aetherial Warding: Protección etérea | 6 |
| Ardid de estrategia `strat-2` | Salva infernal: Los bólteres infernales de los Marines Rúbrica ganan Incesante. | Fate Itself Is My Weapon: El destino es mi arma | 7 |
| Ardid de estrategia `strat-5` | no estaba | Brotherhood of Sorcerers: Hermandad de hechiceros | 7 |
| Ardid de estrategia `strat-6` | no estaba | Savage Herd: Manada salvaje | 7 |
| Ardid de tiroteo `fire-3` | Reflejo temporal: Repite todos los dados de defensa de un Hechicero frente a un ataque enemigo. | All Is Dust: Todo es polvo | 7 |
| Ardid de tiroteo `fire-4` | Furia Tzaangor: Un Tzaangor gana Letal 5+ y +1 daño crítico al cargar junto a un Hechicero. | Capricious Plan: Plan caprichoso | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Psychic Cabal: Cábala psíquica | 8 |
| Ardid de tiroteo `fire-8` | no estaba | Mutant Herd: Manada mutante | 8 |
| Equipo `wc-ensorcelled-rounds` | no estaba | Ensorcelled Rounds: Munición hechizada | 8 |
| Equipo `wc-daemonmaw-weapons` | no estaba | Daemonmaw Weapons: Armas fauces demoníacas | 9 |
| Equipo `wc-arcane-robes` | no estaba | Arcane Robes: Túnicas arcanas | 9 |
| Equipo `wc-sorcerous-scrolls` | no estaba | Sorcerous Scrolls: Pergaminos hechiceros | 9 |
| Elección previa `wc-destiny-sight` | no estaba | Incorporeal Sight: Visión incorpórea | 5 |
| Elección previa `wc-destiny-time` | no estaba | Time-Walk: Caminar en el tiempo | 5 |
| Elección previa `wc-destiny-echoes` | no estaba | Echoes from the Warp: Ecos de la disformidad | 5 |
| Elección previa `wc-destiny-swell` | no estaba | Warp Swell: Oleada disforme | 5 |
| Elección previa `wc-destiny-appendage` | no estaba | Mutant Appendage: Apéndice mutante | 5 |
| Elección previa `wc-destiny-flight` | no estaba | Immaterial Flight: Vuelo inmaterial | 6 |
| Elección previa `wc-destiny-fate` | no estaba | Twist of Fate: Giro del destino | 6 |
| Elección previa `wc-destiny-astral` | no estaba | Astral Bombardment: Bombardeo astral | 6 |
| Elección previa `wc-destiny-master` | no estaba | Master of the Immaterium: Maestro del inmaterium | 6 |
| Elección previa `wc-tempyrion-sight` | no estaba | Incorporeal Sight: Visión incorpórea | 5 |
| Elección previa `wc-tempyrion-time` | no estaba | Time-Walk: Caminar en el tiempo | 5 |
| Elección previa `wc-tempyrion-echoes` | no estaba | Echoes from the Warp: Ecos de la disformidad | 5 |
| Elección previa `wc-tempyrion-swell` | no estaba | Warp Swell: Oleada disforme | 5 |
| Elección previa `wc-tempyrion-appendage` | no estaba | Mutant Appendage: Apéndice mutante | 5 |
| Elección previa `wc-tempyrion-flight` | no estaba | Immaterial Flight: Vuelo inmaterial | 6 |
| Elección previa `wc-tempyrion-fate` | no estaba | Twist of Fate: Giro del destino | 6 |
| Elección previa `wc-tempyrion-astral` | no estaba | Astral Bombardment: Bombardeo astral | 6 |
| Elección previa `wc-tempyrion-master` | no estaba | Master of the Immaterium: Maestro del inmaterium | 6 |
| Elección previa `wc-warpfire-sight` | no estaba | Incorporeal Sight: Visión incorpórea | 5 |
| Elección previa `wc-warpfire-time` | no estaba | Time-Walk: Caminar en el tiempo | 5 |
| Elección previa `wc-warpfire-echoes` | no estaba | Echoes from the Warp: Ecos de la disformidad | 5 |
| Elección previa `wc-warpfire-swell` | no estaba | Warp Swell: Oleada disforme | 5 |
| Elección previa `wc-warpfire-appendage` | no estaba | Mutant Appendage: Apéndice mutante | 5 |
| Elección previa `wc-warpfire-flight` | no estaba | Immaterial Flight: Vuelo inmaterial | 6 |
| Elección previa `wc-warpfire-fate` | no estaba | Twist of Fate: Giro del destino | 6 |
| Elección previa `wc-warpfire-astral` | no estaba | Astral Bombardment: Bombardeo astral | 6 |
| Elección previa `wc-warpfire-master` | no estaba | Master of the Immaterium: Maestro del inmaterium | 6 |

## Wyrmblade

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Sombra del Culto, Agentes Asesinos | Familiar Territory: Territorio conocido | 5 |
| Regla de facción | no estaba | Cult Agent: Agente del culto | 6 |
| Regla de facción | no estaba | Cult Ambush: Emboscada del culto | 6 |
| Ardid de estrategia `strat-1` | Desde las alcantarillas: Despliega hasta dos Neófitos desde los bordes laterales durante el punto de inflexión 1. | The Day Is at Hand: El día está cerca | 6 |
| Ardid de estrategia `strat-2` | Fuego de emboscada: Tus Neófitos ganan Equilibrado al disparar contra enemigos que ya movieron este turno. | Crossfire: Fuego cruzado | 6 |
| Ardid de estrategia `strat-5` | no estaba | One with the Shadows: Uno con las sombras | 7 |
| Ardid de estrategia `strat-6` | no estaba | Divert and Disappear: Desviar y desaparecer | 7 |
| Ardid de tiroteo `fire-3` | Duelo del Kelermorph: Dispara gratuitamente con todas las pistolas del Kelermorph cuando un enemigo se acerque a 6". | A Plan Generations in the Making: Un plan de generaciones | 8 |
| Ardid de tiroteo `fire-4` | Guardia del Locus: El Locus intercepta un combate cercano dirigido a un especialista amigo adyacente. | Slink Into Darkness: Deslizarse en la oscuridad | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Coiled Serpent: Serpiente enroscada | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Unquestioning Loyalty: Lealtad incuestionable | 8 |
| Equipo `wy-blasting-charges` | no estaba | Blasting Charges: Cargas de demolición | 8 |
| Equipo `wy-cult-knives` | no estaba | Cult Knives: Cuchillos del culto | 8 |
| Equipo `wy-explosive-traps` | no estaba | Explosive Traps: Trampas explosivas | 9 |
| Equipo `wy-spotlights` | no estaba | Spotlights: Focos | 9 |

## Farstalker Kinband

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Bribones y Mercenarios, Contrato de Caza | Farstalker: Acechante lejano | 5 |
| Ardid de estrategia `strat-1` | Paso furtivo: Todos los agentes Kroot pueden realizar una acción de Reposicionar gratuita de hasta 3" al inicio del turno. | Cut-Throats: Degolladores | 6 |
| Ardid de estrategia `strat-2` | Frenesí carroñero: Al incapacitar a un enemigo en combate, el Kroot recupera 1D3 heridas y gana Equilibrado. | Rogue: Canallas | 6 |
| Ardid de estrategia `strat-5` | no estaba | Prey: Presa | 6 |
| Ardid de estrategia `strat-6` | no estaba | Bound: Saltarines | 6 |
| Ardid de tiroteo `fire-3` | Trampa de caza: Detén el movimiento de carga de un rival a 3" mediante disparo defensivo o bola de caza. | Savage Ambush: Emboscada salvaje | 7 |
| Ardid de tiroteo `fire-4` | Cazador en las sombras: Conserva automáticamente un crítico en defensa cuando disparan contra un Kroot en cobertura. | Slip Away: Escurrirse | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Poach: Caza furtiva | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Vengeance for the Kinband: Venganza de la banda | 7 |
| Equipo `fk-piercing-shot` | no estaba | Piercing Shot: Disparo perforante | 8 |
| Equipo `fk-toxin-shot` | no estaba | Toxin Shot: Disparo tóxico | 8 |
| Equipo `fk-meat` | no estaba | Meat: Carne | 8 |
| Equipo `fk-trophy` | no estaba | Trophy: Trofeo | 8 |

Queda como texto: Alegoría y Papel protagonista de la Void-Dancer Troupe (se eligen como gambito), Dones de Warpcoven (la app no impide repetirlos entre hechiceros ni aplica sus cambios de arma), Fauces demoníacas, Disparo perforante y tóxico de Farstalker, Territorio conocido y Trampas explosivas de Wyrmblade.

## Fellgor Ravagers

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Frenesí Bestial, Furia de la manada | Frenzy: Frenesí | 4 |
| Ardid de estrategia `strat-1` | Estampida salvaje: Tus Fellgor pueden mover +1" adicional al realizar Cargar o Reposicionar hacia el enemigo. | Violent Temperament: Temperamento violento | 5 |
| Ardid de estrategia `strat-2` | Piel curtida en la Disformidad: Ignora el primer punto de daño sufrido por cada Fellgor en cada secuencia de disparo. | Ambush: Emboscada | 5 |
| Ardid de estrategia `strat-5` | no estaba | Pelting Firepower: Fuego a mansalva | 5 |
| Ardid de estrategia `strat-6` | no estaba | Reckless Determination: Determinación temeraria | 5 |
| Ardid de tiroteo `fire-3` | Golpe de furia: Un Fellgor en Frenesí realiza un ataque gratuito de Combatir antes de ser retirado del tablero. | Ruthless Rampage: Estampida despiadada | 6 |
| Ardid de tiroteo `fire-4` | Bramido atronador: Reduce en 1 el LPA de todos los enemigos dentro de 3" de tu Cuernohierro o Chamán. | Wild Rage: Rabia salvaje | 6 |
| Ardid de tiroteo `fire-7` | no estaba | Animalistic Fury: Furia animal | 6 |
| Ardid de tiroteo `fire-8` | no estaba | Bloodsense: Olfato de sangre | 6 |
| Equipo `fr-brass-adornments` | no estaba | Brass Adornments: Adornos de latón | 7 |
| Equipo `fr-gore-marks` | no estaba | Gore Marks: Marcas sangrientas | 7 |
| Equipo `fr-chaos-sigil` | no estaba | Chaos Sigil: Sigilo del Caos | 7 |
| Equipo `fr-war-paint` | no estaba | War Paint: Pintura de guerra | 7 |

## Hand of the Archon

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Delirio del Dolor, Crueldad Kabalita | Power From Pain: Poder del dolor | 4 |
| Regla de facción | no estaba | Rifles: Rifles | 5 |
| Ardid de estrategia `strat-1` | Deleite en la agonía: Gana 1 marcador de Dolor adicional al inicio del turno si controlas más objetivos o causaste bajas. | Blade Artists: Artistas de la hoja | 5 |
| Ardid de estrategia `strat-2` | Crueldad calculada: Tus disparos de rifle astillado ganan Letal 5+ contra enemigos con heridas perdidas. | Merciless Sadists: Sádicos despiadados | 5 |
| Ardid de estrategia `strat-5` | no estaba | From Darkness, Death: De la oscuridad, muerte | 6 |
| Ardid de estrategia `strat-6` | no estaba | Denizens of Night: Moradores de la noche | 6 |
| Ardid de tiroteo `fire-3` | Reflejos de Commorragh: Gasta un marcador de Dolor para ignorar el daño de un golpe crítico en combate. | Cruel Deception: Engaño cruel | 6 |
| Ardid de tiroteo `fire-4` | Cacería sádica: Permite a un agente gastar un marcador de Dolor para ejecutar una acción de Disparar gratuita. | Devious Scheme: Plan retorcido | 6 |
| Ardid de tiroteo `fire-7` | no estaba | Heinous Arrogance: Arrogancia atroz | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Prey on the Wounded: Cebarse en el herido | 7 |
| Equipo `ha-chain-snare` | no estaba | Chain Snare: Cadena lazo | 7 |
| Equipo `ha-wicked-blades` | no estaba | Wicked Blades: Hojas perversas | 7 |
| Equipo `ha-toxin-coating` | no estaba | Toxin Coating: Capa de toxina | 8 |
| Equipo `ha-refined-poison` | no estaba | Refined Poison: Veneno refinado | 8 |

## Hearthkyn Salvagers

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Fichas de Rencor, Armadura del Vacío Kin | Grudge: Rencor | 6 |
| Ardid de estrategia `strat-1` | Los Ancestros observan: Asigna una ficha de Rencor adicional a un agente enemigo prioritario al inicio del turno. | Need Keeps: La necesidad guarda | 7 |
| Ardid de estrategia `strat-2` | Firmeza inquebrantable: Tus Hearthkyn ignoran el penalizador a Impacto por Herido al defender objetivos. | Toil Earns: El esfuerzo gana | 7 |
| Ardid de estrategia `strat-5` | no estaba | Wrought Defence: Defensa forjada | 7 |
| Ardid de estrategia `strat-6` | no estaba | Proximate Firepower: Potencia de fuego cercana | 7 |
| Ardid de tiroteo `fire-3` | Ajuste de cuentas: Convierte un éxito normal en crítico al disparar contra un objetivo con fichas de Rencor. | The Ancestors Are Watching: Los Ancestros observan | 8 |
| Ardid de tiroteo `fire-4` | Protocolo de extracción: Ejecuta una acción de misión por 0 PA tras eliminar al defensor del marcador. | Worth It: Vale la pena | 8 |
| Ardid de tiroteo `fire-7` | no estaba | Sturdy: Recio | 8 |
| Ardid de tiroteo `fire-8` | no estaba | Engage to Acquire: Combatir para adquirir | 8 |
| Equipo `hs-plasma-knives` | no estaba | Plasma Knives: Cuchillos de plasma | 9 |
| Equipo `hs-climbing-rigs` | no estaba | Climbing Rigs: Arneses de escalada | 9 |
| Equipo `hs-excavation-tools` | no estaba | Excavation Tools: Herramientas de excavación | 9 |
| Equipo `hs-writ-of-claim` | no estaba | Writ of Claim: Orden de reclamación | 9 |

## Hierotek Circle

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Protocolos de Reanimación, Órdenes del Criptecnólogo | Reanimation Protocols: Protocolos de reanimación | 6 |
| Regla de facción | no estaba | Magnify: Magnificar | 7 |
| Regla de facción | no estaba | Living Metal: Metal viviente | 7 |
| Ardid de estrategia `strat-1` | Protocolo del Guardián Eterno: Mejora la probabilidad de reanimación en +1 para todos tus marcadores activos. | Relentless Onslaught: Acometida implacable | 7 |
| Ardid de estrategia `strat-2` | Disparo gauss implacable: Los blásteres y carabinas tesla ganan Penetración 1 o Desgarradora hasta el final del turno. | Undying Androids: Androides imperecederos | 8 |
| Ardid de estrategia `strat-5` | no estaba | Methodical Elimination: Eliminación metódica | 8 |
| Ardid de estrategia `strat-6` | no estaba | Command Underlings: Mando de subalternos | 8 |
| Ardid de tiroteo `fire-3` | Intervención de Plasmacita: Activa una Plasmacita de aceleración o reanimación inmediatamente fuera de secuencia. | Cortical Control: Control cortical | 8 |
| Ardid de tiroteo `fire-4` | Salto cronométrico: Protege a un Inmortal aliado reduciendo a la mitad el daño de un impacto crítico enemigo. | Reanimated Function: Función reanimada | 9 |
| Ardid de tiroteo `fire-7` | no estaba | Living Lightning: Relámpago viviente | 9 |
| Ardid de tiroteo `fire-8` | no estaba | Dimensional Ambush: Emboscada dimensional | 9 |
| Equipo `hk-magnification-conduits` | no estaba | Magnification Conduits: Conductos de magnificación | 9 |
| Equipo `hk-phase-shifter` | no estaba | Phase Shifter: Desfasador | 10 |
| Equipo `hk-tesseract-cube` | no estaba | Tesseract Cube: Cubo teseracto | 10 |
| Equipo `hk-tesla-weave` | no estaba | Tesla Weave: Red tesla | 10 |

## Imperial Navy Breachers

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Especialistas de Abordaje, Equipo de casco cerrado | Void Armour: Armadura de vacío | 5 |
| Regla de facción | no estaba | Breach and Clear: Abrir brecha y despejar | 5 |
| Ardid de estrategia `strat-1` | ¡Abran brecha!: Activa a dos Abordadores consecutivamente en tu primera activación si están a 3" entre sí. | Attack Order: Orden de ataque | 6 |
| Ardid de estrategia `strat-2` | Escudos al frente: Los Abordadores a 2" del Resistente o Cortaesclusas mejoran su salvación contra armas de área. | Defence Order: Orden de defensa | 6 |
| Ardid de estrategia `strat-5` | no estaba | Close Assault: Asalto cercano | 6 |
| Ardid de estrategia `strat-6` | no estaba | Brace for Counterattack: Listos para el contraataque | 7 |
| Ardid de tiroteo `fire-3` | Carga de demolición: Detona una brecha en muro o cobertura para abrir línea de visión y aturdir enemigos cercanos. | Overwhelm Target: Abrumar al blanco | 7 |
| Ardid de tiroteo `fire-4` | Disparo a bocajarro: Las escopetas navales ganan Saturación y Equilibrado a 6" o menos. | Blitz: Ataque relámpago | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Lock It Down: Asegurar la posición | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Deck Hand: Marinero de cubierta | 8 |
| Equipo `nb-rebreathers` | no estaba | Rebreathers: Respiradores | 8 |
| Equipo `nb-system-override` | no estaba | System Override Device: Dispositivo de anulación de sistemas | 9 |
| Equipo `nb-slugs` | no estaba | Slugs: Postas | 8 |
| Equipo `nb-combat-stimms` | no estaba | Combat Stimms: Estimulantes de combate | 8 |

Queda como texto (tanda 4): Poder del dolor, Frenesí y Reanimación no llevan contador ni marcador en la app salvo las fichas ya existentes; Hojas perversas (+1 Ataque al juego de cuchillas), Pintura de guerra y Estimulantes de combate (ignorar el Movimiento de herido), Respiradores, Postas, Capa de toxina y Veneno refinado no cambian la ficha. Adornos de latón sí da sus dos ardides a 0 PM y los Cuchillos de plasma sí aparecen como arma.

## Kasrkin

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Armas potenciadas y Habilidad con armas | Skill at Arms y nota de hot-shot weapon: sin cambios | 4 |
| Regla de facción | no estaba en la hoja (solo al disparar) | Rapid Fire: Fuego rápido | 5 |
| Habilidad `light-em-up` | Severo en toda arma a distancia | Light 'Em Up: correcto (Errata April '26) | 4 |
| Habilidades `strike-fast`, `ice-in-your-veins`, `for-cadia` | correctas | sin cambios | 5 |
| Ardid de estrategia `strat-reubicarse` | Reubicarse: Al inicio de la fase de estrategia, elige un agente Kasrkin amigo para reposicionarlo inmediatamente (0 PM si es el Explorador). | Relocate: Reubicarse | 7 |
| Ardid de estrategia `strat-fuego-cobertura` | Fuego de cobertura: Cuando un Kasrkin amigo dispara contra un objetivo al que ya disparó otro aliado en este turno, sus armas ganan Saturación. | Elimination Pattern: Patrón de eliminación | 6 |
| Ardid de estrategia `strat-combatir-cubierto` | no estaba | Engage From Cover: Combatir desde cobertura | 6 |
| Ardid de estrategia `strat-barrido` | no estaba | Clearance Sweep: Barrido de la zona | 6 |
| Ardid de tiroteo `fire-por-cadia` | ¡Por Cadia!: Al combatir o disparar contra un enemigo en disputa de marcador, puedes repetir los 1 al impactar o convertir un éxito normal en crítico. | Seize the Initiative: Tomar la iniciativa | 7 |
| Ardid de tiroteo `fire-cubierto` | ¡A cubierto!: Cuando disparan contra un Kasrkin amigo en cobertura, puede retener automáticamente un dado de defensa adicional. | Cover Retreat: Cubrir la retirada | 7 |
| Ardid de tiroteo `fire-quemarropa` | Disparo a quemarropa: Al disparar a 6" o menos con un arma potenciada, gana Equilibrado y Penetración 1 para esa secuencia. | Neutralise Target: Neutralizar el blanco | 7 |
| Ardid de tiroteo `fire-ni-un-paso` | no estaba | Give No Ground: Ni un paso atrás | 8 |
| Equipo `ks-foregrip` | no estaba | Foregrip: Empuñadura delantera | 8 |
| Equipo `ks-long-range-scope` | no estaba | Long-range Scope: Mira de largo alcance | 8 |
| Equipo `ks-relics-of-cadia` | no estaba | Relics of Cadia: Reliquias de Cadia | 8 |
| Equipo `ks-combat-daggers` | no estaba | Combat Daggers: Dagas de combate | 9 |

Versión cotejada: Errata April '26 (eng_29-04). Queda como texto (Kasrkin): Patrón de eliminación, Empuñadura delantera, Mira de largo alcance y Reliquias de Cadia no se aplican solos. Las Dagas de combate sí aparecen como arma.

## Corsair Voidscarred

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Regla de facción | Saqueadores Ágiles, Arrogancia Aeldari | Rifles: Rifles | 5 |
| Regla de facción | no estaba | Aeldari Raiders: Saqueadores aeldari | 5 |
| Ardid de estrategia `strat-1` | Asalto relámpago: Durante el primer punto de inflexión, todos los Corsarios suman +1" a su Movimiento. | Plunderers: Saqueadores | 6 |
| Ardid de estrategia `strat-2` | Disparo oportunista: Tus pistolas y rifles shuriken ganan Equilibrado al disparar a 6" o menos. | Piratical Profiteers: Piratas codiciosos | 6 |
| Ardid de estrategia `strat-5` | no estaba | Mobile Engagement: Combate móvil | 6 |
| Ardid de estrategia `strat-6` | no estaba | Outcasts: Parias | 7 |
| Ardid de tiroteo `fire-3` | Evasión acrobática: Retrocede hasta 3" gratis tras recibir un disparo sin quedar en zona de control enemiga. | Opportunistic Fighters: Combatientes oportunistas | 7 |
| Ardid de tiroteo `fire-4` | Botín reclamado: Recoge un marcador o ejecuta una acción de misión sin gastar PA tras eliminar a un defensor. | Light Fingers: Dedos ligeros | 7 |
| Ardid de tiroteo `fire-7` | no estaba | Capricious Flight: Huida caprichosa | 7 |
| Ardid de tiroteo `fire-8` | no estaba | Contemptuous Adventurer: Aventurero desdeñoso | 8 |
| Equipo `cv-diuturnal-mantles` | no estaba | Diuturnal Mantles: Mantos diuturnos | 8 |
| Equipo `cv-mistfield` | no estaba | Mistfield: Campo de niebla | 8 |
| Equipo `cv-runes-of-guidance` | no estaba | Runes of Guidance: Runas de guía | 8 |
| Equipo `cv-star-charts` | no estaba | Star Charts: Cartas estelares | 9 |

Queda como texto (Corsair Voidscarred): el equipo no cambia fichas ni se aplica solo.

## Segunda pasada: versiones vigentes

La primera pasada usó para estos equipos una versión anterior del PDF. Vueltos a cotejar con los archivos que
cita `docs/cotejo-datos.md`.

| Dato | Valor en la app (antes) | Valor oficial (texto ya en la app) | Pág. |
|---|---|---|---|
| Gellerpox, Emanaciones de óxido | Solo los Hulks Pesadilla al combatir | Todos salvo Mutoid Vermin, al combatir o contraatacar (Errata octubre 2026) | PDF del 28/10/2026 |
| Gellerpox, Moles de pesadilla | Salvo Manejar escotilla | Salvo Brecha y Manejar escotilla | PDF del 28/10/2026 |
| Hunter Clade, Sobrecarga de código basura | Salvo Manejar escotilla | Salvo Brecha y Manejar escotilla | PDF del 28/10/2026 |
| Death Korps, En la muerte, expiación | Sin el cambio de orden | Puede cambiar su orden para la acción gratis | PDF del 29/04/2026 |
| Blooded | sin cambios en regla, ardides ni equipo | PDF del 28/10/2026 | |

## Equipos clasificados

Archivo de cada uno: el que cita `docs/cotejo-datos.md` (se indica la fecha de su nombre).

| Dato | Antes | Ahora (texto en la app) | Pág. |
|---|---|---|---|
| Canoptek, Siervo sacrificial | Sin condición de cobertura ni exclusiones | Solo cobertura u oscurecido si el original lo tenía; no afecta a Área ni Ráfaga | 6 |
| Chaos Cult, Seguidor Fiel | Sin condición de cobertura ni exclusiones | Solo cobertura u oscurecido si el original lo tenía; no afecta a Área ni Ráfaga | 6 |
| Deathwatch, Tácticas de misión | Al disparar o combatir | También al replicar (texto y efecto) | 5 |
| Angels of Death, Resistentes | Efecto automático de réplica | La errata de agosto 2026 lo retiró; se quitó el efecto y su prueba | PDF del 26/08 |
| Nemesis Claw, Vestidos de Medianoche | Terreno Pesado en su alcance de control | A 1" o menos de terreno Pesado que no sea más bajo que él (errata) | 4, 10 |
| Murderwing, Descenso asesino | Sin caso de espacios cerrados | En espacios cerrados: a 2" o menos y en otra sala | 8 |
| Ratlings, Tiradores de Élite | Sin la contraacción | También en una contraacción (texto y etiqueta del efecto) | 6 |
| Raveners, Túnel | A 5" del anterior | Totalmente a 5" o menos del anterior | 3 |
| Sanctifiers, Persecución Celosa | Exigía el Sermón | Solo exige haber cargado (tarjeta revisada en imagen; efecto ajustado) | 7 |
| Sanctifiers, Redimido por el Fuego | A 2" | Visibles y a 2" o menos | 8 |
| Sanctifiers, Devoción Inquebrantable | Sin visibilidad ni exclusión | El sustituto debe ser visible; sin efecto contra Área ni Ráfaga | 8 |
| Spectre, Pericia de élite | Sin las condiciones de cada acción | Disparo solo contra ese enemigo; límites de Correr y Reposicionar | 5-6 |
| Spectre, Desaparecer | Sin la excepción | Puede acercarse si acaba totalmente en tu zona | 7 |
| Spectre, Defensa preparada | Sin condición | Solo un Espectro con orden Oculto o preparado | 8 |
| Scout Squad, Trampa explosiva | Sin reglas de colocación | A más de 6" de la zona rival y de 2" de marcadores, accesos y terreno accesible | 3 |
| Wolf Scouts, Tormenta elemental | Sin la Carga en Oculto | Puede Cargar con orden Oculto si acaba totalmente en la TORMENTA | 4 |
| Wolf Scouts, Astartes cazadores e Ira tempestuosa | Dentro de la TORMENTA | Totalmente dentro (errata agosto 2026) | 4, 5 |
| Wrecka Krew, Trabajo de Demolición | Gastan un punto gratis | Pueden gastarlo, aunque no tengan ninguno | 5 |
| XV26, Lazos de unidad | A 6" de otro | Visible a 6" o menos de otro no dron | 6 |
| XV26, Preparar emboscada | En tu territorio | Totalmente en tu territorio | 6 |
| XV26, Retrorreactores vectoriales y Activar retrorreactor | Sin excluir drones | No aplican a drones | 7 |
| XV26, Protocolos salvadores | Sin condición de cobertura | No aplica a drones como objetivo; cobertura solo si el original la tenía | 7 |
| Hernkyn Yaegirs, Ningún Kin Atrás | Sin precisar el marcador | Quita el anterior; el alcance de 3" es del marcador | 5 |
| Nobz Mob, Los orkos nunca pierden | Sin tope | No puede retener más dados de los que recogió | 7 |

| Equipo | PDF | Regla de facción, ardides y equipo |
|---|---|---|
| angels-of-death | 26/08 | corregido (filas de arriba) |
| battleclade | sin fecha en el nombre | sin cambios |
| blades-of-khaine | 29/04 | sin cambios |
| brood-brothers | 02/12 | sin cambios |
| canoptek-circle | 28/10 | corregido (filas de arriba) |
| celestian-insidiants | 02/12 | sin cambios |
| chaos-cult | 02/12 | corregido (filas de arriba) |
| deathwatch | 02/12 | corregido (filas de arriba) |
| exodite-dragon-masters | 02/12 | sin cambios |
| goremongers | 28/10 | sin cambios |
| hernkyn-yaegirs | 02/12 | corregido (filas de arriba) |
| inquisitorial-agents | 02/12 | sin cambios |
| legion-of-the-damned | 09/12 | sin cambios |
| mandrakes | 02/12 | sin cambios |
| murderwing | 02/12 | corregido (filas de arriba) |
| nemesis-claw | 28/10 | corregido (filas de arriba) |
| nobz-mob | 09/12 | corregido (filas de arriba) |
| plague-marines | 28/10 | sin cambios |
| ratlings | 02/12 | corregido (filas de arriba) |
| raveners | 28/10 | corregido (filas de arriba) |
| sanctifiers | 25/02 | corregido (filas de arriba) |
| scout-squad | 02/12 | corregido (filas de arriba) |
| spectre-squad | 28/10 | corregido (filas de arriba) |
| tempestus-aquilons | sin fecha en el nombre | sin cambios |
| vespid-stingwings | 28/10 | sin cambios |
| wolf-scouts | 02/12 | corregido (filas de arriba) |
| wrecka-krew | 17/06 | corregido (filas de arriba) |
| xv26-stealth-battlesuits | 28/10 | corregido (filas de arriba) |

Los textos no listados coinciden en sustancia con el PDF. Las habilidades de cada operativo
son de la etapa 11 y no se volvieron a cotejar aquí.
