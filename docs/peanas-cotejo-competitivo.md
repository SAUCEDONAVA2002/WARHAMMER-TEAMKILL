# Cotejo de peanas y agentes (2026-12-23)

La medida oficial de cada peana está en `docs/peanas-cotejo.csv`, con el PDF y la página de donde sale. `src/data/baseSizes.test.ts` compara cada agente de la app con ese archivo: si se añade un agente o cambia una peana, hay que actualizar también su fila.

## Estado

- Los 393 agentes de la app coinciden con el cotejo. 380 tienen fuente oficial y 13 quedan sin confirmar.
- Sin confirmar (solo comunidad, sin hoja oficial publicada): los 5 de Legión de los Condenados y 8 de los 10 de Mob de Nobz. El Jefe Noble y el Grot Cuchillo sí salen en una tarjeta de Warhammer Community.
- Corregidas en esta revisión: Servidores de Brecha y de Combate (Battleclade), Comandante (Hermanos de Progenie), Geomante, Acelerador y Reanimador (Canoptek), Iconarca y Bruja Mental (Culto del Caos), los tres jinetes exoditas (75 × 42 mm, ovalada), Lobo Fenrisiano (60 × 35 mm, ovalada) y Artillero de los Brecheros Navales.
- El Artillero Explorador del Clado Cazador lleva 25 mm, o 60 × 35 mm ovalada con arcabuz transuránico. La app lo avisa en el texto; el visor 3D dibuja la redonda.

## Agentes

- Los 28 equipos clasificados (Approved Ops 2026) tienen todos sus agentes propios.
- Faltan los 7 requisados que Agentes Inquisitoriales puede tomar de Hermanas del Silencio y Vástagos de Tempestus, y las fichas requisadas de otros equipos.
- En los equipos no clasificados faltan 72 agentes. Son las filas del CSV con estado AUSENTE EN LA APP.

## Pendiente

- Ardides: ocho por equipo en Marines de Plaga, Ala Asesina, Legión de los Condenados y Mob de Nobz. El resto trae un resumen.
- Mantifex: la app conserva 21/20 heridas del PDF de noviembre de 2025. La referencia de agosto de 2026 da 19/18, valor que solo consta en Wahapedia. Garramaldita, añadida después, lleva 18.
- Los límites por arma (por ejemplo, dos blásteres de fusión en XV26) no se comprueban al armar el comando.
- Marines de Plaga: sigue pendiente revisar la regla del Artillero, que no viene de la fuente oficial, y los límites de una vez por partida.
