import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DiceDieResult, PowerAction, SideEffects, StagePower } from "../types/game";
import { effectUses } from "./effectUses";
import { applyChoice, legalBlocks, strikeDamage } from "./fight";
import {
  chooseCover,
  CombatStageError,
  keepDice,
  meleeFight,
  rerollDice,
  rerollEntry,
  rerollOffers,
  settleFight,
  type CombatContext,
  type SideContext,
  type StagedCombat,
} from "./combatStages";
import { readDie, retainAttack, parseWeaponRules } from "./kt24Rules";
import { powerHelps } from "./powers";

const pool = (prefix: string, values: number[], hit = 4): DiceDieResult[] =>
  values.map((value, i) => ({ id: `${prefix}-${i}`, value, ...readDie(value, hit, 6), cancelledBy: null }));

const power = (action: PowerAction, change: Partial<StagePower> = {}): StagePower => ({
  id: "poder",
  name: "Poder",
  text: "",
  cost: 0,
  tracked: false,
  action,
  ...change,
});

const side = (commandPoints = 0): SideContext => ({ commandPoints, teamAttackReroll: null, teamDefenseReroll: null, woundsRemaining: 12 });
const NOBODY: CombatContext = { attacker: side(), defender: side() };

function roll(
  mode: "shoot" | "fight",
  attack: DiceDieResult[],
  defense: DiceDieResult[],
  effects: Partial<Record<"attacker" | "defender", SideEffects>>,
  change: Partial<StagedCombat> = {},
): StagedCombat {
  const [first, ...rest] = attack;
  return {
    mode,
    seed: "semilla",
    weaponRules: [],
    hitThreshold: 4,
    critThreshold: 6,
    saveThreshold: 4,
    dmgNormal: 3,
    dmgCrit: 4,
    inCover: false,
    obscured: false,
    attackDice: [{ ...first, setup: { effects, reply: { name: "Puños", dmgNormal: 2, dmgCrit: 3, rules: [] } } }, ...rest],
    defenseDice: defense,
    hotRoll: null,
    resolvedDamage: 0,
    hasCriticalBanner: null,
    status: "rolling",
    ...change,
  };
}

const offered = (combat: StagedCombat, who: "attacker" | "defender", context = side()) =>
  rerollOffers(combat, who, context).map((offer) => offer.power?.id ?? offer.rule);

describe("poderes después de tirar", () => {
  test("ganar Incesante cobra el ardid, abre su repetición y no se usa dos veces", () => {
    const ceaseless = power({ kind: "gain", rules: ["Incesante"] }, { id: "a", cost: 1, ploy: "ardid", group: "ardid" });
    const relentless = power({ kind: "gain", rules: ["Implacable"] }, { id: "b", cost: 1, ploy: "ardid", group: "ardid" });
    const combat = roll("shoot", pool("atk", [2, 2, 1, 5]), [], { attacker: { powers: [ceaseless, relentless] } });
    assert.deepEqual(offered(combat, "attacker", side(2)), ["a", "b", "command"]);
    assert.deepEqual(offered(combat, "attacker"), []);
    const next = rerollDice(combat, "attacker", "power", [], { ...NOBODY, attacker: side(1) }, "a");
    assert.deepEqual(offered(next, "attacker"), ["ceaseless"]);
    assert.equal(next.attackDice[0].powers?.join(), "a");
    const twos = rerollDice(next, "attacker", "ceaseless", ["atk-0", "atk-1"], NOBODY);
    assert.deepEqual(twos.attackDice.slice(0, 2).map((die) => die.rerolledFrom), [2, 2]);
  });

  test("sin PM para el ardid el motor lo rechaza", () => {
    const paid = power({ kind: "gain", rules: ["Choque"] }, { cost: 1 });
    const combat = roll("fight", pool("atk", [6, 2]), pool("def", [5]), { attacker: { powers: [paid] } });
    assert.throws(() => rerollDice(combat, "attacker", "power", [], NOBODY, "poder"), CombatStageError);
  });

  test("si el rival le impide repetir no queda ninguna repetición, tampoco la de mando", () => {
    const powers = [power({ kind: "reroll", limit: 1 }, { id: "repite" }), power({ kind: "fix" }, { id: "arregla" })];
    const combat = roll("shoot", pool("atk", [2, 2, 5]), [], { attacker: { powers, noRerolls: true } }, { weaponRules: ["Equilibrado"] });
    assert.deepEqual(offered(combat, "attacker", side(3)), ["arregla"]);
  });

  test("ignorar quita un dado normal del total y no toca los críticos", () => {
    const shield = power({ kind: "ignore" });
    const combat = roll("shoot", pool("atk", [6, 5, 5]).map((die) => ({ ...die, locked: true })), pool("def", [1, 2, 3]), { defender: { powers: [shield] } });
    const done = keepDice(rerollDice(combat, "defender", "power", [], { ...NOBODY, defender: side(1) }, "poder"), "defender", NOBODY);
    assert.equal(done.resolvedDamage, 4 + 3);
    const crits = roll("shoot", pool("atk", [6, 6]).map((die) => ({ ...die, locked: true })), pool("def", [1, 2, 3]), { defender: { powers: [shield] } });
    assert.deepEqual(offered(crits, "defender"), []);
  });

  test("una salvación mejorada a crítica para un crítico", () => {
    const tough = power({ kind: "raise", from: "normal", limit: 1 });
    const combat = roll("shoot", pool("atk", [6]).map((die) => ({ ...die, locked: true })), pool("def", [4, 1, 1]), { defender: { powers: [tough] } });
    const done = rerollDice(combat, "defender", "power", ["def-0"], NOBODY, "poder");
    assert.deepEqual([done.status, done.resolvedDamage], ["defense_ready", 0]);
    assert.throws(() => rerollDice(combat, "defender", "power", ["def-1"], NOBODY, "poder"), CombatStageError);
  });

  test("oscurecido no deja convertir un éxito en crítico, pero sí un fallo en éxito", () => {
    const either = power({ kind: "raise", from: "either", limit: 1 });
    const combat = roll("shoot", pool("atk", [5, 2]), [], { attacker: { powers: [either] } }, { obscured: true });
    const [offer] = rerollOffers(combat, "attacker", side());
    assert.deepEqual(combat.attackDice.filter(offer.fits).map((die) => die.value), [2]);
  });

  test("el fallo descartado al cambiar otro no vuelve con Castigador ni se repite", () => {
    const seals = power({ kind: "fix" });
    const combat = roll("shoot", pool("atk", [6, 1, 1]), [], { attacker: { powers: [seals] } });
    const next = rerollDice(combat, "attacker", "power", [], { ...NOBODY, attacker: side(1) }, "poder");
    const kept = retainAttack(next.attackDice, parseWeaponRules(["Castigador"]), false);
    assert.deepEqual(kept.map((die) => die.isSuccess), [true, true, false]);
    assert.equal(powerHelps(combat, "attacker", seals), true);
    assert.equal(powerHelps(roll("shoot", pool("atk", [6, 5, 1]), [], {}), "attacker", seals), false);
  });

  test("Malicia ardiente solo antes de repetir y con menos éxitos que Pyromortis", () => {
    const malice = power({ kind: "reroll", limit: 1, below: 2 });
    const few = roll("shoot", pool("atk", [5, 1, 1]), [], {});
    assert.equal(powerHelps(few, "attacker", malice), true);
    assert.equal(powerHelps(roll("shoot", pool("atk", [5, 5, 1]), [], {}), "attacker", malice), false);
    const again = { ...few, attackDice: few.attackDice.map((die, i) => (i === 1 ? { ...die, rerolledFrom: 2 } : die)) };
    assert.equal(powerHelps(again, "attacker", malice), false);
  });
});

describe("cobertura mejorada de Vantage", () => {
  const defended = (attack: number[], powers: StagePower[], cover: "crit" | "extra"): StagedCombat => {
    const combat = roll("shoot", pool("atk", attack), [], { defender: { powers } });
    const [first, ...rest] = combat.attackDice;
    const attackDice = [{ ...first, setup: { ...first.setup, vantageCover: true } }, ...rest];
    const context = { ...NOBODY, defender: side(1) };
    const asked = keepDice({ ...combat, attackDice, inCover: true }, "attacker", context);
    const next = chooseCover(asked, cover, context);
    assert.equal(next.status, "rolling");
    return next;
  };
  const kept = ({ defenseDice }: StagedCombat) => defenseDice.filter((die) => die.autoRetained).map((die) => [die.id, die.isCrit]);

  test("el crítico que guarda no se repite y sigue ahí al repetir otro dado", () => {
    const combat = defended([6], [], "crit");
    assert.deepEqual(kept(combat), [["def-0", true]]);
    assert.throws(() => rerollDice(combat, "defender", "command", ["def-0"], { ...NOBODY, defender: side(1) }), CombatStageError);
    const again = rerollDice(combat, "defender", "command", ["def-1"], { ...NOBODY, defender: side(1) });
    assert.deepEqual(kept(again), [["def-0", true]]);
    assert.equal(again.defenseDice.length, 3);
  });

  test("con dos éxitos guardados, mejorar uno a crítico conserva el otro", () => {
    const combat = defended([5, 5, 5, 6], [power({ kind: "raise", from: "normal", limit: 1 })], "extra");
    assert.deepEqual(kept(combat), [["def-0", false], ["def-1", false]]);
    assert.throws(() => rerollDice(combat, "defender", "command", ["def-0"], { ...NOBODY, defender: side(1) }), CombatStageError);
    const raised = rerollDice(combat, "defender", "power", ["def-0"], NOBODY, "poder");
    assert.deepEqual(kept(raised), [["def-0", true], ["def-1", false]]);
    assert.equal(raised.defenseDice.length, 3);
  });
});

describe("poderes en cuerpo a cuerpo", () => {
  const open = (combat: StagedCombat) => settleFight(keepDice(keepDice(combat, "attacker", NOBODY), "defender", NOBODY), NOBODY);
  const used = (dice: DiceDieResult[]): DiceDieResult[] => dice.map((die, i) => (i === 0 ? { ...die, powers: ["poder"] } : die));

  test("Asalto de choque suma 1 solo al primer golpe, sin pasar de 7, y da Choque", () => {
    const shock = power({ kind: "gain", rules: ["Choque"], firstStrike: 1 });
    for (const [dmgNormal, dmgCrit, crit] of [[3, 5, 6], [4, 7, 7]] as const) {
      const combat = open(roll("fight", used(pool("atk", [6, 5])), pool("def", [5, 4]), { attacker: { powers: [shock] } }, { dmgNormal, dmgCrit }));
      assert.ok(combat);
      const fight = meleeFight(combat, NOBODY);
      const [first, second] = fight.attacker.dice;
      assert.equal(strikeDamage(fight, "attacker", first), crit);
      const after = applyChoice(fight, { action: "strike", dieId: first.id });
      assert.ok(after);
      assert.equal(after.defender.dice.filter((die) => die.cancelledBy === first.id).length, 1);
      assert.equal(strikeDamage(after, "attacker", second), dmgNormal);
    }
  });

  test("con Zurra nadie bloquea, la use quien la use", () => {
    const brawl = power({ kind: "noBlocks" });
    const combat = open(roll("fight", pool("atk", [6, 5]), used(pool("def", [6, 4])), { defender: { powers: [brawl] } }));
    assert.ok(combat);
    const fight = meleeFight(combat, NOBODY);
    assert.deepEqual(legalBlocks(fight, "attacker", fight.attacker.dice[0]), []);
    assert.equal(applyChoice(fight, { action: "block", dieId: "atk-0", targetDieIds: ["def-0"] }), null);
  });
});

describe("cómo queda en el registro", () => {
  const player = { displayName: "Ana", commandPoints: 2 };
  const log = (used: StagePower, dieIds: string[] = []) => {
    const combat = roll("shoot", pool("atk", [2, 2]), [], { attacker: { powers: [used] } });
    const seats = { id: "tirada", attackerOperativeId: "op", defenderOperativeId: "otro" };
    return rerollEntry({ ...combat, ...seats }, "attacker", { rule: "power", dieIds, power: used.id }, player, 3);
  };
  const usesOf = (entry: ReturnType<typeof log>) =>
    effectUses([{ playerId: "ana", operativeId: entry.operativeId, round: 3, payload: entry.payload, createdAt: "2" }]).map(({ id }) => id);

  test("un ardid apunta sus PM y cuenta como usado aunque se descarte la tirada", () => {
    const entry = log(power({ kind: "gain", rules: ["Incesante"] }, { cost: 1, ploy: "ardid", tracked: true }));
    assert.equal(entry.summary, "Ana usó Poder (1 PM).");
    assert.deepEqual(entry.payload, { ploy: "ardid", ployRound: 3, ployKind: "firefight", rule: "power", delta: -1, total: 1 });
    assert.deepEqual(usesOf(entry), ["ardid"]);
  });

  test("un ardid gratis no cobra y gasta también la regla que lo regala", () => {
    const entry = log(power({ kind: "gain", rules: ["Incesante"] }, { ploy: "ardid", free: "sargento", tracked: true }));
    assert.equal(entry.summary, "Ana usó Poder.");
    assert.deepEqual(usesOf(entry), ["ardid", "sargento"]);
  });

  test("un equipo con límite se apunta y lo que no tiene límite no", () => {
    const limited = log(power({ kind: "reroll", limit: 1 }, { tracked: true }), ["atk-0"]);
    assert.equal(limited.summary, "Ana repitió 1 dado con Poder.");
    assert.deepEqual([limited.kind, usesOf(limited)], ["combat", ["poder"]]);
    assert.deepEqual(usesOf(log(power({ kind: "reroll", limit: 1 }), ["atk-0"])), []);
  });
});
