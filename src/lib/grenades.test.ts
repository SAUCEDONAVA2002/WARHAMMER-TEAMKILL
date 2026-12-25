import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { weaponChoices } from "../components/board/combat/useCombatFlow";
import { FACTION_MAP } from "../data/factions";
import { GRENADE_BANS, GRENADIERS, ONCE_PER_ROUND_THROWERS } from "../data/grenades";
import type { ActionLogEntry, OperativeState } from "../types/game";
import { grenadeShotEntry, grenadeStates, grenadeUses, spendsGrenade, withGrenades, type GrenadeState } from "./grenades";
import type { Loadout } from "./loadout";
import { actionEntry, actionUses, sheetActions } from "./operativeActions";

const loadout: Loadout = {
  choices: { "ue-explosive-grenades": "frag-krak", "ue-utility-grenades": "smoke-2" },
  equipment: ["ue-explosive-grenades", "ue-utility-grenades"],
};

const op: OperativeState = {
  id: "op1",
  roomId: "r",
  playerId: "a",
  templateId: "aod-intercessor-gunner",
  customName: "Uno",
  role: "",
  maxWounds: 14,
  damage: 0,
  baseApl: 3,
  aplModifier: 0,
  apSpent: 0,
  orderState: "engage",
  activated: false,
  reacted: false,
  medicSavedThisRound: false,
  portraitUrl: "",
  sortOrder: 0,
  updatedAt: "",
};

const at = (
  id: string,
  second: number,
  payload: Record<string, unknown>,
  round = 1,
): ActionLogEntry => ({
  id,
  roomId: "r",
  playerId: "a",
  operativeId: "op1",
  round,
  kind: "action",
  summary: "",
  payload,
  createdAt: `2026-12-24T10:00:${String(second).padStart(2, "0")}.000Z`,
});

const states = (
  factionId: string,
  templateId: string,
  logs: ActionLogEntry[] = [],
  chosen: Loadout | null = loadout,
  round = 1,
): GrenadeState[] =>
  grenadeStates({ factionId, templateId, playerId: "a", loadout: chosen, uses: grenadeUses(logs), round });

const summary = (list: GrenadeState[]) =>
  list.map(({ kind, free, left, blocked }) => `${kind}:${free ? "gratis" : left}${blocked ? "!" : ""}`);

describe("granadas", () => {
  test("el reparto elegido da los usos a todo el comando y cada tiro los descuenta", () => {
    assert.deepEqual(summary(states("angels-of-death", "aod-intercessor-gunner")), ["frag:1", "krak:1", "smoke:2"]);
    const [frag] = states("angels-of-death", "aod-intercessor-gunner");
    assert.ok(frag);
    const shot = grenadeShotEntry(op, frag, "c1");
    assert.match(shot.summary, /quedan 0 de 1/);
    const logs = [at("l1", 1, shot.payload)];
    assert.deepEqual(summary(states("angels-of-death", "aod-eliminator", logs)), ["frag:0!", "krak:1", "smoke:2"]);
  });

  test("sin equipo no hay granadas, salvo las propias de la ficha", () => {
    assert.deepEqual(states("angels-of-death", "aod-eliminator", [], null), []);
    assert.deepEqual(summary(states("angels-of-death", "aod-grenadier", [], null)), ["frag:gratis", "krak:gratis"]);
  });

  test("quien es Granadero no descuenta y tira con Impacto mejorado", () => {
    const own = states("plague-marines", "bombardier", [], null);
    assert.deepEqual(summary(own), ["krak:gratis", "blight:gratis"]);
    const template = FACTION_MAP["plague-marines"]?.operatives.find(({ id }) => id === "bombardier");
    assert.ok(template);
    assert.ok(template.weapons.every(({ name }) => !name.startsWith("Granada")), "ya no vienen como arma fija");
    const armed = withGrenades(template, "plague-marines", own).weapons.filter((weapon) => weapon.grenade);
    assert.deepEqual(armed.map(({ name, hit, rules }) => [name, hit, rules.includes("Tóxica*")]), [
      ["Granada krak", 3, false],
      ["Granada de plaga", 3, true],
    ]);
  });

  test("las granadas de plaga del equipo de facción tienen dos usos", () => {
    const chosen: Loadout = { choices: {}, equipment: ["pm-blight-grenades"] };
    const spend = (n: number) => Array.from({ length: n }, (_, i) => at(`l${i}`, i + 1, { grenade: "blight" }));
    assert.deepEqual(summary(states("plague-marines", "warrior", [], chosen)), ["blight:2"]);
    assert.deepEqual(summary(states("plague-marines", "warrior", spend(2), chosen)), ["blight:0!"]);
    assert.deepEqual(summary(states("plague-marines", "bombardier", spend(2), chosen)), ["krak:gratis", "blight:gratis"]);
  });

  test("descartar la tirada o corregir la acción devuelve el uso; la revancha los repone", () => {
    const shot = at("l1", 1, { grenade: "krak", combatId: "c1" });
    const smoke = at("l2", 2, { grenade: "smoke" });
    const full = ["frag:1", "krak:1", "smoke:2"];
    const after = (...extra: ActionLogEntry[]) =>
      summary(states("angels-of-death", "aod-eliminator", [shot, smoke, ...extra]));
    assert.deepEqual(after(), ["frag:1", "krak:0!", "smoke:1"]);
    assert.deepEqual(
      after(at("l3", 3, { combatId: "c1", combatDiscarded: true }), at("l4", 4, { opActionUndo: "l2" })),
      full,
    );
    assert.deepEqual(after(at("l5", 5, { combatId: "c1" })), ["frag:1", "krak:0!", "smoke:1"]);
    assert.deepEqual(after(at("l6", 6, { skipVs: true })), full);
  });

  test("Kasrkin y Exploradores lanzan una de humo y una aturdidora gratis por punto de inflexión", () => {
    assert.deepEqual(summary(states("kasrkin", "soldado-kasrkin", [], null)), ["smoke:gratis", "stun:gratis"]);
    const used = [at("l1", 1, { grenade: "smoke", grenadeFree: true })];
    assert.deepEqual(summary(states("kasrkin", "soldado-kasrkin", used, null)), ["smoke:0!", "stun:gratis"]);
    assert.deepEqual(summary(states("kasrkin", "soldado-kasrkin", used, null, 2)), ["smoke:gratis", "stun:gratis"]);
    assert.deepEqual(summary(states("kasrkin", "soldado-kasrkin", used)), ["frag:1", "krak:1", "smoke:2", "stun:gratis"]);
    assert.deepEqual(states("kasrkin", "sargento-kasrkin", [], null), []);
  });

  test("quien solo usa las armas de su ficha no lanza granadas", () => {
    assert.deepEqual(states("chaos-cult", "chaos-cult-torment"), []);
    assert.deepEqual(summary(states("chaos-cult", "chaos-cult-mutant")), ["frag:1", "krak:1"]);
    assert.deepEqual(summary(states("inquisitorial-agents", "inquisitorial-agents-mystic")), ["smoke:2"]);
  });

  test("los demás blancos de Área no gastan otro uso y no se combate cuerpo a cuerpo con una granada", () => {
    assert.equal(spendsGrenade({ grenade: "frag", spread: { doneIds: ["x"] } }), true);
    assert.equal(spendsGrenade({ grenade: "frag", spread: { doneIds: ["x", "y"] } }), false);
    assert.equal(spendsGrenade({}), false);
    const template = FACTION_MAP["angels-of-death"]?.operatives.find(({ id }) => id === "aod-eliminator");
    assert.ok(template);
    const armed = withGrenades(template, "angels-of-death", states("angels-of-death", template.id));
    assert.ok(weaponChoices(armed.weapons).every(({ mode, weapon }) => mode === "shoot" || !weapon.grenade));
  });

  test("humo desde la ficha: cuesta 1 PA, una vez por activación y hasta agotar", () => {
    const template = FACTION_MAP["angels-of-death"]?.operatives.find(({ id }) => id === op.templateId);
    assert.ok(template);
    const smokeOf = (logs: ActionLogEntry[]) =>
      sheetActions({
        op,
        template,
        factionId: "angels-of-death",
        uses: actionUses(logs),
        round: 1,
        grenades: states("angels-of-death", template.id, logs),
      }).find(({ action }) => action.grenade === "smoke");
    const ready = smokeOf([]);
    assert.ok(ready);
    assert.deepEqual([ready.cost, ready.blocked, ready.note], [1, null, "Quedan 2 de 2"]);
    const entry = actionEntry(op, ready.action);
    assert.equal(entry.payload.grenade, "smoke");
    assert.equal(smokeOf([at("l1", 1, entry.payload)])?.blocked, "Ya usada en esta activación");
    const spent = [at("l1", 1, { grenade: "smoke" }), at("l2", 2, { grenade: "smoke" })];
    assert.equal(smokeOf(spent)?.blocked, "Sin usos en el equipo");
  });

  test("cada ficha citada existe", () => {
    const listed = [
      ...[GRENADIERS, GRENADE_BANS].flatMap((table) =>
        Object.entries(table).flatMap(([faction, entries]) => Object.keys(entries).map((id) => [faction, id])),
      ),
      ...Object.entries(ONCE_PER_ROUND_THROWERS),
    ];
    for (const [factionId, templateId] of listed) {
      assert.ok(FACTION_MAP[factionId ?? ""]?.operatives.some(({ id }) => id === templateId), `${factionId} ${templateId}`);
    }
  });
});
