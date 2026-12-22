import assert from "node:assert/strict";
import { test } from "node:test";
import { COMBAT_RULES, combatRulesFor, counteractsWithAnyOrder } from "./combatRules";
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
