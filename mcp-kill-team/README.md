# MCP Kill Team

Servidor MCP propio (stdio, JSON-RPC, Node ≥18, **sin dependencias**) para trabajar
siempre con la app multijugador de Kill Team del repo privado
`SAUCEDONAVA2002/WARHAMMER-TEAMKILL`.

## Herramientas
- `repo_status` — últimos commits del repo
- `list_factions` — las 47 facciones con id y nombre en español
- `list_operatives` — operadores con ficha (LPA/MOV/SALV/HERIDAS), filtro por texto
- `search_rules` — busca en el glosario y datos de facciones (letal, penetración, herido…)
- `roll_dice` — D6 con semilla reproducible, éxitos y críticos
- `combat_roll` — combate completo: ATK vs Impacto, defensa 3 dados vs Salvación,
  Penetración, crítico configurable (Letal 5+ = `critOn: 5`)
- `pending_tweaks` — tweaks pendientes locales
- `app_info` — repo, rutas y conteos

Los datos salen de la app (`src/data/factions.ts`, `factionRealRosters.ts`, `glossary.ts`).
Por defecto busca la app en la carpeta superior (o en `../app-antigravity`); si el clon está en otro lado, define `KT_APP_DIR`.

## Registrarlo

Antigravity / Claude Code (`mcp.json` o `.mcp.json` del proyecto):

```json
{
  "mcpServers": {
    "kill-team": {
      "command": "node",
      "args": ["/ruta/al/repo/mcp-kill-team/server.mjs"],
      "env": { "KT_APP_DIR": "/ruta/al/repo" }
    }
  }
}
```

En el workspace de Muse la ruta es
`~/workspace/killteam/mcp-kill-team/server.mjs` y `KT_APP_DIR` puede omitirse
(usa `../app-antigravity`).

## Probar
```bash
node test.mjs   # initialize + tools/list + llamadas reales
```

Sin secretos: `repo_status` lee el historial con `git` del clon local.
