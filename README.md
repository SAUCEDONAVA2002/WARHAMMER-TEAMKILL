# TEAM KILL: Tablero Tactico Multijugador KT24

Aplicacion movil primero para partidas de Warhammer 40,000 Kill Team (2 a 4 jugadores y espectadores), con sincronizacion en tiempo real, hojas de faccion, pantalla VS HyperFrames, visor 3D y dado Warhammer 3D.

## Correr en local y probar entre dos navegadores

1. Instala dependencias con `npm install` (requiere Node.js y Bun instalados para el servidor SQL local).
2. Copia `.env.example` a `.env` y deja `VITE_SUPABASE_URL=` y `VITE_SUPABASE_ANON_KEY=` vacias para usar el modo local (Postgres embebido PGlite + WebSocket en puerto `8787`).
3. Ejecuta `npm run dev` para levantar la base local y el cliente Vite en `http://localhost:5173`.
4. Abre `http://localhost:5173` en dos navegadores distintos (o ventana normal + incognito, o tu celular conectado al mismo Wi-Fi usando la IP local en `:5173`).
5. En el navegador 1 pulsa **Crear Sala**, copia el codigo o muestra el QR; en el navegador 2 entra con **Unirse a Sala** (codigo manual o escaneo QR) y lanza la **Pantalla VS**.

## Conectar a Supabase Cloud (cuenta saucedonava2002@gmail.com o migrar a otra cuenta)

El proyecto usa la misma migracion SQL en local y en la nube (`supabase/migrations/20261216000001_kill_team_multiplayer.sql`). Para pasar a Supabase Cloud o cambiar de cuenta no necesitas tocar codigo:

1. Inicia sesion y enlaza tu proyecto de Supabase (por ejemplo en la cuenta `saucedonava2002@gmail.com` u otra nueva) y ejecuta `supabase db push` para aplicar tablas, RLS, RPCs y Realtime.
2. En `.env`, rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con las claves publicas del proyecto destino y reinicia `npm run dev`.
