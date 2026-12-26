import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildShooting, type Fighter } from "../components/board/combat/buildCombat";
import type { OperativeState, OperativeTemplate, WeaponProfile } from "../types/game";
import {
  awaitingCover,
  chooseCover,
  decidingSides,
  keepDice,
  startCombat,
  type SideContext,
} from "./combatStages";
import { parseWeaponRules } from "./kt24Rules";
import {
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

  /** La primera semilla con la que el ataque deja algún éxito que parar. */
  const asked = (rules: string[] = []) => {
    const input = buildShooting({
      attacker: fighter("a", "engage"),
      defender: fighter("b", "conceal"),
      weapon: rifle(rules),
      physical: false,
      inCover: true,
      obscured: false,
      vantage: 2,
      coverTerrain: "light",
    });
    const combat = Array.from({ length: 50 }, (_, i) => startCombat(input, `s${i}`, context)).find((rolled) =>
      rolled.attackDice.some((die) => die.isSuccess),
    );
    assert.ok(combat);
    return combat;
  };

  test("la defensa espera a que el defensor conteste", () => {
    const combat = asked();
    assert.equal(awaitingCover(combat), true);
    assert.equal(combat.status, "rolling");
    assert.equal(combat.defenseDice.length, 0);
    assert.deepEqual(decidingSides(combat), ["defender"]);
    for (const side of ["attacker", "defender"] as const) assert.throws(() => keepDice(combat, side, context));
  });

  test("guarda lo que eligió: un crítico o dos normales", () => {
    const kept = (cover: "crit" | "extra") => {
      const done = chooseCover(asked(), cover, context);
      assert.equal(done.defenseDice.length, 3);
      assert.throws(() => chooseCover(done, cover, context));
      return done.defenseDice.filter((die) => die.autoRetained).map((die) => die.isCrit);
    };
    assert.deepEqual(kept("crit"), [true]);
    assert.deepEqual(kept("extra"), [false, false]);
  });

  test("con un solo dado de defensa no pregunta y guarda el crítico", () => {
    const combat = asked(["Penetración 2"]);
    assert.equal(awaitingCover(combat), false);
    assert.deepEqual(
      combat.defenseDice.map((die) => die.isCrit),
      [true],
    );
  });

  test("con dados físicos queda anotada en la tirada", () => {
    assert.equal(attack([], true).attackDice[0].setup?.vantageCover, true);
    assert.equal(attack(["Saturación"], true).attackDice[0].setup?.vantageCover, undefined);
  });
});
