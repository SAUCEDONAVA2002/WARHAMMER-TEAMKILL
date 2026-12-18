# Space Kill Team — frontend tal cual (2026-12-18)

Copia del frontend del space de Muse `mcp-kill-team` tal como quedó tras el rediseño aprobado por Emil, para que Antigravity rediseñe la app de Vercel igual (ver `../DISENO-FINAL-APP.md` y `../capturas-diseno/`).

- `client/index.html` + `client/src/` (App.tsx, theme.css, api.ts, data/, types/): fuente React/TypeScript completa del frontend.
- `client/dist/index.html`: HTML renderizado de entrada del build actual.
- Las imágenes de operativos (`client/src/assets/operatives/**`, cientos de JPG) no se duplican aquí: ya están en este repo en `personajes/` e `imagenes/`.
- Es fullstack en Muse (salas/sincronización vía acciones del servidor); este frontend solo no corre salas sin backend. En Vercel conectar a Supabase como la app actual, aprovechando toda la pantalla y con animaciones nivel mobile game (a cargo de Antigravity).
