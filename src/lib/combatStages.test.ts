import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DiceDieResult } from "../types/game";
import {
  chooseMelee,
  combatPhase,
  combatRev,
  decidingSides,
  keepDice,
  replyDamage,
  rerollDice,
  rerollOffers,
  rollInApp,
  settleFight,
  settlePhysical,
  sideOf,
  startCombat,
  type CombatContext,
  type CombatStart,
  type SideContext,
  type StagedCombat,
} from "./combatStages";
import { resolveFight } from "./fight";
import {
  createSeed,
  parseWeaponRules,
  readDie,
  resolveShot,
  retainAttack,
  rollDefensePool,
  rollHot,
  seededRollD6,
} from "./kt24Rules";

/** Compara solo los campos que se piden. */
function partial<T extends object>(actual: T, expected: Partial<T>): void {
  assert.deepEqual(Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key as keyof T]])), expected);
}

const side = (change: Partial<SideContext> = {}): SideContext => ({
  commandPoints: 0,
  teamAttackReroll: null,
  teamDefenseReroll: null,
  woundsRemaining: 12,
  ...change,
});
const NOBODY: CombatContext = { attacker: side(), defender: side() };
const PM: CombatContext = { attacker: side({ commandPoints: 2 }), defender: side({ commandPoints: 2 }) };

const SHOT: CombatStart = {
  mode: "shoot",
  weaponRules: [],
  attacks: 4,
  hitThreshold: 4,
  saveThreshold: 4,
  dmgNormal: 3,
  dmgCrit: 4,
};
const FIGHT: CombatStart = {
  ...SHOT,
  mode: "fight",
  reply: { name: "Puños", attacks: 3, dmgNormal: 2, dmgCrit: 3, rules: [] },
};

const dice = (values: number[], hit = 4, crit = 6, prefix = "atk"): DiceDieResult[] =>
  values.map((value, i) => ({ id: `${prefix}-${i}`, value, ...readDie(value, hit, crit), cancelledBy: null }));

const shot = (rules: string[], attack: DiceDieResult[], defense: DiceDieResult[]) =>
  resolveShot({ attackDice: attack, defenseDice: defense, parsed: parseWeaponRules(rules), dmgNormal: 3, dmgCrit: 4 });

const defenseCount = (rules: string[], attack: number[], stormShield = false) =>
  rollDefensePool({ seed: "s", attackDice: dice(attack), parsed: parseWeaponRules(rules), save: 4, inCover: false, stormShield }).length;

const autoMelee = (combat: StagedCombat | null, context: CombatContext): StagedCombat => {
  assert.ok(combat);
  let next = combat;
  while (next.status === "rolling") next = chooseMelee(next, decidingSides(next)[0], { action: "auto" }, context);
  return next;
};

/** Busca una semilla cuya tirada cumpla la condición. */
function find(input: CombatStart, context: CombatContext, ok: (combat: StagedCombat) => boolean): StagedCombat {
  for (let i = 0; i < 5000; i += 1) {
    const combat = startCombat(input, `t${i}`, context);
    if (ok(combat)) return combat;
  }
  throw new Error("sin semilla");
}

describe("reglas de arma", () => {
  test("reconoce los nombres del catálogo", () => {
    const parsed = parseWeaponRules([
      "Preciso 1", "Castigador", "Críticos de penetración 1", '1" Devastadora 3', 'Ráfaga 2"', "Buscar ligera", "Limitada 1", "Psíquica", "Pesada (solo Carrera)",
    ]);
    partial(parsed, {
      accurate: 1, punishing: true, piercing: 0, piercingCrits: 1, devastating: 3, devastatingRange: 1, torrent: 2, seek: "light", limited: 1, psychic: true, heavy: true,
    });
    partial(parseWeaponRules(["Devastadora 2"]), { devastating: 2, devastatingRange: 0 });
    partial(parseWeaponRules(["Penetración Crítica 1", "Buscar"]), { piercing: 0, piercingCrits: 1, seek: "full" });
    assert.equal(parseWeaponRules(["Pesada (solo Reposición)"]).heavy, true);
    partial(parseWeaponRules(["Penetración 2"]), { piercing: 2, piercingCrits: 0 });
  });

  test("Devastadora hiere por cada crítico retenido aunque se bloquee", () => {
    const result = shot(["Devastadora 3"], dice([6, 6, 4, 1]), dice([6, 1, 1], 4, 6, "def"));
    assert.equal(result.devastatingDamage, 6);
    assert.equal(result.resolvedDamage, 6 + 4 + 3);
  });

  test("Penetración crítica solo cuenta con un crítico retenido, y una sola vez", () => {
    assert.equal(defenseCount(["Penetración Crítica 1"], [5, 5, 1]), 3);
    assert.equal(defenseCount(["Penetración Crítica 1"], [6, 6, 1]), 2);
    assert.equal(defenseCount(["Críticos de penetración 1"], [6, 5, 1]), 2);
    assert.equal(defenseCount(["Penetración 1", "Penetración Crítica 2"], [6, 5, 1]), 1);
  });

  test("el escudo de tormenta empeora Penetración en 1", () => {
    assert.equal(defenseCount(["Penetración 1"], [5], true), 3);
    assert.equal(defenseCount(["Penetración 2"], [5], true), 2);
    assert.equal(defenseCount([], [5], true), 3);
  });

  test("Sobrecalentamiento: el doble del dado si sale menos que el Impacto", () => {
    for (let i = 0; i < 200; i += 1) {
      const hot = rollHot(`h${i}`, 4);
      assert.equal(hot.selfDamage, hot.dieValue < 4 ? hot.dieValue * 2 : 0);
    }
  });

  test("Oscurecido baja los críticos, descarta un éxito y manda sobre las demás reglas", () => {
    const raw = [6, 6, 5, 1].map((value, i) => ({ id: `atk-${i}`, value, ...readDie(value, 4, 5, true), cancelledBy: null }));
    const kept = retainAttack(raw, parseWeaponRules(["Severo", "Desgarradora", "Castigador"]), true);
    assert.equal(kept.some((die) => die.isCrit), false);
    assert.equal(kept.filter((die) => die.cancelledBy === "obscured").length, 1);
    assert.equal(kept.filter((die) => die.isSuccess && !die.cancelledBy).length, 2);
  });

  test("Severo da un crítico que activa Devastadora y Penetración crítica, pero no Desgarradora ni Castigadora", () => {
    const rules = parseWeaponRules(["Severo", "Desgarradora", "Castigadora", "Devastadora 2", "Penetración Crítica 1"]);
    const kept = retainAttack(dice([5, 5, 1, 1]), rules, false);
    assert.deepEqual(kept.map((die) => die.isCrit), [true, false, false, false]);
    assert.equal(kept.filter((die) => die.isSuccess).length, 2);
    assert.equal(shot(["Devastadora 2"], kept, []).devastatingDamage, 2);
    assert.equal(rollDefensePool({ seed: "s", attackDice: kept, parsed: rules, save: 4, inCover: false, stormShield: false }).length, 2);
  });

  test("Desgarradora y Castigadora necesitan un crítico", () => {
    assert.equal(retainAttack(dice([6, 5, 1]), parseWeaponRules(["Desgarradora"]), false).filter((d) => d.isCrit).length, 2);
    assert.equal(retainAttack(dice([5, 5, 1]), parseWeaponRules(["Desgarradora"]), false).some((d) => d.isCrit), false);
    assert.equal(retainAttack(dice([6, 1, 1]), parseWeaponRules(["Castigador"]), false).filter((d) => d.isSuccess).length, 2);
    assert.equal(retainAttack(dice([5, 1, 1]), parseWeaponRules(["Castigador"]), false).filter((d) => d.isSuccess).length, 1);
  });

  test("la cobertura guarda un éxito y Saturación la anula", () => {
    const pool = (rules: string[]) =>
      rollDefensePool({ seed: "s", attackDice: dice([5]), parsed: parseWeaponRules(rules), save: 4, inCover: true, stormShield: false });
    assert.equal(pool([]).filter((die) => die.autoRetained).length, 1);
    assert.equal(pool(["Saturación"]).filter((die) => die.autoRetained).length, 0);
  });

  test("Devastadora también hiere en cuerpo a cuerpo, y puede acabar el combate antes del primer golpe", () => {
    const fight = (woundsRemaining: number) =>
      resolveFight(
        { dice: dice([6, 1]), rules: ["Devastadora 2"], dmgNormal: 3, dmgCrit: 4, woundsRemaining: 10 },
        { dice: dice([5], 4, 6, "def"), rules: [], dmgNormal: 2, dmgCrit: 3, woundsRemaining },
      );
    assert.equal(fight(10).resolvedDamage, 6);
    partial(fight(2), { resolvedDamage: 2, attackerDamageTaken: 0 });
  });

  test("no gasta un crítico en bloquear un éxito normal si puede hacerlo con otro normal", () => {
    const result = resolveFight(
      { dice: dice([4, 3, 4, 6], 3), rules: [], dmgNormal: 4, dmgCrit: 5, woundsRemaining: 9 },
      { dice: dice([5, 5, 6, 5], 3, 6, "def"), rules: [], dmgNormal: 3, dmgCrit: 4, woundsRemaining: 14 },
    );
    partial(result, { resolvedDamage: 9, attackerDamageTaken: 7 });
  });

  test("Brutal impide bloquear con éxitos normales", () => {
    const result = resolveFight(
      { dice: dice([5, 5]), rules: ["Brutal"], dmgNormal: 3, dmgCrit: 4, woundsRemaining: 10 },
      { dice: dice([5, 5], 4, 6, "def"), rules: [], dmgNormal: 2, dmgCrit: 3, woundsRemaining: 10 },
    );
    assert.equal(result.meleePairs.some((step) => step.action === "block"), false);
  });

  test("un arma con daño 0/0 termina sin daño", () => {
    const combat = startCombat({ ...SHOT, dmgNormal: 0, dmgCrit: 0 }, "cero", NOBODY);
    partial(combat, { status: "defense_ready", resolvedDamage: 0 });
  });
});

describe("repetir dados", () => {
  test("sin nada que ofrecer la tirada llega sola al daño", () => {
    const combat = startCombat(SHOT, "a1", NOBODY);
    assert.equal(combat.status, "defense_ready");
    assert.equal(combat.defenseDice.length, 3);
  });

  test("con PM decide primero quien ataca y luego quien defiende", () => {
    const combat = find(SHOT, PM, (c) => c.status === "rolling" && c.attackDice.some((d) => d.isSuccess));
    assert.deepEqual(decidingSides(combat), ["attacker"]);
    assert.equal(combat.defenseDice.length, 0);
    const defending = keepDice(combat, "attacker", PM);
    assert.deepEqual(decidingSides(defending), ["defender"]);
    assert.throws(() => keepDice(defending, "attacker", PM));
    assert.equal(keepDice(defending, "defender", PM).status, "defense_ready");
  });

  test("la defensa no decide si no hay éxitos que parar", () => {
    const combat = find(SHOT, PM, (c) => c.attackDice.every((d) => !d.isSuccess));
    partial(keepDice(combat, "attacker", PM), { status: "defense_ready", resolvedDamage: 0 });
  });

  test("un dado se repite una vez, guarda lo que salió y nadie más cambia", () => {
    const combat = find(SHOT, PM, (c) => c.attackDice[0].value === 1);
    const next = rerollDice(combat, "attacker", "command", ["atk-0"], PM);
    partial(next.attackDice[0], { rerolledFrom: 1, rerollRule: "command" });
    assert.deepEqual(next.attackDice.slice(1).map((d) => d.value), combat.attackDice.slice(1).map((d) => d.value));
    assert.equal(next.attackDice[0].rev, (combat.attackDice[0].rev ?? 0) + 1);
    assert.throws(() => rerollDice(next, "attacker", "command", ["atk-0"], PM));
    assert.deepEqual(rerollDice(combat, "attacker", "command", ["atk-0"], PM), next);
  });

  test("Equilibrado repite uno; Incesante, los de un mismo resultado; Implacable, cualquiera", () => {
    const one = find({ ...SHOT, weaponRules: ["Equilibrado"] }, NOBODY, (c) => c.status === "rolling");
    assert.deepEqual(rerollOffers(one, "attacker", NOBODY.attacker).map((o) => o.rule), ["balanced"]);
    assert.throws(() => rerollDice(one, "attacker", "balanced", ["atk-0", "atk-1"], NOBODY));
    assert.equal(rerollDice(one, "attacker", "balanced", ["atk-0"], NOBODY).status, "defense_ready");

    const same = find({ ...SHOT, weaponRules: ["Incesante"] }, NOBODY, (c) => {
      const [a, b, other] = c.attackDice.map((d) => d.value);
      return c.status === "rolling" && a === b && a !== other;
    });
    assert.throws(() => rerollDice(same, "attacker", "ceaseless", ["atk-0", "atk-2"], NOBODY));
    assert.equal(rerollDice(same, "attacker", "ceaseless", ["atk-0", "atk-1"], NOBODY).attackDice[1].rerolledFrom, same.attackDice[1].value);

    const any = find({ ...SHOT, weaponRules: ["Implacable"] }, NOBODY, (c) => c.status === "rolling");
    const all = rerollDice(any, "attacker", "relentless", ["atk-0", "atk-1", "atk-2", "atk-3"], NOBODY);
    assert.equal(all.attackDice.every((d) => d.rerollRule === "relentless"), true);
  });

  test("los dados guardados sin tirar no se repiten", () => {
    const accurate = find({ ...SHOT, weaponRules: ["Preciso 1"] }, PM, (c) => c.status === "rolling");
    assert.equal(accurate.attackDice[0].autoRetained, true);
    assert.throws(() => rerollDice(accurate, "attacker", "command", ["atk-0"], PM));
  });

  test("las reglas del arma no sirven para defender un disparo", () => {
    const context = { attacker: side(), defender: side({ commandPoints: 1 }) };
    const combat = find({ ...SHOT, weaponRules: ["Implacable"] }, context, (c) => c.attackDice.some((d) => d.isSuccess) && c.status === "rolling");
    const defending = keepDice(combat, "attacker", context);
    if (defending.status !== "rolling") return;
    assert.deepEqual(rerollOffers(defending, "defender", context.defender).map((o) => o.rule), ["command"]);
  });

  test("Repetición de mando se puede usar otra vez en la misma tirada, con otro dado", () => {
    const combat = find(SHOT, PM, (c) => c.attackDice.every((d) => d.value < 6));
    const once = rerollDice(combat, "attacker", "command", ["atk-0"], PM);
    const onePm: CombatContext = { ...PM, attacker: side({ commandPoints: 1 }) };
    assert.equal(rerollDice(once, "attacker", "command", ["atk-1"], onePm).attackDice[1].rerollRule, "command");
  });

  test("sin PM no hay repetición de mando; con la regla del equipo, sí", () => {
    const context = { attacker: side({ teamAttackReroll: "any" }), defender: side() };
    const combat = find(SHOT, context, (c) => c.status === "rolling");
    assert.throws(() => rerollDice(combat, "attacker", "command", ["atk-0"], context), /PM/);
    assert.equal(rerollDice(combat, "attacker", "team", ["atk-0", "atk-1"], context).attackDice[1].rerollRule, "team");
  });

  test("la regla del equipo respeta su tope aunque se use en varias veces", () => {
    const single = { attacker: side({ teamAttackReroll: { single: 1, sameResult: 0 } }), defender: side() };
    const one = find(SHOT, single, (c) => c.attackDice.every((d) => d.value < 6));
    assert.throws(() => rerollDice(one, "attacker", "team", ["atk-0", "atk-1"], single), /como mucho 1 dado/);
    assert.equal(rerollDice(one, "attacker", "team", ["atk-0"], single).status, "defense_ready");

    const same = { attacker: side({ teamAttackReroll: { single: 0, sameResult: 1 } }), defender: side() };
    const pairs = find(SHOT, same, (c) => c.attackDice.map((d) => d.value).join() === "2,2,3,3");
    assert.throws(() => rerollDice(pairs, "attacker", "team", ["atk-0", "atk-2"], same));
    const first = rerollDice(pairs, "attacker", "team", ["atk-0"], same);
    assert.throws(() => rerollDice(first, "attacker", "team", ["atk-2"], same));
    assert.equal(rerollDice(first, "attacker", "team", ["atk-1"], same).attackDice[1].rerolledFrom, 2);

    const both = { attacker: side({ teamAttackReroll: { single: 1, sameResult: 1 } }), defender: side() };
    const more = rerollDice(rerollDice(pairs, "attacker", "team", ["atk-2"], both), "attacker", "team", ["atk-0", "atk-1"], both);
    assert.equal(more.attackDice[3].rerolledFrom, undefined);
    assert.throws(() => rerollDice(more, "attacker", "team", ["atk-3"], { ...both, attacker: side({ teamAttackReroll: { single: 0, sameResult: 1 } }) }));
  });

  test("en cuerpo a cuerpo cada lado decide lo suyo y el daño sale igual en cualquier orden", () => {
    const combat = find(FIGHT, PM, (c) => decidingSides(c).length === 2);
    const attackerFirst = keepDice(combat, "attacker", PM);
    assert.equal(attackerFirst.status, "rolling");
    assert.deepEqual(attackerFirst.defenseDice, combat.defenseDice);
    assert.equal(settleFight(attackerFirst, PM), null);
    const a = settleFight(keepDice(attackerFirst, "defender", PM), PM);
    const b = settleFight(keepDice(keepDice(combat, "defender", PM), "attacker", PM), PM);
    assert.deepEqual(a, b);
    assert.equal(autoMelee(a, PM).status, "defense_ready");
  });

  test("la réplica usa las reglas del arma con que se responde", () => {
    const reply = { name: "Garra", attacks: 4, dmgNormal: 2, dmgCrit: 3, rules: ["Letal 5+", "Devastadora 2", "Equilibrado"] };
    const combat = find({ ...FIGHT, reply }, NOBODY, (c) => decidingSides(c).includes("defender") && c.defenseDice.some((d) => d.value === 5));
    assert.equal(combat.defenseDice.find((d) => d.value === 5)?.isCrit, true);
    const done = autoMelee(settleFight(keepDice(combat, "defender", NOBODY), NOBODY), NOBODY);
    assert.ok(replyDamage(done) >= 2);
  });
});

describe("golpear o bloquear dado por dado", () => {
  const successes = (list: DiceDieResult[]) => list.filter((die) => die.isSuccess).length;
  const melee = (change: Partial<CombatStart> = {}, context = NOBODY) =>
    find({ ...FIGHT, ...change }, context, (c) => c.status === "rolling" && successes(c.attackDice) >= 2 && successes(c.defenseDice) >= 2);
  const firstOf = (list: DiceDieResult[]) => list.find((die) => die.isSuccess)?.id ?? "";

  test("sin repeticiones que decidir, empieza eligiendo quien ataca", () => {
    const combat = melee();
    assert.equal(combatPhase(combat), "melee");
    assert.deepEqual(combat.meleePairs, []);
    assert.deepEqual(decidingSides(combat), ["attacker"]);
  });

  test("mientras se eligen golpes no se repiten ni se cierran dados", () => {
    const combat = melee();
    assert.throws(() => keepDice(combat, "attacker", PM), /ya se cerró/);
    assert.throws(() => rerollDice(combat, "attacker", "command", ["atk-0"], PM), /ya se cerró/);
    const rerolling = find(FIGHT, PM, (c) => decidingSides(c).length === 2);
    assert.throws(() => chooseMelee(rerolling, "attacker", { action: "auto" }, PM), /no se eligen golpes/);
  });

  test("cada elección pasa el turno y sube rev", () => {
    const combat = melee();
    const next = chooseMelee(combat, "attacker", { action: "strike", dieId: firstOf(combat.attackDice) }, NOBODY);
    assert.deepEqual(decidingSides(next), ["defender"]);
    assert.equal(combatRev(next), combatRev(combat) + 1);
    partial(next, { status: "rolling", resolvedDamage: 0 });
    assert.equal(next.attackDice[0].setup?.reply?.name, "Puños");
  });

  test("nadie juega los dados del otro; solo puede pedir que la app decida uno", () => {
    const combat = melee();
    const dieId = firstOf(combat.attackDice);
    assert.throws(() => chooseMelee(combat, "defender", { action: "strike", dieId }, NOBODY), /otro combatiente/);
    assert.throws(() => chooseMelee(combat, "defender", { action: "autoRest" }, NOBODY), /otro combatiente/);
    const skipped = chooseMelee(combat, "defender", { action: "auto" }, NOBODY);
    assert.equal(new Set(skipped.meleePairs?.map((step) => step.dieId)).size, 1);
    assert.equal(skipped.attackDice[0].setup?.autoMelee, undefined);
  });

  test("una elección ilegal se rechaza", () => {
    const combat = melee();
    assert.throws(() => chooseMelee(combat, "attacker", { action: "block", dieId: firstOf(combat.attackDice), targetDieIds: [] }, NOBODY), /no se puede usar/);
  });

  test("con el resto en manos de la app, solo decide el otro lado", () => {
    let combat = chooseMelee(melee(), "attacker", { action: "autoRest" }, NOBODY);
    while (combat.status === "rolling") {
      assert.deepEqual(decidingSides(combat), ["defender"]);
      const [own] = combat.defenseDice.filter(
        (die) => die.isSuccess && !die.cancelledBy && !combat.meleePairs?.some((step) => step.dieId === die.id),
      );
      combat = chooseMelee(combat, "defender", { action: "strike", dieId: own.id }, NOBODY);
    }
    assert.equal(combat.status, "defense_ready");
  });

  test("si los dos dejan el resto a la app, sale lo mismo que el combate entero", () => {
    const start = melee({ weaponRules: ["Desgarradora", "Devastadora 1"] });
    const byDie = autoMelee(start, NOBODY);
    const both = chooseMelee(start, "attacker", { action: "autoRest" }, NOBODY);
    const rest = both.status === "rolling" ? chooseMelee(both, "defender", { action: "autoRest" }, NOBODY) : both;
    partial(rest, { status: "defense_ready", resolvedDamage: byDie.resolvedDamage, meleePairs: byDie.meleePairs });
  });

  test("elegir antes de que se guarde la apertura da lo mismo que después", () => {
    const opened = melee({ weaponRules: ["Desgarradora"] });
    const unopened = find({ ...FIGHT, weaponRules: ["Desgarradora"] }, PM, (c) => decidingSides(c).length === 2 && successes(c.attackDice) > 1 && successes(c.defenseDice) > 1);
    const closed = keepDice(keepDice(unopened, "attacker", PM), "defender", PM);
    assert.equal(closed.meleePairs, undefined);
    assert.deepEqual(decidingSides(closed), ["attacker"]);
    const settled = settleFight(closed, PM);
    assert.ok(settled);
    assert.deepEqual(chooseMelee(closed, "attacker", { action: "auto" }, PM), chooseMelee(settled, "attacker", { action: "auto" }, PM));
    assert.equal(settleFight(settled, PM), null);
    assert.equal(settleFight(opened, NOBODY), null);
  });

  test("sin éxitos en ningún lado no hay nada que elegir", () => {
    const combat = find(FIGHT, NOBODY, (c) => successes(c.attackDice) + successes(c.defenseDice) === 0);
    partial(combat, { status: "defense_ready", resolvedDamage: 0, meleePairs: [] });
  });

  test("Sobrecalentamiento se tira al terminar los golpes, no antes", () => {
    const combat = melee({ weaponRules: ["Sobrecalentamiento"] });
    assert.equal(combat.hotRoll, null);
    assert.ok(autoMelee(combat, NOBODY).hotRoll);
  });
});

describe("Ráfaga y Área", () => {
  const spread = (doneIds: string[]) => ({ primaryId: "a", doneIds });

  test("Sobrecalentamiento se tira solo con el primer blanco", () => {
    const hot: CombatStart = { ...SHOT, weaponRules: ["Área 2", "Sobrecalentamiento"] };
    assert.ok(startCombat({ ...hot, spread: spread(["a"]) }, "x", NOBODY).hotRoll);
    assert.equal(startCombat({ ...hot, spread: spread(["a", "b"]) }, "x", NOBODY).hotRoll, null);
  });

  test("Ráfaga gemela admite dos blancos y la normal no tiene tope", () => {
    partial(parseWeaponRules(["Ráfaga gemela* 2\""]), { torrent: 2, torrentTargets: 2 });
    partial(parseWeaponRules(["Ráfaga 2\""]), { torrent: 2, torrentTargets: null });
  });

  test("si el blanco es del mismo jugador, decide primero el ataque y luego la defensa", () => {
    const combat = { ...startCombat(SHOT, "x", PM), attackerPlayerId: "yo", defenderPlayerId: "yo" };
    assert.equal(sideOf({ ...combat, status: "rolling", defenseDice: [] }, "yo"), "attacker");
    assert.equal(sideOf({ ...combat, status: "rolling", defenseDice: dice([3]) }, "yo"), "defender");
    assert.equal(sideOf(combat, "otro"), null);
  });
});

describe("dados físicos", () => {
  test("no tira nada y guarda qué hay que tirar", () => {
    const combat = startCombat({ ...FIGHT, physical: true }, "x", PM);
    partial(combat, { status: "defense_ready", resolvedDamage: 0, defenseDice: [], hotRoll: null });
    assert.equal(combat.attackDice.length, 1);
    assert.deepEqual(combat.attackDice[0].setup?.physical, { attacks: 4, replyAttacks: 3 });
    assert.equal(combat.attackDice[0].setup?.reply?.name, "Puños");
  });

  test("una tirada física pendiente se puede tirar en la app y da lo mismo que si se hubiera tirado ahí", () => {
    const spread = { primaryId: "a", doneIds: ["a"] };
    const starts: CombatStart[] = [
      FIGHT,
      { ...SHOT, weaponRules: ["Ráfaga 2\"", "Letal 5+"], inCover: true, obscured: true, stormShield: true, spread },
    ];
    for (const start of starts) {
      const physical = startCombat({ ...start, physical: true }, "x", PM);
      const rolled = rollInApp(physical, PM);
      assert.deepEqual(rolled, startCombat(start, "x", PM));
      assert.deepEqual(rollInApp(physical, PM), rolled);
      assert.throws(() => rollInApp(rolled, PM));
      assert.throws(() => rollInApp({ ...physical, status: "resolved" }, PM));
    }
  });

  test("el daño escrito no pasa de las heridas de cada uno", () => {
    const wounds: CombatContext = { attacker: side({ woundsRemaining: 2 }), defender: side({ woundsRemaining: 5 }) };
    const fight = settlePhysical(startCombat({ ...FIGHT, physical: true }, "x", wounds), { dealt: 9, taken: 9 }, wounds);
    assert.equal(fight.resolvedDamage, 5);
    assert.equal(replyDamage({ mode: "fight", meleePairs: fight.meleePairs }), 2);
  });

  test("el Sobrecalentamiento escrito daña a quien dispara, pero no con el segundo blanco", () => {
    const hot: CombatStart = { ...SHOT, physical: true, weaponRules: ["Sobrecalentamiento", "Área 2"] };
    const first = startCombat({ ...hot, spread: { primaryId: "a", doneIds: ["a"] } }, "x", NOBODY);
    const second = startCombat({ ...hot, spread: { primaryId: "a", doneIds: ["a", "b"] } }, "x", NOBODY);
    assert.equal(settlePhysical(first, { dealt: 0, taken: 4 }, NOBODY).hotRoll?.selfDamage, 4);
    assert.equal(settlePhysical(second, { dealt: 0, taken: 4 }, NOBODY).hotRoll, null);
  });
});

test("los dados salen repartidos por igual, también los repetidos", () => {
  const counts = { first: Array<number>(6).fill(0), again: Array<number>(6).fill(0) };
  const rounds = 20000;
  for (let i = 0; i < rounds; i += 1) {
    const seed = createSeed();
    for (const value of seededRollD6(`${seed}:atk`, 3)) counts.first[value - 1] += 1;
    counts.again[seededRollD6(`${seed}:reroll:atk-1`, 1)[0] - 1] += 1;
  }
  const chi = (list: number[], total: number) => list.reduce((sum, n) => sum + (n - total / 6) ** 2 / (total / 6), 0);
  // 5 grados de libertad: por encima de 30 la probabilidad es de 1 entre 60 000.
  assert.ok(chi(counts.first, rounds * 3) < 30);
  assert.ok(chi(counts.again, rounds) < 30);
});
