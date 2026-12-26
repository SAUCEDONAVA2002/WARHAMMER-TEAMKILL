import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildShooting, type Fighter } from "../components/board/combat/buildCombat";
import type { OperativeState, OperativeTemplate, WeaponProfile } from "../types/game";
import { startCombat, type SideContext } from "./combatStages";
import { parseWeaponRules } from "./kt24Rules";
import {
  bestVantageCover,
  hasVantageCover,
  isHiddenInCover,
  needsCoverTerrain,
  withVantage,
  type VantageDrop,
} from "./vantage";

const rifle = (rules: string[]): WeaponProfile => ({
  id: "rifle",
  name: "Rifle",
  kind: "ranged",
  atk: 4,
  hit: 3,
  dmgNormal: 3,
  dmgCrit: 4,
  rules,
});

const template: OperativeTemplate = {
  id: "t",
  name: "Soldado",
  codename: "",
  role: "Soldado",
  apl: 2,
  mov: 6,
  save: 4,
  wounds: 8,
  baseMm: 28,
  portraitUrl: "",
  weapons: [],
  rules: [],
  keywords: [],
};

const fighter = (playerId: string, orderState: OperativeState["orderState"]): Fighter => ({
  op: {
    id: `${playerId}-op`,
    roomId: "r",
    playerId,
    templateId: "t",
    customName: "Soldado",
    role: "Soldado",
    maxWounds: 8,
    damage: 0,
    baseApl: 2,
    aplModifier: 0,
    apSpent: 0,
    orderState,
    activated: false,
    reacted: false,
    medicSavedThisRound: false,
    portraitUrl: "",
    sortOrder: 0,
    updatedAt: "",
  },
  template,
});

const shot = (rules: string[], vantage: VantageDrop | undefined, order: OperativeState["orderState"], physical = false) =>
  buildShooting({
    attacker: fighter("a", "engage"),
    defender: fighter("b", order),
    weapon: rifle(rules),
    physical,
    inCover: false,
    obscured: false,
    vantage,
  });

const side: SideContext = { commandPoints: 0, teamAttackReroll: null, teamDefenseReroll: null, woundsRemaining: 8 };
const context = { attacker: side, defender: side };

describe("disparar desde Vantage", () => {
  test('da Preciso 1 a 2" y Preciso 2 a 4" contra quien está En guardia', () => {
    assert.deepEqual(withVantage(["Letal 5+"], 0, "engage"), ["Letal 5+"]);
    assert.deepEqual(withVantage(["Letal 5+"], 2, "engage"), ["Letal 5+", "Preciso 1"]);
    assert.deepEqual(withVantage([], 4, "engage"), ["Preciso 2"]);
  });

  test("no da Preciso contra un objetivo Oculto", () => {
    for (const drop of [2, 4] as const) assert.deepEqual(withVantage(["Letal 5+"], drop, "conceal"), ["Letal 5+"]);
  });

  test("junto al Preciso del arma queda un solo Preciso 2", () => {
    assert.deepEqual(withVantage(["Preciso 1", "Letal 5+"], 2, "engage"), ["Letal 5+", "Preciso 2"]);
    assert.deepEqual(withVantage(["Preciso 1"], 4, "engage"), ["Preciso 2"]);
    assert.deepEqual(withVantage(["Preciso 2"], 4, "engage"), ["Preciso 2"]);
  });

  test("el disparo lo lleva en sus reglas, con dados en la app o físicos", () => {
    for (const physical of [false, true]) {
      const accurate = (vantage: VantageDrop | undefined, order: OperativeState["orderState"]) =>
        parseWeaponRules(shot([], vantage, order, physical).weaponRules).accurate;
      assert.equal(accurate(undefined, "engage"), 0);
      assert.equal(accurate(2, "engage"), 1);
      assert.equal(accurate(4, "engage"), 2);
      assert.equal(accurate(4, "conceal"), 0);
    }
  });

  test("los dados de la app guardan esos éxitos sin tirar", () => {
    const kept = (vantage: VantageDrop) =>
      startCombat(shot([], vantage, "engage"), "x", context).attackDice.filter((die) => die.autoRetained);
    assert.equal(kept(0).length, 0);
    assert.equal(kept(2).length, 1);
    assert.equal(kept(4).length, 2);
    assert.ok(kept(4).every((die) => die.isSuccess && !die.isCrit));
  });
});

describe("objetivo Oculto en cobertura", () => {
  test("solo Vantage o Buscador permiten elegirlo", () => {
    assert.equal(isHiddenInCover("conceal", true, [], 0), true);
    assert.equal(isHiddenInCover("conceal", true, [], 2, "light"), false);
    assert.equal(isHiddenInCover("conceal", true, [], 4, "light"), false);
    assert.equal(isHiddenInCover("conceal", true, ["Buscar"], 0), false);
  });

  test("sin cobertura o En guardia ya era válido", () => {
    assert.equal(isHiddenInCover("conceal", false, [], 0), false);
    assert.equal(isHiddenInCover("engage", true, [], 0), false);
  });

  test("Vantage no le quita la salvación por cobertura", () => {
    const input = buildShooting({
      attacker: fighter("a", "engage"),
      defender: fighter("b", "conceal"),
      weapon: rifle([]),
      physical: false,
      inCover: true,
      obscured: false,
      vantage: 4,
    });
    assert.equal(input.inCover, true);
  });
});

describe("salvación mejorada contra Vantage", () => {
  test("pregunta el terreno y sin respuesta o con pesado sigue oculto", () => {
    assert.equal(needsCoverTerrain("conceal", true, [], 2), true);
    assert.equal(needsCoverTerrain("conceal", true, [], 0), false);
    assert.equal(needsCoverTerrain("engage", true, [], 4), false);
    assert.equal(needsCoverTerrain("conceal", true, ["Buscar"], 4), false);
    assert.equal(isHiddenInCover("conceal", true, [], 2), true);
    assert.equal(isHiddenInCover("conceal", true, [], 2, "heavy"), true);
    assert.equal(isHiddenInCover("conceal", true, ["Buscar ligera"], 2, "heavy"), true);
    assert.equal(isHiddenInCover("conceal", true, ["Buscar"], 2), false);
  });

  test("solo la da el terreno ligero, sin Buscar ni Saturación", () => {
    assert.equal(hasVantageCover("conceal", true, [], 2, "light"), true);
    assert.equal(hasVantageCover("conceal", true, [], 2, "heavy"), false);
    assert.equal(hasVantageCover("conceal", true, [], 0, "light"), false);
    assert.equal(hasVantageCover("engage", true, [], 2, "light"), false);
    assert.equal(hasVantageCover("conceal", false, [], 2, "light"), false);
    assert.equal(hasVantageCover("conceal", true, ["Buscar ligera"], 2, "light"), false);
    assert.equal(hasVantageCover("conceal", true, ["Saturación"], 2, "light"), false);
  });

  const hit = (id: string, isCrit: boolean) => ({ id, value: isCrit ? 6 : 4, isSuccess: true, isCrit });
  const best = (crits: boolean[], rules: string[] = []) =>
    bestVantageCover({
      attackDice: crits.map((isCrit, i) => hit(`atk-${i}`, isCrit)),
      parsed: parseWeaponRules(rules),
      save: 4,
      stormShield: false,
      dmgNormal: 3,
      dmgCrit: 4,
      woundsRemaining: 20,
    });

  test("elige la que más protege según los dados de ataque", () => {
    assert.equal(best([false, false, false, false]), "extra");
    assert.equal(best([true]), "crit");
    assert.equal(best([false, false], ["Penetración 2"]), "crit");
  });

  const attack = (rules: string[], physical = false) =>
    startCombat(
      buildShooting({
        attacker: fighter("a", "engage"),
        defender: fighter("b", "conceal"),
        weapon: rifle(rules),
        physical,
        inCover: true,
        obscured: false,
        vantage: 2,
        coverTerrain: "light",
      }),
      "x",
      context,
    );

  test("los dados de la app guardan un crítico o dos normales sin tirar", () => {
    const { defenseDice, attackDice } = attack([]);
    const kept = defenseDice.filter((die) => die.autoRetained);
    assert.equal(defenseDice.length, 3);
    assert.ok(kept.length === 2 || (kept.length === 1 && kept[0].isCrit));
    assert.equal(attackDice[0].setup?.vantageCover, true);
  });

  test("con dados físicos queda anotada en la tirada", () => {
    assert.equal(attack([], true).attackDice[0].setup?.vantageCover, true);
    assert.equal(attack(["Saturación"], true).attackDice[0].setup?.vantageCover, undefined);
  });
});
