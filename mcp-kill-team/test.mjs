// Prueba real: initialize + tools/list + llamadas
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const srv = spawn(process.execPath, ["server.mjs"], { cwd: fileURLToPath(new URL(".", import.meta.url)) });
let buf = ""; const pending = new Map();
srv.stdout.setEncoding("utf8");
srv.stdout.on("data", (c) => { buf += c; let i;
  while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!l.trim()) continue; const m = JSON.parse(l);
    if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } } });
let id = 0;
const call = (method, params) => new Promise((res) => {
  const myId = ++id; pending.set(myId, res);
  srv.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: myId, method, params }) + "\n"); });

const init = await call("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1" } });
console.log("initialize:", init.result.serverInfo);
srv.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
const tools = await call("tools/list", {});
console.log("tools:", tools.result.tools.map(t => t.name).join(", "));
for (const [name, args] of [["app_info", {}], ["repo_status", { limit: 3 }], ["list_factions", {}],
    ["list_operatives", { query: "plague" }], ["pending_tweaks", {}],
    ["roll_dice", { count: 4, seed: 42, target: 3 }],
    ["combat_roll", { atk: 4, hit: 3, save: 3, penetration: 1, seed: 42 }],
    ["search_rules", { query: "letal" }]]) {
  const r = await call("tools/call", { name, arguments: args });
  console.log(`\n${name}:\n` + r.result.content[0].text.slice(0, 500));
}
srv.kill();
