import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ActionLogEntry, PlayerRecord } from "../types/game";
import { closeCaptureRound, deriveGameMode, deriveObjectives } from "./gameModes";

const at = (n: number, payload: Record<string, unknown>, playerId = "a"): ActionLogEntry => ({
  id: `l${n}`,
  roomId: "r",
  playerId,
  operativeId: null,
  round: 1,
  kind: "system",
  summary: "",
  payload,
  createdAt: `2026-12-27T00:00:${String(n).padStart(2, "0")}.000Z`,
});
const newestFirst = (...logs: ActionLogEntry[]) => [...logs].reverse();
const take = (n: number, objective: number, playerId: string) => at(n, { objectiveCapture: { objective, playerId } }, playerId);
const player = (id: string, isSpectator = false) => ({ id, displayName: id.toUpperCase(), isSpectator }) as PlayerRecord;
const players = [player("a"), player("b"), player("c", true)];

describe("captura de objetivos", () => {
  const mode = at(1, { gameMode: "dominio" });

  it("al cerrar la ronda da 1 PV por controlar y otro por controlar más", () => {
    const logs = newestFirst(mode, take(2, 1, "a"), take(3, 2, "a"), take(4, 3, "b"));
    assert.deepEqual(closeCaptureRound(logs, { round: 2 }, players)?.awards, { a: 2, b: 1 });
    assert.equal(closeCaptureRound(logs, { round: 2 }, players)?.summary, "Captura ronda 2: A +2 PV, B +1 PV.");
  });

  it("no puntúa en la ronda 1, en Deathmatch ni dos veces la misma ronda", () => {
    const logs = newestFirst(mode, take(2, 1, "a"));
    assert.equal(closeCaptureRound(logs, { round: 1 }, players), null);
    assert.equal(closeCaptureRound(newestFirst(take(2, 1, "a")), { round: 2 }, players), null);
    const closed = at(3, { captureScoredRound: 2, captureAwards: { a: 2 } });
    assert.equal(closeCaptureRound([closed, ...logs], { round: 2 }, players), null);
    assert.deepEqual(closeCaptureRound([closed, ...logs], { round: 3 }, players)?.awards, { a: 2 });
  });

  it("la revancha conserva el modo y empieza sin objetivos ni PV de captura", () => {
    const logs = newestFirst(
      mode,
      take(2, 1, "a"),
      at(3, { captureScoredRound: 2, captureAwards: { b: 6 } }),
      at(4, { skipVs: true }),
      take(5, 4, "b"),
    );
    assert.equal(deriveGameMode(logs), "dominio");
    assert.deepEqual(deriveObjectives(logs).flatMap((o) => (o.playerId ? [o.objective] : [])), [4]);
    assert.deepEqual(closeCaptureRound(logs, { round: 2 }, players)?.awards, { b: 2 });
  });
});
