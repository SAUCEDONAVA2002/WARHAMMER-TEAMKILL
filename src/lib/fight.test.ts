import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DiceDieResult } from "../types/game";
import {
  applyChoice,
  damageBy,
  fightResolution,
  legalBlocks,
  nextActor,
  openFight,
  resolveFight,
  suggestChoice,
  unresolved,
  type CombatSide,
  type Fight,
  type FightSide,
  type MeleeChoice,
} from "./fight";
import { readDie } from "./kt24Rules";

const pool = (prefix: "a" | "d", values: number[], change: Partial<FightSide> = {}): FightSide => ({
  dice: values.map((value, i) => ({ id: `${prefix}${i}`, value, ...readDie(value, 4, 6), cancelledBy: null })),
  rules: [],
  dmgNormal: 3,
  dmgCrit: 5,
  woundsRemaining: 20,
  ...change,
});

const strike = (dieId: string): MeleeChoice => ({ action: "strike", dieId });
const block = (dieId: string, ...targetDieIds: string[]): MeleeChoice => ({ action: "block", dieId, targetDieIds });

function play(fight: Fight, ...choices: MeleeChoice[]): Fight {
  return choices.reduce((current, choice) => {
    const next = applyChoice(current, choice);
    assert.ok(next, `elección no legal: ${JSON.stringify(choice)}`);
    return next;
  }, fight);
}

const die = (fight: Fight, side: CombatSide, id: string): DiceDieResult => {
  const found = fight[side].dice.find((own) => own.id === id);
  assert.ok(found);
  return found;
};
const blocksOf = (fight: Fight, side: CombatSide, id: string): string[][] =>
  legalBlocks(fight, side, die(fight, side, id)).map((group) => group.map((target) => target.id));

describe("turnos", () => {
  test("empieza quien ataca, se alterna y, si uno se queda sin dados, el otro gasta los suyos", () => {
    let fight = openFight(pool("a", [5, 5, 5]), pool("d", [5, 1]));
    assert.equal(nextActor(fight), "attacker");
    fight = play(fight, strike("a0"));
    assert.equal(nextActor(fight), "defender");
    fight = play(fight, strike("d0"));
    assert.equal(nextActor(fight), "attacker");
    fight = play(fight, strike("a1"));
    assert.equal(nextActor(fight), "attacker");
    fight = play(fight, strike("a2"));
    assert.equal(nextActor(fight), null);
    assert.equal(damageBy(fight, "attacker"), 9);
    assert.equal(damageBy(fight, "defender"), 3);
  });

  test("si quien ataca no tiene éxitos, empieza la réplica", () => {
    assert.equal(nextActor(openFight(pool("a", [1, 2]), pool("d", [5]))), "defender");
  });

  test("termina en cuanto uno llega a 0 heridas", () => {
    const fight = play(openFight(pool("a", [6, 5]), pool("d", [5], { woundsRemaining: 5 })), strike("a0"));
    assert.equal(nextActor(fight), null);
    assert.equal(applyChoice(fight, strike("d0")), null);
  });

  test("quien no cae por heridas aguanta un golpe normal y cae con el segundo o con un crítico", () => {
    const mad = (values: number[]) => openFight(pool("a", values), pool("d", [5, 5], { woundsRemaining: 1, undying: true }));
    const once = play(mad([5, 5, 5]), strike("a0"));
    assert.equal(nextActor(once), "defender");
    assert.equal(nextActor(play(once, strike("d0"), strike("a1"))), null);
    assert.equal(nextActor(play(mad([6, 5]), strike("a0"))), null);
    assert.equal(suggestChoice(mad([5, 5]))?.action, "strike");
  });

  test("no se usa un dado gastado, fallado o del rival", () => {
    const fight = play(openFight(pool("a", [5, 1, 5]), pool("d", [5, 5])), strike("a0"), strike("d0"));
    for (const id of ["a0", "a1", "d1", "no-existe"]) assert.equal(applyChoice(fight, strike(id)), null);
  });
});

describe("bloqueos", () => {
  test("un normal bloquea un normal y nunca un crítico; un crítico bloquea cualquiera", () => {
    const fight = openFight(pool("a", [5, 6]), pool("d", [6, 5]));
    assert.deepEqual(blocksOf(fight, "attacker", "a0"), [["d1"]]);
    assert.deepEqual(blocksOf(fight, "attacker", "a1"), [["d0"], ["d1"]]);
    assert.equal(applyChoice(fight, block("a0", "d0")), null);
    assert.deepEqual(blocksOf(openFight(pool("a", [5, 5]), pool("d", [6])), "attacker", "a0"), []);
  });

  test("lo bloqueado ya no cuenta y queda apuntado qué dado lo paró", () => {
    const fight = play(openFight(pool("a", [6]), pool("d", [6, 5])), block("a0", "d0"));
    assert.equal(die(fight, "defender", "d0").cancelledBy, "a0");
    assert.deepEqual(unresolved(fight, "defender").map((own) => own.id), ["d1"]);
    assert.equal(damageBy(fight, "attacker"), 0);
  });

  test("Brutal en cualquiera de las dos armas obliga al otro a bloquear con críticos", () => {
    const attacking = play(openFight(pool("a", [5, 5], { rules: ["Brutal"] }), pool("d", [5, 6])), strike("a0"));
    assert.deepEqual(blocksOf(attacking, "defender", "d0"), []);
    assert.deepEqual(blocksOf(attacking, "defender", "d1"), [["a1"]]);
    assert.deepEqual(blocksOf(openFight(pool("a", [5]), pool("d", [5], { rules: ["Brutal"] })), "attacker", "a0"), []);
  });

  test("el escudo para dos éxitos con un dado, y sigue sin parar críticos con un normal", () => {
    const shield = { rules: ["Escudo"] };
    const fight = openFight(pool("a", [6, 5], shield), pool("d", [6, 5, 5]));
    assert.deepEqual(blocksOf(fight, "attacker", "a0"), [["d0", "d1"], ["d1", "d2"]]);
    assert.deepEqual(blocksOf(fight, "attacker", "a1"), [["d1", "d2"]]);
    assert.equal(applyChoice(fight, block("a1", "d0", "d1")), null);
    assert.equal(applyChoice(fight, block("a0", "d1", "d1")), null);
    const after = play(fight, block("a0", "d0", "d2"));
    assert.deepEqual(after.steps.map((step) => [step.dieId, step.targetDieId]), [["a0", "d0"], ["a0", "d2"]]);
    assert.equal(nextActor(after), "defender");
  });

  test("bloquear sin objetivo solo vale si al rival no le quedan éxitos", () => {
    const fight = openFight(pool("a", [5, 5]), pool("d", [5]));
    assert.equal(applyChoice(fight, block("a0")), null);
    const alone = play(fight, block("a0", "d0"));
    assert.deepEqual(blocksOf(alone, "attacker", "a1"), [[]]);
    const done = play(alone, block("a1"));
    assert.equal(nextActor(done), null);
    assert.equal(fightResolution(done).resolvedDamage, 0);
  });
});

describe("reglas de arma al pelear", () => {
  test("Severo, Desgarradora y Castigadora se aplican una vez, al abrir", () => {
    const crits = (fight: Fight) => fight.attacker.dice.filter((own) => own.isCrit).length;
    const rending = openFight(pool("a", [6, 5, 5], { rules: ["Desgarradora"] }), pool("d", [5]));
    assert.equal(crits(rending), 2);
    assert.equal(crits(play(rending, strike("a0"), strike("d0"))), 2);
    assert.equal(crits(openFight(pool("a", [5, 5], { rules: ["Severo"] }), pool("d", []))), 1);
    assert.equal(unresolved(openFight(pool("a", [6, 1, 1], { rules: ["Castigadora"] }), pool("d", [])), "attacker").length, 2);
  });

  test("Devastadora hiere al abrir y no gasta el dado ni el turno", () => {
    const fight = openFight(pool("a", [6, 5], { rules: ["Devastadora 2"] }), pool("d", [5]));
    assert.equal(damageBy(fight, "attacker"), 2);
    assert.equal(nextActor(fight), "attacker");
    assert.equal(damageBy(play(fight, strike("a0")), "attacker"), 7);
    assert.equal(nextActor(openFight(pool("a", [6], { rules: ["Devastadora 2"] }), pool("d", [5], { woundsRemaining: 2 }))), null);
  });

  test("Choque descarta un normal, o un crítico si no hay, solo con el primer crítico que golpea", () => {
    const shock = { rules: ["Choque"] };
    const first = play(openFight(pool("a", [5, 6, 6], shock), pool("d", [6, 5, 5, 5])), strike("a0"), strike("d1"), strike("a1"));
    assert.equal(die(first, "defender", "d2").cancelledBy, "a1");
    const second = play(first, strike("d3"), strike("a2"));
    assert.equal(second.steps.at(-1)?.targetDieId, undefined);
    assert.equal(die(play(openFight(pool("a", [6], shock), pool("d", [6])), strike("a0")), "defender", "d0").cancelledBy, "a0");
  });

  test("un crítico que bloquea no gasta el Choque", () => {
    const fight = play(
      openFight(pool("a", [6, 6], { rules: ["Choque"] }), pool("d", [5, 5, 5])),
      block("a0", "d0"),
      strike("d1"),
      strike("a1"),
    );
    assert.equal(die(fight, "defender", "d2").cancelledBy, "a1");
  });
});

test("decidir dado por dado lo que sugiere la app da lo mismo que el combate entero", () => {
  const attacker = pool("a", [6, 5, 4, 1], { rules: ["Choque"], woundsRemaining: 9 });
  const defender = pool("d", [5, 6, 5], { rules: ["Devastadora 1"], woundsRemaining: 12 });
  let fight = openFight(attacker, defender);
  for (let choice = suggestChoice(fight); choice; choice = suggestChoice(fight)) fight = play(fight, choice);
  assert.deepEqual(fightResolution(fight), resolveFight(attacker, defender));
});
