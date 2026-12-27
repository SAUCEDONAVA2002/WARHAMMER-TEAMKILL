# Etapa 10: resultados de la prueba e2e

Fecha: 27 de diciembre de 2026. Rama `e2e`, desde `25db959`.

App con el servidor local (Bun y PGlite) y Chrome emulando teléfonos, una sesión por jugador. Anchos 320, 390 y 844 px. **No se probó contra el Supabase real ni en teléfonos.**

Partidas: una 1 contra 1 completa (4 rondas y revancha, Dominio), una de 3 jugadores con espectador (mesa hexagonal, simplificado, Toma de objetivo, hasta la ronda 3) y el inicio de una 2 contra 2 (Otro terreno, un combate).

Cierre: `tsc` sin errores, `bun test src` con 900 pruebas en verde y `vite build` correcto.

## Resultados

"Corregido" quiere decir que falló, se arregló en esta rama y se volvió a probar.

### Entrada

| Qué | Resultado |
|---|---|
| Crear sala, entrar por enlace, sala de espera, listo, VS | Pasa |
| Recargar o reiniciar el servidor y volver a la partida | Pasa |
| Sin red: avisa, no guarda el cambio y se pone al día al volver | Pasa |
| Código que no existe | Pasa, pero avisa hasta el final (nota 1) |
| 3 jugadores, 2 contra 2 y espectador sin botones de juego | Pasa |
| Quinto jugador en una sala de 4 | Pasa: solo puede mirar (probado contra el servidor) |
| Tercer jugador en una sala 1 contra 1 | **Falla** (fallo A) |
| VS de 4 en horizontal: la diagonal cortaba un nombre | Corregido |
| Todos contra todos con 4 jugadores | No probado: se eligió 2 contra 2 para los 4 lugares |

### Comando

| Qué | Resultado |
|---|---|
| Las 50 facciones arrancan con un comando legal y ninguna pasa su tope, a 320 px | Pasa |
| Retratos de los 472 operativos | Pasa: ninguno falta (notas 2 y 3) |
| Aquelarre Disforme: tres hechiceros; sin hechicero no deja seguir | Pasa |
| Aquelarre Disforme: dos hechiceros podían llevar el mismo Don; nombres distintos a los de sus fichas | Corregido |
| Exoditas: elegir una pieza borraba las mejoras | Corregido |
| Topes de mejoras y equipo, reparto de granadas, confirmar sin equipo | Pasa |
| La selección no se ve hasta que todos confirman | Pasa en la app; la base se puede leer, como ya dice `HANDOFF.md` |

### Mapas

| Qué | Resultado |
|---|---|
| Volkus y Otro terreno con 2, 3 y 4 jugadores | Pasa, cerca de 1.2 s cada uno |
| Hexagonal o Rectangular solo con 3 jugadores | Pasa |
| "Rectangular" se cortaba junto a Cantidad | Corregido |
| Mismo mapa en los dos teléfonos | Pasa |
| A 320 px, dos de las tres zonas salían sin nombre al elegir | Corregido |

### Despliegue e iniciativa

| Qué | Resultado |
|---|---|
| Dados, empate y volver a tirar, elegir sin tirar | Pasa |
| Elegir zona y desplegar por tercios con 2, 3 y 4 jugadores | Pasa; en 2 contra 2 alternan los equipos |
| Desde la ronda 2, quien gana elige quién empieza | Pasa |

### Estrategia

| Qué | Resultado |
|---|---|
| Alternar ardides, gastar PM, pasar y entrar a Tiroteo | Pasa |
| PM por ronda: 1 con iniciativa y 2 el rival | Pasa; con 3 o más jugadores, 1 cada uno |
| Ardid a 0 PM (Ratlings) y con opción (Doctrina de combate) | Pasa |
| Ardid que sube de precio al repetirlo | No probado en pantalla: solo pruebas automáticas |

### Activación

| Qué | Resultado |
|---|---|
| Órdenes, Reposicionar descuenta PA y bloquea lo incompatible, corregir | Pasa |
| Correr, Cargar y Retroceder gastando PA | No probado uno por uno; se vieron en la ficha con su costo |
| Marcar "Ya jugué" y pasar el turno; reacción cuando ya jugaste todo | Pasa |
| Barra de heridas: un roce no cambia nada, mantener y arrastrar sí; deshacer | Pasa (nota 4) |
| Fichas: poner, quitar, verlas en el otro teléfono; Aturdido baja 1 LPA y se va solo | Pasa |
| Foto de miniatura: subir, recargar, archivo inválido, quitar | Pasa; se ve solo en tu teléfono |
| Tomar objetivos y quitárselos a otro; bloqueado en la ronda 1 en Toma de objetivo | Pasa (nota 5) |
| Puertas | No probado: no se halló una acción propia, solo "Acción de misión" |
| "Es tu turno" se salía de su barra a 320 px | Corregido |

### Disparo y granadas

| Qué | Resultado |
|---|---|
| Dados en la app y dados físicos | Pasa |
| Cobertura, Oscurecido, Penetración, Saturación, Letal, Devastadora, Área y Ráfaga | Pasa: daños revisados a mano |
| Vantage | No probado con una tirada: solo se vieron las opciones |
| Resto de reglas de arma | No probado en pantalla: solo pruebas automáticas |
| Repetición de mando; los dos aplican el daño a la vez | Pasa: se descuenta una sola vez |
| Reducción de daño (Marines de Plaga) | Pasa: tira y muestra el dado |
| En Ráfaga, la cobertura prometía un éxito que Saturación anula | Corregido (solo el texto) |
| Granadas de humo, aturdidora y frag: usos y descuento | Pasa; el efecto de la aturdidora se pone con su ficha |

### Melee

| Qué | Resultado |
|---|---|
| Golpear o bloquear dado por dado, réplica, Brutal, caída, "Que la app decida el resto" | Pasa |

### Fin de partida

| Qué | Resultado |
|---|---|
| Bajas contadas solas y punto extra al final | Pasa |
| Captura de objetivos: no puntuaba al terminar la ronda 4 y la revancha heredaba los dueños | Corregido |
| En local toda partida se veía como Deathmatch | Corregido |
| Tocar el desglose borraba los PV por objetivos | Corregido; ahora también se muestran |
| Pantalla final, ganador y revancha | Pasa |
| Historial | **Falla** (fallo B) |

### Visibilidad

| Qué | Resultado |
|---|---|
| Ficha ajena sin daño, órdenes ni acciones; el espectador solo mira | Pasa |
| Bloqueo en el servidor | No existe: el servidor local aceptó daño enviado por un rival. Solo protege la app |

### Interfaz

| Qué | Resultado |
|---|---|
| Tablero, fichas, ardides, marcador, reglas y Más a 320, 390 y 844 px | Pasa: nada se sale de la pantalla |
| Con 3 jugadores el marcador tapaba los objetivos en horizontal y a 320 px | Corregido |
| Errores de consola | Ninguno de la app; solo el código falso y el corte de red provocados a propósito |

### Corregido sin prueba en pantalla

- Estandarte de la manada alcanza al Tzaangor Portacuerno, y la óptica Incursor al Incursor Guerrero. Pasan las pruebas automáticas.
- El ardid Arrollarlos nombra a la Espada del Clan (solo texto).

## Fallos abiertos

### A. Un tercero puede entrar a jugar en una sala 1 contra 1

1. Crea una sala 1 contra 1 y empieza la partida con dos teléfonos.
2. En un tercero escribe el código, deja "A jugar" y elige comando.
3. Entra como jugador 3 en plena partida: el marcador cambia a tres y vuelve a pedir iniciativa.

El límite es de 4 para cualquier formato (`join_kill_team_room`). Arreglarlo pide una migración de Supabase y decidir si alguien puede entrar con la partida empezada. Mientras tanto: quien solo mire debe elegir "A mirar".

### B. El historial solo se guarda al pedir la revancha

1. Termina una partida.
2. Toca Historial: sale vacío, aunque el aviso decía "queda guardado".
3. Si todos tocan Salir, no se guarda. Si alguien toca Revancha, sí.

El guardado está dentro de `rematch_kill_team_room`. Arreglarlo pide una migración para guardar al finalizar sin duplicar. Mientras tanto: toquen Revancha antes de salir.

## Notas para decidir

1. El código falso se detecta después de elegir comando, no al escribirlo.
2. Los retratos nuevos conservan líneas o letreros del PDF, y algunos salen recortados al busto.
3. Los tres hechiceros del Aquelarre comparten retrato.
4. Deshacer un "Ya jugué" reabre al agente, pero no devuelve el turno.
5. "Tomar objetivo" funciona fuera de tu turno y no descuenta el PA. La hoja lista 6 objetivos aunque el mapa tenga 3 o 4.
6. "Atacar con" no descuenta el PA de Disparar o Combatir: se toca aparte.
7. En 2 contra 2, tu compañero aparece en la pestaña "Rivales".
8. En Ráfaga, un segundo blanco Oculto y en cobertura no muestra aviso.
9. El registro dice "Contraacción" y los botones "Reacción".
10. A 320 px se parten palabras como "PORTAESTANDARTE" en las tarjetas.
11. En horizontal, los dados del melee quedan a medias y hay que bajar la pantalla.

## Guion para probar en teléfonos

Dos teléfonos, unos 45 minutos. Antes hay que publicar esta rama y aplicar `20261226000001_iniciativa_elegida.sql`. Anoten qué paso falló y tomen captura.

1. **Sala.** Emil crea una 1 contra 1 en modo Dominio. El otro entra con el QR.
2. **Comandos.** Uno lleva Exoditas y el otro Aquelarre Disforme con tres hechiceros.
3. **Mapa.** Emil genera uno de Volkus. Comprueben que los dos ven el mismo código.
4. **Equipo.** Elijan mejoras, Dones y granadas. Nadie debe ver lo del otro hasta que ambos confirmen.
5. **Despliegue.** Tiren, elijan zona y coloquen por turnos. Al terminar, tiren otra vez por la iniciativa de la ronda 1; cada uno debe seguir con 3 PM.
6. **Estrategia.** Usen un ardid cada uno y pasen. Revisen que bajen los PM.
7. **Disparo.** Uno dispara a un blanco en cobertura. Los dos deben ver los mismos dados y el mismo daño.
8. **Melee.** Resuelvan un combate dado por dado, cada quien en su teléfono.
9. **Ficha.** Pongan Aturdido a un rival, suban una foto y arrastren la barra de heridas.
10. **Conexión.** Uno activa modo avión 20 segundos mientras el otro juega. Al volver debe ponerse al día. Luego bloqueen la pantalla y vuelvan.
11. **Objetivos.** En la ronda 2 tomen uno cada uno y cierren la ronda. Cada uno debe sumar 1 PV.
12. **Dados físicos.** En Más, Emil los activa y resuelven un ataque con dados reales.
13. **Final.** Cierren hasta la ronda 4 y finalicen. Revisen ganador y PV, y toquen Revancha: todo debe quedar en cero.
14. **Con más gente.** Con 3 teléfonos, repitan los pasos 1 a 5 en Todos contra todos, una vez con mesa Hexagonal y otra con Rectangular.
15. **Pantalla.** Giren el teléfono en el tablero, una ficha y un combate. Nada debe taparse.
