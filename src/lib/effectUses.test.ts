import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { effectEntry, effectUses, usedInRound } from "./effectUses";
import { ployEntry } from "./strategyPhase";

const at = <T extends { playerId: string; payload: Record<string, unknown>; operativeId?: string }>(entry: T, second: number, round = 2) => ({
  ...entry,
  operativeId: entry.operativeId ?? null,
  round,
  createdAt: `2026-12-24T10:00:0${second}.000Z`,
});
const ploy = { id: "p1", name: "Ardid", cpCost: 1, kind: "firefight" as const };
const gear = { id: "g1", name: "Equipo", playerId: "a", operativeId: "op", choice: "x" };

describe("usos de la partida", () => {
  test("un ardid y un equipo cuentan en su punto de inflexión, con lo elegido y quién lo usó", () => {
    const logs = [
      at(effectEntry(gear, "A", "c1"), 2),
      at(ployEntry("a", 2, "A", ploy, { choice: { id: "far", label: "Lejos" }, operativeId: "op" }), 1),
    ];
    assert.deepEqual(effectUses(logs), [
      { id: "p1", playerId: "a", operativeId: "op", round: 2, choice: "far" },
      { id: "g1", playerId: "a", operativeId: "op", round: 2, choice: "x" },
    ]);
    assert.deepEqual([...usedInRound(effectUses(logs), "a", 2)], ["p1", "g1"]);
    assert.equal(usedInRound(effectUses(logs), "a", 3).size, 0);
    assert.equal(usedInRound(effectUses(logs), "b", 2).size, 0);
  });

  test("descartar la tirada devuelve el uso gratis, pero no el ardid pagado", () => {
    const logs = [
      at(effectEntry(gear, "A", "c1"), 1),
      at(ployEntry("a", 2, "A", ploy), 2),
      at({ playerId: "a", payload: { combatId: "c1", combatDiscarded: true } }, 3),
    ];
    assert.deepEqual(effectUses(logs).map(({ id }) => id), ["p1"]);
  });

  test("una revancha empieza sin usos gastados", () => {
    const logs = [at(ployEntry("a", 2, "A", ploy), 1), at({ playerId: "a", payload: { skipVs: true } }, 2)];
    assert.deepEqual(effectUses(logs), []);
  });
});
