import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildFight, buildShooting, FALLBACK_MELEE_WEAPON, type Fighter } from "../components/board/combat/buildCombat";
import { combatRulesFor } from "../data/combatRules";
import { FACTION_MAP } from "../data/factions";
import type { OperativeState } from "../types/game";
import { parseWeaponRules, retainAttack } from "./kt24Rules";
import { skillEntry, skillsInRound, withSkillAtArms, type SkillAtArmsId } from "./skillAtArms";
import { passEntry, passesInRow } from "./strategyPhase";

const at = <T extends object>(entry: T, second: number, round = 2) => ({
  ...entry,
  round,
  createdAt: `2026-12-23T10:00:0${second}Z`,
});

const operative = (playerId: string): OperativeState => ({
  id: `${playerId}-op`,
  roomId: "r",
  playerId,
  templateId: "soldado-kasrkin",
  customName: "Soldado",
  role: "Soldado",
  maxWounds: 8,
  damage: 0,
  baseApl: 2,
  aplModifier: 0,
  apSpent: 0,
  orderState: "engage",
  activated: false,
  reacted: false,
  medicSavedThisRound: false,
  portraitUrl: "",
  sortOrder: 0,
  updatedAt: "",
});

const fighter = (playerId: string, skill: SkillAtArmsId | null): Fighter => {
  const template = FACTION_MAP.kasrkin?.operatives.find((op) => op.id === "soldado-kasrkin");
  assert.ok(template);
  return { op: operative(playerId), template: withSkillAtArms(template, skill) };
};

function weaponOf({ template }: Fighter, kind: "ranged" | "melee") {
  const weapon = template.weapons.find((item) => item.kind === kind);
  assert.ok(weapon);
  return weapon;
}

const severeShot = (skill: SkillAtArmsId | null, physical: boolean): boolean => {
  const attacker = fighter("a", skill);
  const shot = buildShooting({
    attacker,
    defender: fighter("b", null),
    weapon: weaponOf(attacker, "ranged"),
    physical,
    inCover: false,
    obscured: false,
  });
  return parseWeaponRules(shot.weaponRules).severe;
};

describe("habilidad con armas", () => {
  test("dura la ronda en que se elige y cada jugador tiene la suya", () => {
    const logs = [at(skillEntry("a", 2, "A", "light-em-up"), 1), at(skillEntry("b", 2, "B", "strike-fast"), 2)];
    assert.deepEqual(skillsInRound(logs, 2), { a: "light-em-up", b: "strike-fast" });
    assert.deepEqual(skillsInRound(logs, 3), {});
  });

  test("solo cuenta la primera elección de la ronda", () => {
    const logs = [at(skillEntry("a", 2, "A", "for-cadia"), 2), at(skillEntry("a", 2, "A", "light-em-up"), 1)];
    assert.deepEqual(skillsInRound(logs, 2), { a: "light-em-up" });
  });

  test("una revancha borra las elecciones de la partida anterior", () => {
    const rematch = { playerId: "a", payload: { skipVs: true } };
    const logs = [at(skillEntry("a", 1, "A", "light-em-up"), 1, 1), at(rematch, 2, 1)];
    assert.deepEqual(skillsInRound(logs, 1), {});
    assert.deepEqual(skillsInRound([...logs, at(skillEntry("a", 1, "A", "for-cadia"), 3, 1)], 1), { a: "for-cadia" });
  });

  test("como gambito, reabre la vuelta de pases", () => {
    const logs = [at(passEntry("b", 2, "B"), 1), at(skillEntry("a", 2, "A", "light-em-up"), 2), at(passEntry("b", 2, "B"), 3)];
    assert.equal(passesInRow(logs, 2), 1);
  });

  test("ningún arma Kasrkin trae Severo de serie", () => {
    const rules = FACTION_MAP.kasrkin?.operatives.flatMap((op) => op.weapons.flatMap((weapon) => weapon.rules)) ?? [];
    assert.equal(parseWeaponRules(rules).severe, false);
  });

  test("solo Fuego a discreción da Severo al disparar, con dados en la app o físicos", () => {
    for (const physical of [false, true]) {
      assert.equal(severeShot("light-em-up", physical), true);
      for (const skill of [null, "strike-fast", "ice-in-your-veins", "for-cadia"] as const)
        assert.equal(severeShot(skill, physical), false);
    }
  });

  test("el crítico de Severo solo aparece con la habilidad activa", () => {
    const dice = [5, 4, 1].map((value, i) => ({ id: `d${i}`, value, isSuccess: value >= 3, isCrit: false, cancelledBy: null }));
    const crits = (skill: SkillAtArmsId | null) =>
      retainAttack(dice, parseWeaponRules(weaponOf(fighter("a", skill), "ranged").rules), false).filter((die) => die.isCrit).length;
    assert.equal(crits("light-em-up"), 1);
    assert.equal(crits(null), 0);
  });

  test("Fuego a discreción no toca las armas cuerpo a cuerpo", () => {
    const attacker = fighter("a", "light-em-up");
    const fight = buildFight({
      attacker,
      defender: fighter("b", null),
      weapon: weaponOf(attacker, "melee"),
      defenderWeapon: FALLBACK_MELEE_WEAPON,
      physical: false,
    });
    assert.equal(parseWeaponRules(fight.weaponRules).severe, false);
  });

  test("Por Cadia suma un dado cuerpo a cuerpo sin pasar de 4", () => {
    for (const template of FACTION_MAP.kasrkin?.operatives ?? [])
      withSkillAtArms(template, "for-cadia").weapons.forEach((weapon, i) => {
        const base = template.weapons[i]?.atk ?? 0;
        assert.equal(weapon.atk, weapon.kind === "melee" ? Math.max(base, Math.min(4, base + 1)) : base);
      });
  });

  test("los recordatorios manuales siguen a la habilidad elegida", () => {
    const base = { factionId: "kasrkin", templateId: "soldado-kasrkin", role: "defend", kind: "shoot", standing: [] } as const;
    assert.match(combatRulesFor({ ...base, skill: "ice-in-your-veins" }).join(), /3 o más/);
    assert.doesNotMatch(combatRulesFor({ ...base, skill: "light-em-up" }).join(), /3 o más/);
  });
});
