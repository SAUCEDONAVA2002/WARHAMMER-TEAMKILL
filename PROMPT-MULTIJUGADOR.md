# Prompt para Claude Code y Antigravity: Kill Team multijugador con Supabase

Pega este prompt en Claude Code o en Antigravity, dentro del repo https://github.com/SAUCEDONAVA2002/WARHAMMER-TEAMKILL

---

## Objetivo

Convertir el tablero de Kill Team de este repo (Vigías de la Muerte) en una app **multijugador** para celular: dos jugadores, cada uno con su propio tablero/comando (Vigías de la Muerte y Kasrkin), conectados a la misma sala en **Supabase** (cuenta nueva, proyecto nuevo, tier gratis). Cada jugador edita solo su comando; el rival se ve en vivo, solo lectura.

## Stack y restricciones

- Frontend: el código actual del repo (React + TypeScript, mobile-first). Mantén la UX actual tal cual: contraste reforzado, personajes llenando el recuadro, retrato siempre claro, check «Ya jugué» y check «Reacción», botón manual «Terminar ronda», regla de herido con tarjeta en rojo, glosario de reglas de armas por personaje, teclado numérico telefónico para capturar puntos de victoria y daño.
- Backend: **solo Supabase** (Postgres + Realtime + Row Level Security). Nada de servidor propio, nada de Rust, nada de AWS. Tier gratis: 2 proyectos activos máximo, 500 MB de BD, pausa tras 1 semana sin actividad.
- Las claves van en variables de entorno (`.env`), nunca en el código ni en el repo. La clave pública (anon/publishable) sí puede ir en el frontend con RLS bien puesta; la service_role jamás.
- Entrega el SQL completo de migración listo para pegar en el SQL Editor de Supabase, y un README con los pasos exactos: crear cuenta, crear proyecto, pegar SQL, activar Realtime en las tablas, copiar URL y clave pública al `.env`.

## Funcionalidad multijugador

1. **Crear sala:** genera código corto de sala (6 caracteres) y un **QR** con el enlace/código para que el oponente entre escaneando con la cámara desde su tablero. Respaldo: teclear el código a mano (la cámara puede no tener permiso en el navegador).
2. **Unirse a sala:** escaneando QR con la cámara (getUserMedia + lector QR en el navegador) o tecleando el código. Al entrar elige su comando (Vigías o Kasrkin; el otro queda para el rival).
3. **Estado compartido en tiempo real** vía Supabase Realtime: puntos de victoria de ambos, daño por personaje, checks «Ya jugué» y «Reacción», número de punto de inflexión/ronda. Cada cambio se refleja al instante en el celular del otro.
4. **Permisos:** cada jugador solo puede escribir su propio comando; el del rival es solo lectura. Sin cuentas de usuario: identidad por sala + rol (jugador 1 / jugador 2) guardada en el dispositivo.
5. **Sin conexión / reconexión:** si se cae la red, el tablero sigue usable localmente y sincroniza al volver. Al reconectar (o al desbloquear el celular y volver a la app), **vuelve a leer el estado completo desde Postgres** antes de seguir: la base de datos es la fuente de verdad, no los eventos Realtime que se pudieron perder mientras no había conexión. Si en vez de Postgres Changes usas Broadcast, usa Realtime Replay (ya disponible en Supabase) para recuperar los mensajes perdidos; con Postgres Changes + relectura completa no hace falta.
6. Modo un jugador actual se conserva tal cual si no se crea sala.

## Modelo de datos sugerido (ajústalo si hay algo mejor)

- `salas`: id, codigo (único), ronda, creado_en.
- `jugadores`: id, sala_id, rol (1/2), comando (vigias/kasrkin), puntos_victoria.
- `personajes`: id, jugador_id, clave (sargento-vigia, egida, bombardero, disruptor, tirador / kasrkin...), nombre, dano, ya_jugo, reaccion.
- RLS: lectura para quien tenga el código de sala; escritura solo del propio jugador.
- Realtime activado en las tres tablas.

## Reglas del juego que la app debe reflejar (anexo)

### Estructura de la partida
- Tablero/zona de aniquilación 30" x 22", 10 dados D6, fichas y marcadores.
- Despliegue alternado por tercios en la zona de descenso (3" del borde), todos con orden de **ocultarse**.
- La partida va por **puntos de inflexión** (rondas). Cada punto de inflexión: fase de estrategia (gambitos, PM) y fase de tiroteo.
- En la fase de tiroteo los jugadores se alternan activando agentes apostados. Al activar, primero eliges **orden** (trabarse u ocultarse), luego realizas acciones gastando PA hasta tu LPA; no puedes repetir la misma acción en la activación salvo que se diga lo contrario. Al terminar, el agente queda **usado** hasta la siguiente ronda.
- **Reaccionar:** si todos tus agentes están usados pero los del oponente no, cuando te tocaría activar, un agente usado con orden de trabarse puede reaccionar con una acción gratis de 1PA, máximo una vez por agente por punto de inflexión, sin mover más de 2".

### Órdenes
- **Trabarse:** actúa normalmente y puede reaccionar.
- **Ocultarse:** no es blanco válido mientras esté cubierto; no puede Disparar ni Cargar. Moverse no quita la orden; la orden se elige de nuevo en cada activación.

### Acciones (PA)
- **Reposicionarse 1PA:** mueve hasta su MOV, sin pasar por zona de control enemiga. No si está en zona de control enemiga ni en la misma activación que Cargar o Retroceder.
- **Correr 1PA:** como Reposicionarse pero máximo 3" y sin trepar. No en zona de control enemiga ni tras Cargar.
- **Cargar 1PA:** mueve hasta MOV+2" para terminar en zona de control de un enemigo; no con orden de ocultarse, ni si ya está en zona de control, ni tras Reposicionarse/Correr/Retroceder.
- **Retroceder 1PA:** salir de la zona de control enemiga moviendo hasta MOV; no si hay otro enemigo en cuya zona de control deba quedarse.
- **Disparar 1PA:** no en zona de control enemiga ni con orden de ocultarse.
- **Combatir 1PA:** requiere un enemigo en su zona de control.
- Acciones propias de cada hoja con su costo (ej. Orden táctica 0PA, Botiquín 0PA, Escaneo Auspex 1PA, Comunicaciones de batalla 1PA).

### Herido e incapacitado
- Con la **mitad o menos de HERIDAS** restantes el agente está **herido**: MOV −2" e Impacto de todas sus armas empeora en 1 (3+ → 4+).
- Al llegar el daño a su total de HERIDAS queda **incapacitado** y sale del juego.

### Reglas de armas (glosario que muestra la app)
- **Alcance x":** solo dispara a esa distancia o menos.
- **Penetración x:** el defensor tira x dados de defensa menos.
- **Letal x+:** los éxitos de x+ son críticos.
- **Sobrecalentamiento:** si sale un 1 al impactar, el tirador sufre el daño normal del arma.
- **Choque:** cada crítico en combate descarta un éxito normal del oponente.
- **Escudo:** cada bloqueo bloquea dos éxitos sin resolver.
- **Desgarradora:** con un crítico, un éxito normal se convierte en crítico.
- **Ráfaga x":** impacta también a agentes a x" o menos del blanco.
- **Área x":** impacta a todos a x" o menos del blanco.
- **Saturación:** el defensor no puede guardar salvación por cobertura.
- **Críticos de penetración x:** con un crítico, Penetración x.
- **Devastadora x:** con un crítico, inflige x daños extra.
- **Pesada:** no puede disparar si se movió más de 3" o cargó.
- **Silenciosa:** puede disparar con orden de ocultarse.

### Comandos
- **Vigías de la Muerte (5):** Sargento Vigía (LPA3 MOV6" SALV3+ HER15), Égida (3/6"/2+/15), Bombardero Gravis (3/5"/3+/18), Disruptor (3/7"/3+/13), Tirador (3/6"/3+/15). Hojas completas en el repo (PROMPT.md).
- **Kasrkin (10):** 1 Sargento (3/6"/4+/9) + 9 elegidos; máximo uno de cada salvo Soldado, máximo cuatro Tiradores. Resto LPA2 MOV6" SALV4+ HER8. Hojas completas en el prompt del Kasrkin.

### Dónde están todas las reglas (fuentes oficiales)
- Reglas de todos los comandos gratis en Warhammer Community y en la app oficial Kill Team: https://www.warhammer-community.com/en-gb/articles/xfV8vUOg/download-the-kill-team-app-and-faction-rules-today/
- Reglas breves (Lite Rules) gratis: https://www.warhammer-community.com/en-gb/articles/124KCNWQ/download-the-lite-rules-for-kill-team-and-a-new-intercessor-team-for-free/
- Las reglas completas del núcleo van en el libro Kill Team: Core Book (de pago); las de cada comando, equipo universal y actualizaciones de balance son gratis y se actualizan.

## Modelos 3D gratis de las facciones (investigación rápida, 2026-12-15)

Sí existen, sobre todo fichas/tokens y piezas sueltas; miniaturas completas tipo proxy hay, pero de calidad variable y ojo con licencias (uso personal, no comercial):

- **Tokens y marcadores gratis:** Deathwatch Tokens y Kasrkin Tokens (Kill Team 2024) en Cults3D; Kasrkin Faction Tokens and Markers de HappyBoarMiniatures en Cults3D (gratis, licencia uso privado); tokens Kasrkin en Printables y Thingiverse (KT24 Kasrkin Tokens).
- **Piezas y conversiones gratis:** Kasrkin Conversion Kit y Cadian Conversion Kit en Cults3D; cabezas Kasrkin/ODST en Thingiverse; «kasrkin kill team» gratis en Cults3D; Kasr Murder Group en Thingiverse.
- **Buscadores para explorar:** yeggi.com/q/kasrkin+kill+team, stlfinder.com/3dmodels/kasrkin (798 resultados, mezcla gratis y de pago desde ~2 USD), Cults3D, Thingiverse, Printables, MyMiniFactory.
- Para la app: si se usan modelos 3D, que sean solo visuales opcionales (visor 3D del personaje) y con licencia que lo permita; no subir STL de terceros al repo sin permiso.

## Criterios de terminado

- Dos celulares en la misma sala ven cambios en vivo en menos de 2 segundos.
- Prueba de reconexión: un celular en modo avión (o bloqueado) mientras el rival cambia daño y puntos de victoria; al volver la conexión, su tablero queda igual que la base de datos sin recargar la página y sin duplicar cambios.
- QR y código manual funcionan para unirse.
- Nadie puede editar el comando del rival (probado con RLS).
- Sin sala, el tablero funciona igual que hoy.
- README con pasos de Supabase desde cero y SQL completo incluido.

## Corrección 2026-12-16: hasta 4 jugadores

La sala admite **de 2 a 4 jugadores**, no solo 2. Cada jugador elige su comando al entrar (puede repetirse comando entre jugadores, con nombres/colores distintos para distinguirlos), edita solo el suyo y ve a los demás en vivo en solo lectura. El modelo de datos ya lo soporta: `jugadores.rol` pasa a ser 1–4 y la sala acepta hasta 4 jugadores; el quinto intento de entrar se rechaza con aviso de sala llena. La vista debe acomodar hasta 3 rivales sin saturar la pantalla del celular (resumen compacto por rival, expandible).
- Animaciones de batalla ligeras, solo CSS (transform/opacity, <1s, sin librerías pesadas ni loops, respeta prefers-reduced-motion): al quedar herido, sacudida breve + destello rojo + rótulo «¡HERIDO!»; al ser eliminado/incapacitado, retrato a gris con sello «ELIMINADO» de golpe seco; daño con número flotante «−X», curación con destello verde, checks con pop, cambio de ronda con barrido «Punto de inflexión N», puntos de victoria con pop y brillo. Muy visual pero de bajo esfuerzo, sin cargar la app en celular. En multijugador, estas animaciones también se disparan cuando el cambio viene de otro jugador.
- Sin botones +/− para el daño: botón grande rojo «Daño · Recibe 1» con icono de explosión/gota y botón verde «Curar · Quita 1» con cruz médica (SVG, sin emojis); la barra de heridas segmentada se toca directamente para fijar el daño hasta ese segmento; el número sigue editable con teclado numérico telefónico.
- El glosario de reglas de armas de cada personaje es desplegable y comprimible (acordeón cerrado por defecto, tocar para abrir/cerrar) para mantener la tarjeta compacta en el celular.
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
- Pantalla VS con Remotion como plantilla: insertar nombre, facción e imagen de perfil de cada jugador. Pestaña de perfil con iconos de facción y estadísticas/vidas/modelos del rival visibles. Todo ligero y optimizado.
