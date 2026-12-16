# PROMPT ONE-SHOT — Kill Team Multijugador (Antigravity / Claude Code, swarm multiagente)

## Antes de trabajar (obligatorio)
Lee completas las reglas del juego: reglas breves, hojas de personaje y glosario en el repo, y las reglas oficiales gratuitas enlazadas en IMAGENES-OFICIALES.md. Haz una lista de features que las reglas exigen (órdenes, activaciones, contraacción, herido, dados, críticos, penetración, sobrecalentamiento, puntos de inflexión) y cruza esa lista contra este prompt; si falta algo, agrégalo. Antes de escribir código, pregúntale a Emil las dudas que cambien la arquitectura o las reglas, en una sola ronda corta; lo demás decídelo tú y anótalo.

## Misión
Construye en una sola pasada la app multijugador de Kill Team descrita aquí, sin errores de compilación, lista para tweaks. Trabaja con swarm: un agente orquestador reparte en paralelo (1) backend Supabase, (2) frontend/tablero, (3) VS HyperFrames + dado 3D, (4) datos de facciones; un agente revisor verifica al final contra los criterios de aceptación. Modelos/esfuerzo: alto en arquitectura y sincronización, medio en UI repetitiva, bajo en textos. No inventes reglas: usa los datos del repo.

## Contexto del repo (léelo primero)
- `client/src/App.tsx` + `theme.css`: tablero actual Vigías de la Muerte (5 agentes, VP, daño/curar, checks Ya jugué/Reacción, fin de ronda manual, herido automático MOV −2" e Impacto +1, glosario desplegable, animaciones CSS ligeras). Es la referencia visual y de interacción: reutiliza su estética grimdark, retratos siempre visibles, botones grandes, contraste alto, móvil primero.
- `PROMPT.md`, `PROMPT-KASRKIN.md`: hojas exactas de dos comandos. `CATALOGO-MODELOS-3D.md`: STL gratis por facción. `IDEAS-MULTIJUGADOR.md`: ideas completas. `referencias-vs/`: pantallas VS de referencia. `IMAGENES-OFICIALES.md`: PDF oficiales de 47 facciones.

## Arquitectura (fija, no la cambies)
- Supabase = todo el backend: Postgres + Realtime + Auth anónima. Cuenta/proyecto nuevo, free tier. Claves solo en `.env`, nunca en código. Entrega migración SQL completa + README de setup en 5 pasos.
- Frontend: React + TypeScript + Vite, móvil primero, ligero (sin librerías pesadas; Three.js solo para dado y visor 3D). Deploy pensado para Vercel o workspace; no acoples a ninguno.
- Sincronización: cada cambio se escribe en Postgres y se propaga por Realtime; al reconectar/desbloquear, relectura completa del estado (los eventos perdidos no vuelven solos). Prueba con modo avión en los criterios.

## Funcionalidad (todo, en este orden de prioridad)
1. **Salas 2-4 jugadores**: crear sala con código corto + QR escaneable por cámara (fallback código manual), unirse, comandos repetibles distinguidos por nombre/color, quinto rechazado como sala llena, modo espectador de solo lectura, revancha en un toque.
2. **Perfiles**: nombre, foto de perfil, facción con icono original, pestaña de perfil propia y del rival con estadísticas, vidas y modelos de sus agentes.
3. **Biblioteca de facciones**: elegir comando de las facciones con datos en el repo; hojas transcritas en tablas/pestañitas ajustadas al teléfono (nunca incrustar el PDF), glosario de reglas de armas desplegable, reglas del rival visibles en partida.
4. **Partida en tiempo real**: VP con marcador compartido, daño/curar con botones e iconos (sin +/−), barra de heridas tocable, checks Ya jugué/Reacción, fin de ronda manual, herido/eliminado automáticos, deshacer último cambio sincronizado, historial automático sin clics extra (daño, eliminado, VP, ronda), log detallado de ataques opcional de 1-2 toques.
5. **Turno claro**: banner "Turno de X", agente activo resaltado en todas las pantallas, destello verde (pling pling) + vibración opcional cuando te toca, temporizador suave opcional apagado por defecto.
6. **Iniciativa con dado 3D** (Three.js): cada jugador lanza desde su pantalla, se ve rodar en todas, resultado sincronizado y justo (semilla del servidor).
7. **Pantalla VS con HyperFrames** como plantilla (HTML/CSS/GSAP, Apache 2.0, ligero y pensado para agentes; Remotion solo si se necesita su Player dentro de React): entran foto, nombre, facción e icono de cada jugador; grimdark cara a cara, estructura de equipos para 3-4 jugadores (ver referencias-vs). Animación de choque tipo Street Fighter al enfrentar agentes.
8. **Visor 3D de figurita**: rotación solo alrededor del eje Y hasta 180°, sin X ni Z; modelo pintado en Blender si el STL no tiene color, referencia oficial/fanart de alta calidad.
9. **Animaciones de batalla ligeras** (CSS, <1 s, transform/opacity, respeta reduced-motion): herido, eliminado, daño/curación flotantes, checks, barrido de punto de inflexión, VP. También cuando el cambio viene de otro jugador.
10. **Partidas guardadas**: marcador final, facciones, fecha, historial de rivalidad.

## Reglas de código
- TypeScript estricto, componentes pequeños, estado de partida en un solo store tipado; nada de `any` en datos de red.
- RLS en Supabase: cada jugador edita solo su comando; lectura para la sala; espectador sin escritura.
- Sin secretos en el repo, sin imágenes oficiales redistribuidas en público (repo privado, uso personal).
- Accesibilidad: contraste ≥4.5:1, botones ≥44 px, texto nunca fuera de su bloque, verificado en móvil vertical y horizontal.

## Criterios de aceptación (verifícalos tú antes de entregar)
- [ ] Compila sin errores y corre en móvil.
- [ ] Dos navegadores en la misma sala ven VP/daño/checks/ronda en tiempo real.
- [ ] Modo avión 30 s y reconectar: el estado se re-lee completo y coincide.
- [ ] QR y código manual unen a la sala; quinto jugador rechazado.
- [ ] Dado 3D: mismo resultado en todas las pantallas.
- [ ] VS HyperFrames se genera solo con nombre/foto/facción; visor 3D solo gira en Y ≤180°.
- [ ] Herido aplica MOV −2" e Impacto +1 y revierte al curar; fin de ronda manual.
- [ ] README con setup Supabase + `.env.example`.

## Entrega
Código completo en el repo, migración SQL, README, y lista corta de tweaks pendientes. Si algo no cabe en one-shot, déjalo funcionando en su versión mínima y anótalo, no lo dejes a medias roto.

## Dos modos de partida (Emil, 2026-12-16)
- **Modo simplificado (sin log)**: solo marcar daño, Ya jugó y Reacción. Nada de registrar acciones.
- **Modo completo (con log)**: cada jugador apunta las acciones gastando LPA por personaje en tiempo real (se movió, corrió, atacó, etc.), sin anotar pulgadas; el daño entre figuras queda en el historial.
- **Reacción (contraacción)**: el botón solo aparece cuando ya activaste a todos tus agentes y al rival aún le quedan agentes listos; cada agente puede contraaccionar una vez por punto de inflexión con una acción de 1 LPA. Si aún tienes agentes sin jugar, no hay botón de reacción.
- El modo se elige al crear la sala y se puede cambiar solo entre partidas.
- Imágenes base: las de los PDF oficiales, como en el space actual. Si se consiguen modelos 3D de buena calidad, se usan en el visor. Subir fotos propias de las figuritas a Supabase Storage y ajustarlas en la app: fase 2 opcional, no bloquea el one-shot.
- Dados 3D estilo Warhammer oficial: crema hueso, puntos negros, calavera en el 6, profundidad y animación de lanzamiento con física ligera.

## Sistema de dados de combate (Emil, 2026-12-16)
- Ataque: se lanzan los dados de ATK del arma; éxito si iguala o supera el Impacto; 6 = crítico (salvo reglas que lo cambien, ej. Letal 5+).
- Defensa: siempre 3 dados de defensa; éxito si iguala o supera la Salvación; 6 = crítico defensivo.
- Penetración X: el defensor tira X dados menos. Saturación y demás reglas de armas se aplican según el glosario.
- Resolución visual: dado que pasa parpadea y queda iluminado (verde éxito, dorado crítico); el que falla se apaga. En defensa, cada éxito cancela un éxito de ataque con animación de dados que se quitan enfrentados; crítico defensivo cancela crítico o éxito normal según reglas.
- Sobrecalentamiento/peligro: el dado malo parpadea en rojo y aplica el daño al atacante.
- Todo sincronizado: ambos jugadores ven la misma tirada y resolución paso a paso.
- Cada jugador ve los dados en su pantalla, ataque y defensa sincronizados en tiempo real.
- Éxito crítico: pantallita tipo Baldur's Gate 3 / D&D con "¡ÉXITO CRÍTICO!" solo para críticos; igual aviso especial cuando una defensa crítica cancela el ataque.
- Crítico no siempre es 6: Letal 5+ y reglas de facción/personaje pueden hacer crítico el 5 (o bajarlo más); el sistema de dados lee el umbral de crítico del arma y de las reglas activas, no lo fija en 6.
- Antes de construir: entrega/actualiza el diagrama DIAGRAMA-FEATURES-REGLAS.html (features contra reglas y cómo se conectan) para que Emil lo revise.

## Actualizaciones automáticas de reglas y balance (Emil, 2026-12-16)
- Pipeline sin intervención de Emil: Edge Function programada (cron) revisa las fuentes oficiales gratuitas de reglas/balance; si hay versión nueva, descarga, extrae texto, compara contra la versión guardada y genera el diff.
- Los cambios seguros (números de hojas, armas, puntos) se aplican solos a Supabase con registro de versión y fecha; la app muestra "reglas actualizadas a X".
- Cambios que alteren estructura o reglas nuevas no se aplican a ciegas: quedan en una cola de revisión con el diff listo para aprobar en un toque.
- Migraciones de base por GitHub Actions; limpieza de salas viejas con pg_cron; todo con respaldo de la versión anterior para revertir.

## Cuenta y entorno local (Emil, 2026-12-16)
- Repo: https://github.com/SAUCEDONAVA2002/WARHAMMER-TEAMKILL — cuenta GitHub SAUCEDONAVA2002. Emil tiene varias cuentas en su computadora: trabaja solo con esta, verifica la cuenta activa antes de cualquier push.
- De momento todo en local: SQL local (Supabase local con Docker o Postgres local) con la misma migración que luego irá a Supabase en la nube. La app completa debe poder probarse en local, dos navegadores en la misma red, sin cuenta de Supabase todavía.
- Cuando Emil tenga la cuenta nueva de Supabase, se cambia solo la URL y las claves en .env; nada de reescribir código.
