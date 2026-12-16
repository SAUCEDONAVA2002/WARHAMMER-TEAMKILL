Trabaja en mi repo privado https://github.com/SAUCEDONAVA2002/WARHAMMER-TEAMKILL con la cuenta GitHub SAUCEDONAVA2002. Verifica que la cuenta activa sea esa antes de cualquier push.

La app multijugador ya corre en local y la sincronización entre dos jugadores ya está probada (listo, VS, tablero y VP se reflejan sin recargar; un espectador a media partida ve el marcador correcto). No rompas la sincronización ni el SQL. Corrige lo siguiente, verificado en móvil de 390px:

1. **VS como lo pedí, no página del PDF:** nada de página del PDF en gris de fondo ni avatar monograma «AQ». Cada jugador con su figurita cuerpo completo a color recortada de Información secundaria (`personajes/<facción>/` en el repo), foto de perfil, nombre, facción e icono, con choque tipo Street Fighter/Mortal Kombat como las referencias en `referencias-vs/`. Si un jugador no tiene foto, se ve la figurita a color de su facción.

2. **Reglas y operadores transcritos, nunca PDF:** ninguna página de reglas ni de operadores debe ser el PDF, una página escaneada ni una imagen con texto diminuto. Transcribe el contenido y diséñalo para celular: tablas y pestañas legibles y tocables en 390px, todo en español, no en inglés.

3. **Mi comando como en mi espacio Vigías de la Muerte:** me gusta cómo se presenta ahí; adáptalo a la app multijugador y a cada facción. Tarjeta por personaje con la imagen llenando su marco y siempre legible, stats 2x2 (LPA/MOV/SALV/HERIDAS), tabla de armas, reglas especiales, glosario de reglas de armas desplegable cerrado por defecto, botón rojo «Daño · Recibe 1», botón verde «Curar · Quita 1», barra de heridas tocable, checks «Ya jugué»/«Reacción», fin de ronda manual y herido automático (MOV −2", Impacto empeora 1, marco rojo sin tapar el retrato).

4. **Rival a detalle, con nombres reales:** la pestaña del rival con la misma presentación de tarjetas que Mi comando, en solo lectura. Nada de nombres genéricos tipo Líder/Asalto/Artillero: usa el nombre real de cada operador (por ejemplo Geomancer, Tomb Crawler en Círculo Canoptek) y su recorte de figurita a color, no la página completa del PDF.

5. **Biblioteca de facciones:** imagen de figurita cuerpo completo a color llenando su marco, no la página completa del PDF con texto diminuto ni degradado tapando la parte baja.

6. **Dados 3D dentro del canvas:** en combate algunos dados se salen por los bordes. Ajusta cámara/escala para que todos los dados de ataque y defensa queden siempre dentro del canvas en móvil. No cambies la lógica de tirada: cada lanzamiento sigue con semilla aleatoria nueva compartida, para que ambos jugadores vean el mismo resultado.

7. **Texto sin cortar en móvil:** pestañas del tablero («MI COMA…», «LOG Y RE…»), acciones rápidas («Recoger / Colo…», «Acción de misi…», «Botiquín / Ord…») y placeholder del buscador de biblioteca. Ningún texto debe cortarse ni salirse de su bloque en 390px, vertical ni horizontal. La barra inferior («Terminar punto de inflexión», «Finalizar partida») legible y tocable.

8. **Favicon:** falta y la consola marca 404 de favicon.ico. Agrega uno con el icono de la app.

Verifica en móvil (390px) y escritorio, vertical y horizontal, con dos jugadores en la misma sala: VS nuevo, reglas y operadores transcritos en español, Mi comando y Rival con tarjetas como las del espacio, dados dentro del canvas y sincronización funcionando después de los cambios. Sube los cambios al repo y dime qué corregiste punto por punto.

## Auditoría 2026-12-16 16:11–17:14 CST (commits hasta 6eeb896c)
Cumple: VS con figurita a color sin monograma ni página PDF, dados dentro del canvas (filas máx 5, cámara auto-fit), pestañas y barra sin texto cortado, 494 recortes de figuritas en 47 facciones cargando en biblioteca.
Tweaks que faltan:
1. Reglas y operadores transcritos en español: solo 2/47 facciones transcritas; completar las 45 restantes en tablas/pestañas móviles, nada de PDF ni inglés.
2. Mi comando aún no iguala la UI aprobada del espacio Vigías: tarjeta por personaje, imagen llenando el marco, stats 2x2, daño/curar, checks Ya jugué/Reacción, herido automático.
3. Calidad de recortes: varios son medio torso dentro de marco con etiquetas en inglés (ej. Kasrkin «Power weapon»); recortar figurita limpia cuerpo completo sin etiquetas.

## UI aprobada por Emil (2026-12-16)
La presentación de Mi comando del espacio Vigías de la Muerte es la UI que le gusta y la referencia oficial para la app: tarjeta por personaje, imagen llenando el marco, stats 2x2, daño/curar, checks, herido automático. No cambiar ese diseño sin su aprobación.
