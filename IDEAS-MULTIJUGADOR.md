# Ideas multijugador Kill Team (anotadas 2026-12-16, de Emil)

## Ideas de Emil
- Iniciativa con dado digital 3D (Three.js): cada jugador lanza desde su pantalla y se ve rodar.
- Destello verde en pantalla (pling pling) cuando es tu turno, para saber que te toca sin estar mirando.
- Registro de batalla (qué figurita atacó a cuál, con qué acción): posible, pero ojo, puede meter ruido y muchos clics; si se hace, que sea opcional y de 1-2 toques.
- Animación de choque tipo juego de pelea (Street Fighter): "tal VS tal" al enfrentar agentes.
- Gran parte lo pueden construir Claude Code/Antigravity; Muse integra y ajusta sobre el repo.
- Cada jugador puede ver las reglas y hojas de la facción del contrincante, transcritas con la estética de la app y ajustadas al teléfono (tablas y pestañitas dentro de la partida), sin incrustar el PDF oficial.
- Puntos de victoria sincronizados en tiempo real con marcador compartido.

## Propuestas extra (Muse, como game developer)
- Orden de activación claro: banner "Turno de X", agente activo resaltado en todas las pantallas, y aviso sonoro/vibración opcional al cambiar de turno.
- Temporizador suave por activación (opcional, apagado por defecto) para partidas ágiles entre amigos.
- Historial mínimo automático: solo eventos que ya registras (daño, eliminado, VP, fin de ronda) sin clics extra; el log detallado de ataques queda opcional.
- Deshacer último cambio (undo) sincronizado: el error más común en mesa es tocar mal un contador.
- Modo espectador: un quinto puede ver la partida sin editar, útil para el grupo.
- Revancha en un toque: misma sala, comandos reiniciados, iniciativa nueva.
- Guardado de partidas terminadas: marcador final, facciones y fecha, para llevar la rivalidad entre amigos.
- Biblioteca de facciones: elegir comando desde las 50 facciones con imagen oficial, hojas transcritas y glosario; cada quien arma su lista antes de entrar a la sala.
- Sin conexión: si se cae el internet, la partida sigue local y se sincroniza al volver (relectura completa al reconectar, ya en el prompt).
- Accesibilidad en mesa: botones grandes, contraste alto, retratos siempre visibles (ya aplicado).

## Más ideas de Emil (2026-12-16)
- Pantalla VS tipo Street Fighter hecha con Remotion como plantilla de video: solo se inserta nombre del jugador, facción con la que juega e imagen de perfil, y se genera la animación de versus.
- Pestaña de perfil por jugador, con iconos originales de las facciones.
- Ver estadísticas del otro jugador en su perfil: vidas de sus personajes y sus modelos, igual que el propio tablero.
- Todo ligero: que no pese ni le cueste al workspace ni a la app correrlo (animaciones CSS/plantilla pregenerada, imágenes optimizadas).

## Referencias de pantalla VS (imágenes de Emil en referencias-vs/)
- vs-1-oscuro-ranked: oscuro grimdark, facciones cara a cara, VS grande al centro en franja roja, datos de partida abajo y botón START.
- vs-2-comic: cómic vertical, corte diagonal con VS en explosión, personajes grandes.
- vs-3-equipos: equipos 3 contra 3 con retratos en franjas y VS central (útil para 2-4 jugadores).
- vs-4-mortal-kombat: retratos enormes enfrentados, VS en llamas al centro.
Dirección: grimdark como la 1/4 para Kill Team, estructura de equipos como la 3 para hasta 4 jugadores, plantilla Remotion donde entran foto de perfil, nombre, facción e icono.

## Arquitectura (Emil, 2026-12-16)
- Supabase = todo el backend (base de datos, Realtime, salas, perfiles).
- El workspace/space de Muse = frontend, que se actualiza solo con los datos de Supabase en tiempo real.
- Vercel como posible hosting del frontend: se decide después.

## Imágenes y modelos 3D por figurita (Emil, 2026-12-16)
- Buscar imagen de cada figurita de cada facción: oficial de los PDF y también arte de fans en alta calidad, como referencia de color.
- Si un STL no tiene colores, pintarlo en Blender usando esas referencias y guardarlo dentro de la app.
- Visor 3D de la figurita: rotación solo alrededor del eje Y (vertical, arriba-abajo), hasta 180 grados, sin girar en X ni en Z. Ligero.
- Dados 3D basados en los dados Warhammer oficiales (referencias-vs/dados-warhammer.jpg): hueso crema, puntos negros, calavera en el 6, con profundidad, física y animación de lanzamiento tipo https://youtube.com/shorts/ah_Vofvlj8c
