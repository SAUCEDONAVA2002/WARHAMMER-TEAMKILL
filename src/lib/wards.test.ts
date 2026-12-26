import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DamageWard, DiceDieResult, SideEffects, StagePower } from "../types/game";
import {
  awaitingCover,
  chooseCover,
  combatSetup,
  decidingSides,
  keepDice,
  meleeFight,
  rerollDice,
  replyDamage,
  settleFight,
  type CombatContext,
  type StagedCombat,
} from "./combatStages";
import { applyChoice, autoPlay, legalBlocks, nextActor, shockTarget, strikeDamage, type Fight } from "./fight";
import { parseWeaponRules, readDie, retainAttack, rollDefensePool } from "./kt24Rules";
import { coverGuard } from "./vantage";
import { softenBlow, wardRoll } from "./wards";

const ward = (change: Partial<DamageWard> = {}): DamageWard => ({ name: "Defensa", from: 3, by: 1, ...change });
const blow = (damage: number, isCrit = false, normal = damage) => ({ damage, isCrit, normal });
const NONE: ReadonlySet<string> = new Set();
const soften = (hit: ReturnType<typeof blow>, wards: DamageWard[], roll = 6) => softenBlow(hit, wards, NONE, () => roll).damage;

const pool = (prefix: string, values: number[]): DiceDieResult[] =>
  values.map((value, i) => ({ id: `${prefix}-${i}`, value, ...readDie(value, 4, 6), cancelledBy: null }));

const side = { commandPoints: 0, teamAttackReroll: null, teamDefenseReroll: null, woundsRemaining: 20 };
const NOBODY: CombatContext = { attacker: side, defender: side };

function roll(
  mode: "shoot" | "fight",
  attack: number[],
  defense: number[],
  effects: Partial<Record<"attacker" | "defender", SideEffects>>,
  change: Partial<StagedCombat> = {},
): StagedCombat {
  const [first, ...rest] = pool("atk", attack);
  return {
    mode,
    seed: "defensas",
    weaponRules: [],
    hitThreshold: 4,
    critThreshold: 6,
    saveThreshold: 4,
    dmgNormal: 3,
    dmgCrit: 5,
    inCover: false,
    obscured: false,
    attackDice: [{ ...first, setup: { effects, reply: { name: "Puños", dmgNormal: 2, dmgCrit: 3, rules: [] } } }, ...rest],
    defenseDice: pool("def", defense),
    hotRoll: null,
    resolvedDamage: 0,
    hasCriticalBanner: null,
    status: "rolling",
    ...change,
  };
}

const lock = (dice: DiceDieResult[]) => dice.map((die) => ({ ...die, locked: true }));
const shoot = (attack: number[], defense: number[], defender: SideEffects, change: Partial<StagedCombat> = {}) => {
  const combat = roll("shoot", attack, defense, { defender }, change);
  return keepDice({ ...combat, attackDice: lock(combat.attackDice) }, "defender", NOBODY);
};
const fightOf = (attack: number[], defense: number[], effects: Parameters<typeof roll>[3], change: Partial<StagedCombat> = {}): Fight => {
  const combat = roll("fight", attack, defense, effects, change);
  const open = settleFight({ ...combat, attackDice: lock(combat.attackDice), defenseDice: lock(combat.defenseDice) }, NOBODY);
  assert.ok(open);
  return meleeFight(open, NOBODY);
};

describe("cuánto rebaja cada defensa", () => {
  test("solo desde el daño que dice, y los críticos si los cuenta", () => {
    assert.equal(soften(blow(2), [ward()]), 2);
    assert.equal(soften(blow(3), [ward()]), 2);
    assert.equal(soften(blow(5, true, 3), [ward()]), 5);
    assert.equal(soften(blow(5, true, 3), [ward({ crits: true })]), 4);
  });

  test("la mitad redondea hacia arriba y deja 2 como poco", () => {
    const half = ward({ from: 1, crits: true, by: "half", floor: 2 });
    assert.deepEqual([5, 4, 3, 2, 1].map((damage) => soften(blow(damage), [half])), [3, 2, 2, 2, 1]);
  });

  test("con un D6 funciona desde su resultado, y la que no sale también se apunta", () => {
    const rolled = ward({ roll: 4 });
    assert.equal(soften(blow(3), [rolled], 4), 2);
    assert.equal(soften(blow(3), [rolled], 3), 3);
    assert.deepEqual(softenBlow(blow(3), [rolled], NONE, () => 3).hits, [{ name: "Defensa", by: 0, roll: 3 }]);
  });

  test("un crítico recibido como normal ya cuenta como normal para la siguiente", () => {
    const brutish = ward({ name: "Bruto", from: 1, crits: true, by: "normal" });
    assert.equal(soften(blow(6, true, 4), [brutish, ward()]), 3);
  });
});

describe("daño del disparo", () => {
  test("rebaja cada dado que pasa y dice cuál", () => {
    const done = shoot([5, 5, 6], [1, 1, 1], { wards: [ward({ crits: true })] });
    assert.equal(done.resolvedDamage, 2 + 2 + 4);
    assert.deepEqual(done.attackDice.map((die) => die.wards?.length), [1, 1, 1]);
  });

  test("la que frena un solo dado se gasta con el primero, y Devastadora no se rebaja", () => {
    const done = shoot([5, 5, 6], [1, 1, 1], { wards: [ward({ once: true })] }, { weaponRules: ["Devastadora 2"] });
    assert.equal(done.resolvedDamage, 2 + 3 + 5 + 2);
  });

  test("las que tiran usan el D6 de ese dado y repetir la cuenta da lo mismo", () => {
    const rolled = ward({ roll: 4 });
    const done = shoot([5, 5, 5, 5], [1, 1, 1], { wards: [rolled] });
    const saved = done.attackDice.filter((die) => wardRoll("defensas", die.id, rolled) >= 4).length;
    assert.equal(done.resolvedDamage, 12 - saved);
    assert.equal(shoot([5, 5, 5, 5], [1, 1, 1], { wards: [rolled] }).resolvedDamage, done.resolvedDamage);
  });

  test("Resiliencia enfermiza quita el D6 y deja 2 como poco", () => {
    const harden: StagePower = { id: "firme", name: "Firme", text: "", cost: 0, tracked: false, action: { kind: "harden", ward: "Defensa", floor: 2 } };
    const combat = roll("shoot", [5, 5, 5], [1, 1, 1], { defender: { wards: [ward({ roll: 4, crits: true })], powers: [harden] } });
    const done = rerollDice({ ...combat, attackDice: lock(combat.attackDice) }, "defender", "power", [], NOBODY, "firme");
    assert.deepEqual([done.status, done.resolvedDamage], ["defense_ready", 6]);
  });
});

describe("dados de defensa", () => {
  const defend = (change: Partial<Parameters<typeof rollDefensePool>[0]>) =>
    rollDefensePool({ seed: "x", attackDice: pool("atk", [5, 5, 6]), parsed: parseWeaponRules([]), save: 4, inCover: true, stormShield: false, ...change });
  const kept = (dice: DiceDieResult[]) => dice.filter((die) => die.autoRetained).map((die) => (die.isCrit ? "crítico" : "normal"));

  test("cada mejora de la cobertura guarda lo suyo sin añadir dados", () => {
    const guards = { extra: ["normal", "normal"], crit: ["crítico"], both: ["crítico", "normal"], crits: ["crítico", "crítico"] } as const;
    for (const [improved, expected] of Object.entries(guards)) {
      const dice = defend({ improved: improved as keyof typeof guards });
      assert.deepEqual([kept(dice), dice.length], [expected, 3], improved);
    }
  });

  test("sin cobertura o con Saturación la mejora no sirve, pero el dado que da otra regla sí", () => {
    assert.deepEqual(kept(defend({ improved: "both", inCover: false })), []);
    assert.deepEqual(kept(defend({ improved: "extra", parsed: parseWeaponRules(["Saturación"]) })), []);
    assert.deepEqual(kept(defend({ kept: "normal", inCover: false })), ["normal"]);
    assert.deepEqual(kept(defend({ kept: "normal" })), ["normal", "normal"]);
  });

  test("con Penetración se queda lo mejor", () => {
    assert.deepEqual(kept(defend({ kept: "crit", parsed: parseWeaponRules(["Penetración 2"]) })), ["crítico"]);
  });

  test("con 5 o más críticos, también al repetir", () => {
    const seeds = Array.from({ length: 40 }, (_, i) => `s${i}`);
    const dice = seeds.flatMap((seed) => defend({ seed, critSave: 5, inCover: false }));
    assert.ok(dice.some((die) => die.value === 5));
    assert.ok(dice.every((die) => die.isCrit === die.value >= 5));
    for (const seed of seeds) {
      const combat = roll("shoot", [6, 6], [1, 1, 1], { defender: { critSave: 5 } }, { seed });
      const context = { ...NOBODY, defender: { ...side, commandPoints: 1 } };
      const again = rerollDice({ ...combat, attackDice: lock(combat.attackDice) }, "defender", "command", ["def-0"], context).defenseDice[0];
      assert.equal(again.isCrit, again.value >= 5);
    }
  });

  test("la cobertura de una capa no se suma a la de Vantage, salvo si todas son críticas", () => {
    assert.equal(coverGuard(false, undefined, "extra"), undefined);
    assert.equal(coverGuard(false, "extra"), "extra");
    for (const choice of ["crit", "extra"] as const) {
      assert.equal(coverGuard(false, "choice", choice), choice);
      assert.equal(coverGuard(true, "choice", choice), choice);
      assert.equal(coverGuard(true, "extra", choice), choice);
      assert.equal(coverGuard(true, "both", choice), "both");
    }
    assert.equal(coverGuard(false, "crits"), "crit");
    assert.equal(coverGuard(true, "crits", "extra"), "crits");
  });

  const shot = (defender: SideEffects, start: Partial<StagedCombat> = {}) =>
    keepDice({ ...roll("shoot", [5, 5, 6], [], { defender }), inCover: true, ...start }, "attacker", NOBODY);

  test("una más o una crítica: espera al defensor y guarda lo que diga", () => {
    const pending = shot({ cover: "choice", wards: [ward()] });
    assert.deepEqual([awaitingCover(pending), decidingSides(pending)], [true, ["defender"]]);
    assert.deepEqual(kept(chooseCover(pending, "crit", NOBODY).defenseDice), ["crítico"]);
    const extra = chooseCover(pending, "extra", NOBODY);
    assert.deepEqual(kept(extra.defenseDice), ["normal", "normal"]);
    assert.deepEqual(combatSetup(extra).effects?.defender?.wards, [ward()]);
  });

  test("no pregunta si la regla ya dice qué guarda, sin cobertura o sin sitio para dos", () => {
    assert.deepEqual(kept(shot({ cover: "extra" }).defenseDice), ["normal", "normal"]);
    assert.deepEqual(kept(shot({ cover: "both" }).defenseDice), ["crítico", "normal"]);
    assert.deepEqual(kept(shot({ cover: "choice" }, { inCover: false }).defenseDice), []);
    const piercing = { weaponRules: ["Penetración 1"] };
    assert.deepEqual(kept(shot({ cover: "choice", kept: "normal" }, piercing).defenseDice), ["crítico", "normal"]);
    assert.equal(awaitingCover(shot({ cover: "choice" }, piercing)), true);
  });

  test("los éxitos que descarta el tirador se quitan una vez aunque el defensor tarde en elegir", () => {
    const pending = shot({ cover: "choice", blurred: true });
    const done = chooseCover(pending, "crit", NOBODY);
    assert.equal(done.attackDice.filter((die) => die.cancelledBy === "obscured").length, 1);
  });
});

describe("éxitos que descarta quien dispara", () => {
  const left = (values: number[], obscured: boolean, discards: boolean) =>
    retainAttack(pool("atk", values), parseWeaponRules([]), obscured, discards).flatMap((die) => (die.isSuccess && !die.cancelledBy ? [die.value] : []));

  test("Contramedidas quita un normal, o un crítico si no hay, sin tocar los demás críticos", () => {
    assert.deepEqual(left([6, 5, 4], false, true), [6, 4]);
    assert.deepEqual(left([6, 6], false, true), [6]);
  });

  test("con Filtros Sol Negro el oscurecido no hace descartar", () => {
    assert.deepEqual(left([5, 4], true, false), [5, 4]);
    assert.deepEqual(left([5, 4], true, true), [4]);
  });

  test("la tirada usa las reglas de cada lado", () => {
    const blurred = keepDice({ ...roll("shoot", [5, 5], [], { defender: { blurred: true } }) }, "attacker", NOBODY);
    assert.equal(blurred.attackDice.filter((die) => die.cancelledBy === "obscured").length, 1);
    const filtered = keepDice({ ...roll("shoot", [5, 5], [], { attacker: { keepsObscured: true } }), obscured: true }, "attacker", NOBODY);
    assert.equal(filtered.attackDice.filter((die) => die.cancelledBy === "obscured").length, 0);
  });
});

describe("cuerpo a cuerpo", () => {
  test("la primera vez que golpean hace la mitad y la segunda ya no", () => {
    const fight = fightOf([5, 5], [], { defender: { wards: [ward({ from: 1, crits: true, by: "half", once: true, floor: 2 })] } });
    assert.equal(strikeDamage(fight, "attacker", fight.attacker.dice[0]), 2);
    const after = applyChoice(fight, { action: "strike", dieId: "atk-0" });
    assert.ok(after);
    assert.deepEqual(after.steps.map((step) => step.damageDealt), [2]);
    assert.equal(strikeDamage(after, "attacker", after.attacker.dice[1]), 3);
  });

  test("lo que tira un D6 no se adelanta: el botón enseña el daño sin rebajar", () => {
    const rolled = ward({ by: "all", from: 1, roll: 1 });
    const fight = fightOf([5], [], { defender: { wards: [rolled] } });
    assert.equal(strikeDamage(fight, "attacker", fight.attacker.dice[0]), 3);
    assert.equal(applyChoice(fight, { action: "strike", dieId: "atk-0" })?.steps[0].damageDealt, 0);
  });

  test("Por Cadia suma 1 al primer golpe", () => {
    const fight = fightOf([5, 5], [], { attacker: { firstStrike: 1 } });
    assert.deepEqual(autoPlay(fight, ["attacker"]).steps.map((step) => step.damageDealt), [4, 3]);
  });

  test("Duelistas bloquea un crítico con un normal, salvo contra Brutal", () => {
    const duel = fightOf([5], [6], { attacker: { duels: true } });
    assert.deepEqual(legalBlocks(duel, "attacker", duel.attacker.dice[0]).map((group) => group.map((die) => die.id)), [["def-0"]]);
    const plain = fightOf([5], [6], {});
    assert.deepEqual(legalBlocks(plain, "attacker", plain.attacker.dice[0]), []);
    const brutal = { ...duel, defender: { ...duel.defender, rules: ["Brutal"] } };
    assert.deepEqual(legalBlocks(brutal, "attacker", brutal.attacker.dice[0]), []);
  });

  test("a Resueltos no le descarta nada Choque", () => {
    const fight = (defender: SideEffects) => fightOf([6], [5], { defender }, { weaponRules: ["Choque"] });
    const target = (defender: SideEffects) => shockTarget(fight(defender), "attacker", fight(defender).attacker.dice[0])?.id;
    assert.equal(target({}), "def-0");
    assert.equal(target({ steady: true }), undefined);
  });

  test("el daño de antes de tirar cuenta, no gasta turno y puede acabar el combate", () => {
    const fight = fightOf([5], [5], { attacker: { opening: 2 } });
    assert.deepEqual(fight.steps.map(({ action, damageDealt }) => [action, damageDealt]), [["opening", 2]]);
    assert.equal(nextActor(fight), "attacker");
    const combat = roll("fight", [5], [6], { attacker: { opening: 2 } });
    const weak = { ...NOBODY, defender: { ...side, woundsRemaining: 2 } };
    const done = settleFight({ ...combat, attackDice: lock(combat.attackDice), defenseDice: lock(combat.defenseDice) }, weak);
    assert.ok(done);
    assert.deepEqual([done.status, done.resolvedDamage, replyDamage(done)], ["defense_ready", 2, 0]);
  });
});
