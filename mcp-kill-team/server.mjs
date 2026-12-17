#!/usr/bin/env node
// MCP propio de Kill Team — stdio JSON-RPC, sin dependencias.
// Lee los datos de la app (src/data/factions.ts y glossary.ts) si están
// disponibles; si no, usa la lista embebida de facciones.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = process.env.KT_APP_DIR ||
  [join(HERE, ".."), join(HERE, "..", "app-antigravity")].find((d) => existsSync(join(d, "src", "data"))) ||
  join(HERE, "..");
const REPO = "SAUCEDONAVA2002/WARHAMMER-TEAMKILL";

function readApp(rel) {
  const p = join(APP_DIR, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}
const factionsSrc = readApp("src/data/factions.ts");
const glossarySrc = readApp("src/data/glossary.ts");
const rostersSrc = readApp("src/data/factionRealRosters.ts").replace(/\r/g, "");

function parseFactions() {
  const out = [];
  const re = /id:\s*"([a-z0-9-]+)",\s*\n\s*name:\s*"([^"]+)",\s*\n\s*englishName:/g;
  let m;
  while ((m = re.exec(factionsSrc))) out.push({ id: m[1], name: m[2] });
  return out;
}
function parseOperatives() {
  // Operadores: bloques con name + stats LPA/MOV/SALV/HER en factions.ts
  const out = [];
  const re = /codename:\s*"([^"]+)",\s*\n\s*role:\s*"([^"]+)",\s*\n\s*apl:\s*(\d+),\s*\n\s*mov:\s*(\d+),\s*\n\s*save:\s*(\d+),\s*\n\s*wounds:\s*(\d+)/g;
  let m;
  while ((m = re.exec(factionsSrc)))
    out.push({ name: `${m[2]} "${m[1]}"`, lpa: +m[3], mov: +m[4], salv: +m[5], heridas: +m[6] });
  // Las otras 45 facciones: RAW_ROSTERS es un literal JSON dentro del archivo.
  const at = rostersSrc.indexOf("const RAW_ROSTERS");
  if (at >= 0) {
    const start = rostersSrc.indexOf("{", rostersSrc.indexOf("=", at));
    const rosters = JSON.parse(rostersSrc.slice(start, rostersSrc.indexOf("\n};", start) + 2));
    for (const { slug, operatives } of Object.values(rosters))
      for (const o of operatives)
        out.push({ name: `${o.name} [${slug}]`, lpa: o.apl, mov: o.mov, salv: o.save, heridas: o.wounds });
  }
  return out;
}

// RNG con semilla (mulberry32) — misma semilla, mismos dados en todas partes
function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const d6 = (r) => 1 + Math.floor(r() * 6);

const TOOLS = [
  { name: "repo_status", description: "Últimos commits del clon local de WARHAMMER-TEAMKILL",
    inputSchema: { type: "object", properties: { limit: { type: "number", default: 8 } } } },
  { name: "list_factions", description: "Lista las facciones de la app (47) con id y nombre en español",
    inputSchema: { type: "object", properties: {} } },
  { name: "list_operatives", description: "Operadores con ficha completa en los datos de la app; filtra por texto",
    inputSchema: { type: "object", properties: { query: { type: "string" } } } },
  { name: "search_rules", description: "Busca una regla en el glosario y datos de facciones (ej. 'letal', 'penetración', 'herido')",
    inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } },
  { name: "roll_dice", description: "Tira N dados D6 con semilla reproducible; marca éxitos (>= target) y críticos",
    inputSchema: { type: "object", properties: {
      count: { type: "number" }, seed: { type: "number" },
      target: { type: "number" }, critOn: { type: "number", default: 6 } },
      required: ["count"] } },
  { name: "combat_roll", description: "Tirada de combate Kill Team: ataque ATK vs Impacto, defensa 3 dados vs Salvación, Penetración reduce defensa, crítico configurable",
    inputSchema: { type: "object", properties: {
      atk: { type: "number" }, hit: { type: "number" }, save: { type: "number" },
      penetration: { type: "number", default: 0 }, critOn: { type: "number", default: 6 },
      seed: { type: "number" } }, required: ["atk", "hit", "save"] } },
  { name: "pending_tweaks", description: "Lee los tweaks pendientes locales (prompt de tweaks y auditoría)",
    inputSchema: { type: "object", properties: {} } },
  { name: "app_info", description: "Info de la app: repo, rutas de datos, conteos",
    inputSchema: { type: "object", properties: {} } },
];

function callTool(name, args = {}) {
  switch (name) {
    case "repo_status": {
      try {
        return execFileSync("git", ["-C", APP_DIR, "log", `-${Math.trunc(args.limit) || 8}`, "--date=iso", "--format=%h %ad %s"],
          { encoding: "utf8", timeout: 30000 });
      } catch (e) { return `No pude leer el repo: ${e.message}`; }
    }
    case "list_factions": {
      const f = parseFactions();
      return f.length ? `${f.length} facciones:\n` + f.map(x => `- ${x.name} (${x.id})`).join("\n")
        : "Sin datos de la app: define KT_APP_DIR apuntando al clon de la app.";
    }
    case "list_operatives": {
      let ops = parseOperatives();
      if (args.query) ops = ops.filter(o => o.name.toLowerCase().includes(args.query.toLowerCase()));
      return ops.length ? ops.map(o => `${o.name}: LPA${o.lpa} MOV${o.mov}" SALV${o.salv}+ HER${o.heridas}`).join("\n")
        : "Sin operadores con ficha en los datos locales (o sin coincidencia).";
    }
    case "search_rules": {
      const q = args.query.toLowerCase();
      const hits = [];
      for (const [label, src] of [["glosario", glossarySrc], ["facciones", factionsSrc]])
        for (const line of src.split("\n"))
          if (line.toLowerCase().includes(q) && line.trim().length > 3)
            hits.push(`[${label}] ${line.trim().slice(0, 220)}`);
      return hits.length ? hits.slice(0, 30).join("\n") : `Sin resultados para "${args.query}".`;
    }
    case "roll_dice": {
      const r = rng(args.seed ?? Date.now());
      const rolls = Array.from({ length: args.count }, () => d6(r));
      const critOn = args.critOn ?? 6;
      return JSON.stringify({ rolls,
        successes: args.target ? rolls.filter(v => v >= args.target).length : undefined,
        criticals: rolls.filter(v => v >= critOn).length, seed: args.seed ?? null });
    }
    case "combat_roll": {
      const r = rng(args.seed ?? Date.now());
      const critOn = args.critOn ?? 6, pen = args.penetration ?? 0;
      const attack = Array.from({ length: args.atk }, () => d6(r));
      const defense = Array.from({ length: Math.max(0, 3 - pen) }, () => d6(r));
      const atkCrit = attack.filter(v => v >= critOn).length;
      const atkHit = attack.filter(v => v >= args.hit && v < critOn).length;
      const defCrit = defense.filter(v => v >= 6).length;
      const defSave = defense.filter(v => v >= args.save && v < 6).length;
      // Crítico defensivo cancela un crítico; salvación normal cancela un éxito normal
      const critThrough = Math.max(0, atkCrit - defCrit);
      const hitThrough = Math.max(0, atkHit - defSave - Math.max(0, defCrit - atkCrit));
      return JSON.stringify({ attack, defense, atkCrit, atkHit, defCrit, defSave,
        critThrough, hitThrough, seed: args.seed ?? null });
    }
    case "pending_tweaks": {
      const files = ["PROMPT-TWEAKS-ANTIGRAVITY.md", "TWEAK-DADOS-4-JUGADORES.md",
                     "TWEAKS-AUDITORIA-2026-12-16.md"];
      const parts = [];
      for (const f of files) {
        const p = join(APP_DIR, f);
        if (existsSync(p)) parts.push(`=== ${f} ===\n` + readFileSync(p, "utf8").slice(0, 6000));
      }
      return parts.length ? parts.join("\n\n") : "Sin archivos de tweaks locales; revisa PROMPT-TWEAKS-ANTIGRAVITY.md en el repo.";
    }
    case "app_info":
      return JSON.stringify({ repo: REPO, appDir: APP_DIR,
        factions: parseFactions().length, operativesWithSheet: parseOperatives().length,
        glossaryBytes: glossarySrc.length }, null, 2);
    default: throw new Error(`Herramienta desconocida: ${name}`);
  }
}

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let msg; try { msg = JSON.parse(line); } catch { continue; }
    const reply = (result) => process.stdout.write(
      JSON.stringify({ jsonrpc: "2.0", id: msg.id, result }) + "\n");
    if (msg.method === "initialize")
      reply({ protocolVersion: msg.params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "kill-team", version: "1.0.0" } });
    else if (msg.method === "tools/list") reply({ tools: TOOLS });
    else if (msg.method === "tools/call") {
      try { reply({ content: [{ type: "text", text: callTool(msg.params.name, msg.params.arguments) }] }); }
      catch (e) { reply({ content: [{ type: "text", text: `Error: ${e.message}` }], isError: true }); }
    }
    else if (msg.method === "ping") reply({});
    // notifications (sin id) se ignoran
  }
});
