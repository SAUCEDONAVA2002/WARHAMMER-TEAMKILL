# Team Kill: Tablero Táctico Multijugador

Aplicación web en español para dirigir partidas de Kill Team en tiempo real entre dos o más dispositivos, con las 50 facciones oficiales completas, hojas de datos, ardides, glosario de reglas y motor de dados 3D.

## Cómo correr en local entre dos navegadores (5 pasos)

1. **Instala dependencias:**
   ```bash
   bun install
   ```
   *(También funciona con `npm install`; al terminar se extraen y verifican los retratos de facción.)*

2. **Inicia el servidor local y el cliente Vite:**
   ```bash
   bun run dev
   ```
   Esto levanta el backend local con PostgreSQL embebido (PGlite) + WebSocket en el puerto `8787` y la interfaz en `http://localhost:5173`.

3. **Abre el Navegador 1 (Anfitrión):**
   Entra a `http://localhost:5173`, elige nombre, facción y crea una sala. Copia el código de sala o muestra el QR.

4. **Abre el Navegador 2 (Rival):**
   Abre una ventana de incógnito, otro navegador en el mismo equipo (`http://localhost:5173`) o entra desde el celular en la misma red Wi-Fi usando la URL de red que imprime Vite (`http://<TU_IP_LOCAL>:5173`).

5. **Únete y juega en tiempo real:**
   Introduce el código (o escanea el QR), selecciona tu facción, marca **Listo** en ambos navegadores e inicia la partida.

## Conectar con Supabase Cloud (opcional)

Por defecto el proyecto corre 100% en local sin cuentas externas. Si quieres sincronizar partidas por Internet usando la cuenta `saucedonava2002@gmail.com` u otra cuenta de Supabase:

1. Copia `.env.example` a `.env`.
2. Vincula tu proyecto de Supabase y aplica la migración SQL del repositorio:
   ```bash
   npx supabase login
   npx supabase link --project-ref <TU_PROJECT_REF>
   npx supabase db push
   ```
3. Rellena `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` dentro de `.env` con las credenciales de tu proyecto (Settings > API) y reinicia `bun run dev`.
