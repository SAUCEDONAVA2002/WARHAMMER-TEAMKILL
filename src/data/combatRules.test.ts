import assert from "node:assert/strict";
import { test } from "node:test";
import { COMBAT_RULES, combatRulesFor, concealedShot, counteractsWithAnyOrder } from "./combatRules";
import { FACTION_MAP } from "./factions";

test("toda regla apunta a una facción y a agentes que existen", () => {
  for (const rule of COMBAT_RULES) {
    const ids = FACTION_MAP[rule.factionId]?.operatives.map((operative) => operative.id);
    assert.ok(ids, rule.factionId);
    for (const id of [...(rule.onlyFor ?? []), ...(rule.needs ? [rule.needs] : [])])
      assert.ok(ids.includes(id), `${rule.factionId}: ${id}`);
  }
});

test("separa atacante de defensor y disparo de combate", () => {
  const plague = { factionId: "plague-marines", templateId: "fighter", standing: ["fighter"] };
  assert.match(combatRulesFor({ ...plague, role: "attack", kind: "shoot" }).join(), /2 disparos/);
  assert.match(combatRulesFor({ ...plague, role: "defend", kind: "fight" }).join(), /con 4\+ resta 1/);
  const kelermorph = { factionId: "wyrmblade", templateId: "wyrmblade-kelermorph", standing: [] };
  assert.match(combatRulesFor({ ...kelermorph, role: "defend", kind: "shoot" }).join(), /Penetración/);
  assert.doesNotMatch(combatRulesFor({ ...kelermorph, role: "defend", kind: "fight" }).join(), /Penetración/);
});

test("el médico solo se recuerda mientras sigue en pie", () => {
  const base = { factionId: "kasrkin", templateId: "soldado-kasrkin", role: "defend", kind: "shoot" } as const;
  assert.match(combatRulesFor({ ...base, standing: ["medico-combate-kasrkin"] }).join(), /Médico/);
  assert.doesNotMatch(combatRulesFor({ ...base, standing: ["soldado-kasrkin"] }).join(), /Médico/);
  const self = { ...base, templateId: "medico-combate-kasrkin", standing: ["medico-combate-kasrkin"] };
  assert.doesNotMatch(combatRulesFor(self).join(), /Médico/);
});

test("reaccionar con cualquier orden depende del equipo o del agente", () => {
  assert.equal(counteractsWithAnyOrder("plague-marines", "fighter"), true);
  assert.equal(counteractsWithAnyOrder("scout-squad", "sergeant"), true);
  assert.equal(counteractsWithAnyOrder("scout-squad", "warrior"), false);
  assert.equal(counteractsWithAnyOrder("kasrkin", "soldado-kasrkin"), false);
});

test("con orden Oculto solo se dispara un arma Silenciosa", () => {
  const rifle = { name: "Rifle láser", rules: [] };
  const silent = { name: "Rifle láser", rules: ["Pesada", "Silenciosa"] };
  const hidden = { activated: true, orderState: "conceal" } as const;
  assert.equal(concealedShot("kasrkin", hidden, rifle), "blocked");
  assert.equal(concealedShot("kasrkin", hidden, silent), "clear");
  assert.equal(concealedShot("kasrkin", { activated: true, orderState: "engage" }, rifle), "clear");
  assert.equal(concealedShot("kasrkin", { activated: false, orderState: "conceal" }, rifle), "pending");
});

test("los dos disparos del Artillero Intercesor Pesado piden la misma orden", () => {
  const gunner = FACTION_MAP["angels-of-death"].operatives.find((operative) => operative.id === "aod-heavy-gunner");
  const shots = gunner?.weapons.filter((weapon) => weapon.kind === "ranged") ?? [];
  assert.ok(shots.some((weapon) => weapon.name.startsWith("Bólter pesado")));
  for (const weapon of shots) {
    assert.equal(concealedShot("angels-of-death", { activated: true, orderState: "conceal" }, weapon), "blocked");
    assert.equal(concealedShot("angels-of-death", { activated: false, orderState: "conceal" }, weapon), "pending");
    assert.equal(concealedShot("angels-of-death", { activated: false, orderState: "engage" }, weapon), "clear");
  }
});

test("el perfil estático de los rifles Ratling puede ser Silencioso y no se bloquea", () => {
  const hidden = { activated: true, orderState: "conceal" } as const;
  const rifles = FACTION_MAP.ratlings.operatives.flatMap((operative) => operative.weapons).filter((weapon) => /^Rifle /.test(weapon.name));
  const conditional = rifles.filter((weapon) => concealedShot("ratlings", hidden, weapon) === "conditional");
  assert.ok(conditional.length > 0);
  assert.ok(conditional.every((weapon) => weapon.name.endsWith("(estático)")));
  assert.equal(concealedShot("ratlings", hidden, { name: "Rifle de batalla", rules: [] }), "blocked");
});
