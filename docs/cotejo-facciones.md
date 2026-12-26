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
| Equipo `gp-mutoid-vermin` | no estaba | Mutoid Vermin: Alimañas mutoides | 5 |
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
