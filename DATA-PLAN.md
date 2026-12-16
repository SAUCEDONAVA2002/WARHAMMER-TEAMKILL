# Data Plan

## Context provenance
- `Generame un workspace en el que pueda apuntar puntos de victoria y daño recibido por cada personaje` (petición original; núcleo: contador de VP + daño por personaje)
- `Solo voy a usar los del primer pdf pirfa incluye las hojas de personajes y la imagen completa` (petición original; imágenes de cuerpo completo del primer PDF)
- Corrección de Emil vía agente padre: solo los personajes que tienen hoja de personaje, que son 5: Sargento Vigía, Veterano Égida, Veterano Bombardero, Veterano Disruptor y Veterano Tirador. De solo esos, imagen de cuerpo completo del primer PDF, con un nombre propio inventado de marine para cada uno, editable. Toda la información de la hoja con iconos y reglas: LPA, MOV, SALV, HERIDAS, tabla de armas completa (nombre, ataques, impacto, daño, reglas de armas), reglas especiales completas y claves. Daño contra las HERIDAS de cada hoja, con barra de vida, aviso visual de herido grave (mitad o menos) e incapacitado al llegar al total. VP con contador +/-, todo guardado al recargar.

## Tested sources
### Hojas de personaje (texto + render)
**Used by**: datos fijos de las 5 tarjetas (stats, armas, reglas, claves) en el cliente.
**Test command**: lectura de `~/workspace/killteam/segundo.txt` (5.603 bytes, texto completo de las 5 hojas) y verificación visual de `~/workspace/killteam/hoja-1.png` a `hoja-5.png`.
**Sample output**: Sargento Vigía LPA3 MOV6" SALV3+ HERIDAS15, pistola de plasma normal/sobrecarga + arma de energía, Armería adaptable y Mando estratégico, claves VIGÍAS DE LA MUERTE/IMPERIUM/ADEPTUS ASTARTES/LÍDER/SARGENTO VIGÍA, peana 32. Égida LPA3 MOV6" SALV2+ HER15, pistola bólter + maza de energía y escudo de tormenta (Choque, Escudo*), reglas *Escudo y Escudo de tormenta. Bombardero LPA3 MOV5" SALV3+ HER18 GRAVIS peana 40, cañón frag proyectil/metralla, pistola bólter, puños, sin reglas especiales. Disruptor LPA3 MOV7" SALV3+ HER13, carabina bólter de tirador + puños, Omniinterferidor avanzado y Triangulación Auspex completas. Tirador (verificado en hoja-5) LPA3 MOV6" SALV3+ HER15, incinerador de plasma pesado normal/sobrecarga, pistola bólter, puños. Iconos de la hoja: triángulo LPA, flecha MOV, escudo SALV, gota HERIDAS; balas = arma de disparo, espada = arma de combate.
**Processing**: transcripción fiel al español de la hoja, incluidos los textos completos de reglas especiales; iconos recreados en SVG inline (sin copiar arte de la hoja). Los nombres propios por defecto son inventados a petición de Emil y editables en la UI.

### Recortes de cuerpo completo del primer PDF
**Used by**: imagen de cada personaje en su tarjeta.
**Test command**: `ls ~/workspace/killteam/recortes/ && gm identify` sobre los 5 archivos + hoja de contacto visual.
**Sample output**: sargento-vigia.jpg 336x327 (franja de título recortada al copiar, queda 336x287), egida.jpg 336x327, bombardero.jpg 233x327, disruptor.jpg 224x315, tirador.jpg 214x315. Miniaturas de cuerpo completo con cabecera naranja y armamento rotulado.
**Processing**: copiar solo esos 5 JPEG a `client/src/assets/` e importarlos (bytes propios). No se usan los otros 6 agentes ni las páginas completas: Emil pidió solo los 5 con hoja. Zoom pedido después (2026-12-15): cada recorte se recortó de nuevo a la miniatura completa (de la cabeza a la peana, sin la cabecera naranja ni los rótulos de armamento, que ya vienen en la hoja) — sargento 224×236, égida 224×232, bombardero 172×231, disruptor 140×240, tirador 136×244 — y el recuadro de la tarjeta sigue la proporción de cada recorte para que el personaje lo llene sin bandas negras.

## Long-term data behavior
- **Refresh policy**: sin fuentes externas; el estado (VP, daño por personaje, nombres editados) se guarda en la base del artefacto vía acciones y se recupera al recargar.
- **Growth**: una partida activa (fila única); reiniciar pone VP y daño a cero y conserva los nombres.
- **Ordering**: orden fijo Sargento Vigía, Égida, Bombardero, Disruptor, Tirador.
- **Time semantics**: sin fechas; solo contadores de la partida.

## Rejected approaches
- **Tried**: selector de 5 entre los 11 agentes del primer PDF con páginas completas.
  **Why rejected**: corrección de Emil: solo los 5 que tienen hoja de personaje, con toda la información de la hoja en la tarjeta.

## Marca de ya jugado (2026-12-15)
- Check «Ya jugué» junto al botón Nombre de cada tarjeta; al marcarlo, el personaje y su hoja se ponen opacos (la cabecera con el check queda legible para desmarcar). Se guarda en `game_state.activated` (JSON agente -> bool) vía la acción `toggleActivated`.
- Reinicio automático: cuando todos los agentes en pie están marcados, las marcas se limpian solas para el siguiente punto de inflexión (los incapacitados no bloquean el reinicio). Reiniciar partida también limpia las marcas.
- Aclaración de Emil: el check marca el fin de la ronda. Al completarse, además de reiniciar los checks sube el contador de punto de inflexión (`game_state.round`, empieza en 1, se muestra junto a los puntos de victoria y vuelve a 1 al reiniciar la partida), con aviso en pantalla del nuevo punto de inflexión.
- Corrección de Emil: se quitó el botón/caja editable de Nombre; en su lugar va el check «Ya jugué» grande y fácil de tocar, y el nombre propio queda como texto simple en la cabecera (la acción `setName` sigue existiendo en el servidor).

## Herido grave: movimiento e impacto (2026-12-15)
- Emil preguntó si el workspace consideraba las reglas de movimiento al estar herido; no estaba considerado y se agregó.
- Regla: con la mitad o menos de HERIDAS restantes, el agente está herido grave: −2" a su atributo Movimiento y el Impacto de sus armas empeora en 1 (3+ → 4+).
- En la tarjeta se aplica solo según el daño registrado: el recuadro MOV. muestra el valor efectivo con el original tachado (6"→4", Bombardero 5"→3", Disruptor 7"→5"), aviso ámbar junto a los stats, y la columna Imp. de la tabla de armas muestra el valor empeorado en ámbar. Al curarse por encima de la mitad desaparece todo; incapacitado no muestra el aviso. También quedó explicado en una sección «Agentes heridos» de las Reglas breves.
- Aviso en la tarjeta: «Herido: MOV −2", Impacto −1» con el MOV efectivo y la columna Imp. mostrando el cambio (3+ tachado → 4+). Ajuste visual pedido por Emil: al estar herido, la imagen lleva tinte rojo (viñeta roja en los bordes + velo suave, personaje visible al centro), borde rojo de tarjeta y rótulo «Herido» arriba de la imagen; distinto del opaco gris de «ya jugué», y si coinciden ambos la tarjeta se opaca menos para que el rojo se siga viendo, con ambos rótulos visibles.
