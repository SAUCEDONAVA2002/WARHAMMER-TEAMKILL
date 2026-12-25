import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { passEntry, passesInRow, ployEntry } from "./strategyPhase";

const at = <T extends object>(entry: T, second: number, round = 2) => ({
  ...entry,
  round,
  createdAt: `2026-12-23T10:00:0${second}Z`,
});
const ploy = { id: "p1", name: "Ardid", cpCost: 1, kind: "strategy" as const };

describe("fase de estrategia", () => {
  test("termina cuando todos pasan seguidos", () => {
    assert.equal(passesInRow([at(passEntry("a", 2, "A"), 1), at(passEntry("b", 2, "B"), 2)], 2), 2);
  });

  test("un ardid de estrategia reabre la vuelta", () => {
    const logs = [at(passEntry("a", 2, "A"), 1), at(ployEntry("b", 2, "B", ploy), 2), at(passEntry("a", 2, "A"), 3)];
    assert.equal(passesInRow(logs, 2), 1);
  });

  test("los pases de otra ronda no cuentan", () => {
    const logs = [at(passEntry("a", 1, "A"), 1, 1), at(ployEntry("a", 2, "A", ploy), 2)];
    assert.equal(passesInRow(logs, 2), 0);
  });

  test("una revancha borra los pases anteriores", () => {
    const logs = [at(passEntry("a", 2, "A"), 1), at(ployEntry("a", 2, "A", ploy), 2), at({ playerId: "a", payload: { skipVs: true } }, 3)];
    assert.equal(passesInRow(logs, 2), 0);
  });
});
