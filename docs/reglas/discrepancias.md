# Discrepancias: regla oficial vs app vs nota de Emil

Cotejo del 23 de diciembre de 2026 contra `main` en `98ef30e`. Fuentes con las claves de [FUENTES.md](FUENTES.md); detalle de cada regla en [reglas-generales.md](reglas-generales.md).

Leyenda: ✅ la nota coincide con la regla · ❌ la nota contradice la regla · ➖ no es regla (producto o UX).

## 1. Nota "Cosas faltantes app killteam" (22 dic), punto por punto

| # | Punto de la nota | Regla oficial (resumen) | ¿Nota? | App hoy | Fuente |
|---|---|---|---|---|---|
| 1 | Actualizar en tiempo real | No es regla. | ➖ | Tiempo real con Supabase, pero una respuesta vieja puede pisar una foto más nueva de la sala (fallo 1 del plan). | — |
| 2 | Antes de la partida: tácticas de capítulo, facción y universales | Selección secreta antes de desplegar: operativos, opciones de armas de cada ficha y hasta 4 opciones de equipo (universal + facción, cada una una vez). Ángeles de la Muerte eligen táctica primaria y secundaria (8 opciones). | ✅ | Tácticas como texto; no hay paso de selección. | WAHA-AO26, `equipos/angels-of-death.json` |
| 3 | Armas por operativo; algunos no pueden llevar ambas | Cada ficha da combinaciones cerradas ("una de A o B y una de C o D"). Hay límites por equipo (p. ej. Kasrkin: cada variante de Gunner una vez; Gunners + Sharpshooter máx. 4). | ✅ | Muchas fichas traen todas las armas a la vez; `rosterLimits.ts` no impide dos Gunner con la misma arma. | `equipos/*.json` campo `opciones_armas` y `seleccion` |
| 4 | Equipo de facción | Cada equipo tiene 4 piezas de equipo de facción, además del universal. | ✅ | No existe en ningún equipo. | `equipos/*.json` campo `equipo_faccion` |
| 5 | Diferenciar ardides de estrategia y de tiroteo | Son dos tipos distintos: estrategia en el paso de Gambitos, tiroteo en su momento durante la fase de tiroteo. | ✅ | Hay `kind` en los datos, pero no hay paso de gambitos. | LITE, WAHA-CORE |
| 6 | Fase de estrategia con elección por turnos al inicio de la ronda | Iniciativa → Preparación (PM) → Gambitos alternados desde quien tiene iniciativa hasta que ambos pasan seguidos. | ✅ | No existe; cualquiera pasa a tiroteo con un toque (fallo 6). | LITE, WAHA-CORE |
| 7 | PA más rápidos | No es regla. | ➖ | — | — |
| 8 | Orientación del mapa con cobertura, paredes y puertas | Cobertura y oscurecido dependen del tipo de terreno (Heavy, Light, Blocking, Vantage…). Paredes (Wall) solo en Gallowdark y Tomb World. En Volkus las puertas son Accessible y Heavy. | ✅ | Cobertura y oscurecido son interruptores manuales. | CRUL-N26, WAHA-KZ |
| 9 | Peanas faltantes | Dato de cada ficha. | ✅ | Ver `base_mm` en `equipos/*.json` (los PDF no la imprimen; viene de Wahapedia como apoyo). | — |
| 10 | No mostrar acciones (como curar) a quien no las tiene | Las acciones únicas son de la ficha que las trae. | ✅ | Se muestran a todos. | `equipos/*.json` `habilidades` con `pa` |
| 11 | Acciones de un solo uso se apagan | "Una vez por batalla" o "por punto de inflexión" está en cada regla. | ✅ | `OnceUse` existe en `officialRules.ts`, no está conectado al juego. | — |
| 12 | Interacciones de ardides y reglas de facción | Cada ardid y regla tiene su efecto exacto. | ✅ | 4 ardides por equipo y casi todos inventados (ver sección 4). | `equipos/*.json` |
| 13 | Daños | Normal y crítico según el arma; Devastating hace daño al retener el crítico. | ✅ | Bien en el motor. | LITE |
| 14 | En guardia | **No es universal.** Solo con reglas Close Quarters (Gallowdark, Tomb World) o por regla de equipo. En Volkus no hay Guard general. | ❌ parcial | Hay texto en biblioteca. | CRUL-N26 nº 11–12 |
| 15 | Ardid de tiroteo antes de los dados de ataque y otro antes de los de defensa | **No hay esa ventana general.** Cada ardid dice cuándo se usa (muchos después de tirar). Se pueden usar varios distintos, cada uno una vez por punto. | ❌ | — | LITE, CRUL-N26 Commentary |
| 16 | Terreno elevado y terreno en general | Vantage: Accurate 1 a 2" o más abajo, Accurate 2 a 4" o más (apoyo); Ocultarse en cobertura Light pasa a ser objetivo válido con salvación mejorada; Heavy conectado no oscurece. Reglas de escalar, caer y saltar. | ✅ | El motor no aplica Accurate por altura ni reglas de Vantage. | WAHA-KZ (apoyo), CRUL-N26 |
| 17 | Granadas | Son **equipo universal** que se elige antes de la partida (explosivas: 2 usos entre frag y krak; utilidad: 2 entre humo y aturdidora). No las lleva cualquier operativo de serie. Perfiles exactos en reglas generales §15. | ✅ con matiz | Perfiles frag/krak correctos en `officialRules.ts`; no conectados. Algunos equipos las tienen como regla propia (Grenadier). | UE-N26 |
| 18 | "En disparo, un 6 en defensa bloquea 2 dados normales o uno crítico" | **Incorrecto.** Un crítico de defensa bloquea **un** éxito, normal o crítico. Al revés sí: **dos normales** de defensa bloquean **un crítico**, solo en disparo. | ❌ | El motor lo hace bien (`solveOptimalDefenseCancellation`). **No cambiar.** | LITE §Shooting, WAHA-CORE |
| 19 | Melee con elección de cómo defender | Correcto: cada jugador, por turnos y dado por dado, decide golpear o bloquear. En combate dos normales no bloquean un crítico. | ✅ | `resolveFight` decide solo por los dos jugadores. | LITE §Fight |
| 20 | Oscurecido y cobertura | Cobertura: terreno interpuesto a 1" del objetivo y tirador a más de 2"; retiene 1 normal. Oscurecido: Heavy interpuesto a más de 1" de ambos; descarta 1 éxito y críticos pasan a normales. La misma pieza no da ambas: elige el defensor. | ✅ | Bien en el motor; activados a mano. | LITE, CRUL-N26 |
| 21 | Críticos y su interacción | Lethal, Severe, Rending, Punishing, Devastating, Piercing Crits, Shock, Stun, Brutal (tabla en reglas generales §11). | ✅ | Implementados; ver sección 3 por dos detalles. | LITE |
| 22 | Reglas de arma automáticas | Producto; las reglas están en reglas generales §11. | ➖ | `parseWeaponRules` lee español e inglés. | — |
| 23 | Animación y turno de reacción | **No hay "turno de reacción" genérico.** Las respuestas oficiales son: contraactuar, interrupción de Guard (solo Close Quarters), réplica en combate y reglas concretas de equipo. | ❌ parcial | — | LITE, CRUL-N26 |
| 24 | Acción de destrabar | Fall Back: 2 PA, requiere enemigo en rango de control, no termina en él, no con Reposition ni Charge. (Mobile de Ángeles: 1 PA menos.) | ✅ | Regla en `officialRules.ts`, sin flujo en el juego. | LITE |
| 25 | Despliegue e iniciativa en la misma pantalla con tiradas separadas | Punto 1: la tirada de la secuencia de misión decide iniciativa y zona; despliegue alternado por tercios con Ocultarse. Desde el punto 2: tirada de iniciativa al inicio de cada fase de estrategia. Son tiradas distintas. | ✅ | La iniciativa nueva compara contra tiradas viejas (fallo 6). | WAHA-AO26, WAHA-CORE |
| 26 | Si el dueño mata manualmente una ficha, +1 PV | **No es oficial.** La kill op da PV por grados según el tamaño del equipo enemigo. Puede ser opción de sala (regla de casa). | ❌ (regla de casa) | La app usa la tabla oficial por grados (`killOp.ts`, comprobada fila por fila). | WAHA-AO26 |

## 2. Fallos de las partidas de prueba y plan de corrección

| Fallo | Veredicto de reglas |
|---|---|
| 1. La defensa no abre sola la repetición en el 2.º ataque seguido | No es de reglas; es la foto vieja de la sala. |
| 2. Dados 3 y 4 marcados crítico en Kasrkin | **La app está mal en la regla, no solo en la etiqueta.** Severe no es fijo: solo llega con la Skill at Arms *Light 'Em Up*, elegida como gambito en cada fase de estrategia (o con Tactical Command), y solo contra objetivos preparados, sin cobertura o escaneados. Quitar Severe fijo de `factions.ts`. |
| 3. Historial atribuye acciones al jugador equivocado | No es de reglas. |
| 4. PV automáticos solo en 2 de 4 bajas | La tabla por grados es correcta (p. ej. 10 enemigos: 1.º PV a la 2.ª baja). El daño de réplica sin aplicar sí es un error. |
| 5. Sobrecalentamiento de la pistola de plasma no tira | Regla Hot: tras disparar, 1D6; si sale menos que el IMP del arma, el portador sufre el doble del resultado. Solo el perfil *supercharge* trae Hot (confirmado en las fichas oficiales de Ángeles y Kasrkin). |
| 6. Inicio de ronda dice "Turno de…" antes de iniciativa y salta ardides | Confirmado contra la regla: orden oficial Iniciativa → PM (1 y 2 al que no tiene iniciativa) → Gambitos alternados → Tiroteo. |
| Tope de la repetición de mando | **Ya es correcto:** Command Re-roll cuesta 1 PM por dado, se puede usar varias veces por punto, y cada dado se repite una sola vez. No limitar. |

## 3. Motor de reglas de la app (código)

| Tema | Regla oficial | App | Acción |
|---|---|---|---|
| Bloqueo en disparo | 1 crit bloquea 1; 2 normales bloquean 1 crit | Correcto | Ninguna |
| Bloqueo en combate | Por turnos, el jugador elige; 2 normales no bloquean crit | Bloqueos correctos, pero decide la máquina | Dar la elección al jugador (o permitir cambiarla) |
| Lesionado (injured) | Menos de la mitad de heridas: −2" MOV, +1 al IMP | Correcto, aunque la función se llama `isWounded` | Renombrar a `isInjured` para no confundir con "herido" oficial |
| Oscurecido | Descarta 1 éxito; críticos a normales | Correcto | Ninguna |
| Severe / Rending / Punishing | Un dado solo se retiene una vez | Rending puede elegir el dado que ya retuvo Punishing | Excluir dados con `retainedBy` al elegir en Rending |
| Hot | Usa el IMP del momento del disparo | Usa `hitThreshold` | Verificar que incluye el +1 por lesionado |
| Cobertura y Saturate | Saturate anula la salvación por cobertura | Correcto | Ninguna |
| Vantage | Accurate 1/2 por altura; reglas de Ocultarse | No existe | Añadir cuando el mapa sepa alturas |
| Guard | Solo Close Quarters | No hay flujo | Solo para Gallowdark/Tomb World |
| Contraactuar | Enfrentar, 1 PA gratis salvo Guard, 2", una vez por punto; no si usó On Guard | `canCounteract` correcto salvo la regla nueva de On Guard | Añadir la condición de On Guard |
| Incapacitado | Máx. 1 acción gratis antes de retirarse | No existe | — |
| Kill op | Tabla oficial por grados | Correcto | Ninguna |
| PM | 3 en el punto 1; luego 1 y 2 | Correcto en el reparto, mal el momento (fallo 6) | Ver fallo 6 |
| Dos motores | — | `officialRules.ts` solo lo usa su prueba; el juego usa `kt24Rules.ts` | Elegir uno |

## 4. Datos de equipos

Detalle por equipo en `equipos/<slug>.md` (sección "Diferencias con la app") y resumen en [equipos/INDICE.md](equipos/INDICE.md). Patrón general:

- **Ardides:** la app trae 4 por equipo; los oficiales son 8 (4 de estrategia y 4 de tiroteo). En casi todos los equipos los nombres o efectos de la app son inventados.
- **Reglas de facción:** casi todas resumidas o inventadas (p. ej. Kasrkin sin Skill at Arms, Deathwatch sin Special Issue Ammunition, Exodite sin Draconic Cavalry Tactics).
- **Equipo de facción:** no existe en la app.
- **Operativos:** faltan fichas en la mayoría (Deathwatch 6 de 11, Pathfinders 10 de 15 tipos, Ratlings 8 de 13). Murderwing, Legion of the Damned y Nobz Mob no están (son competitivos).
- **Atributos y perfiles de armas:** casi siempre coinciden con la fuente. Excepciones anotadas: Warpcoven (Rubric Marines SALV 2+ desde abril de 2026), Raveners (heridas), Battleclade (Servo-arc claw), Wrecka Krew (daños de Pulsa y Tankhammer).
- **Repeticiones de equipo (`teamRerolls.ts`):** revisar contra las fichas. Ejemplos: Kasrkin defensa 2 (oficial 1 + 1 solo del Demo-Trooper contra Blast/Torrent); Deathwatch ataque "any" (desde dic 2026 solo Ceaseless contra Caos, Relentless contra xenos).
- **Costes de ardides:** los PDF los muestran como icono; las fichas ponen 1 PM con `inferido: true` (la regla general es 1 PM). Algunos tienen coste especial anotado (Absolute Authority 2 PM contra ardides de estrategia; Denounce y Vox Scream suben por uso).
