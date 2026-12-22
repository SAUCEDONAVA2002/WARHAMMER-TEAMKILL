import assert from "node:assert/strict";
import { test } from "node:test";
import type { OperativeState, PlayerRecord } from "../../types/game";
import { nextToPlay, pendingText, turnOrder } from "./boardUtils";

const players = [1, 2, 3, 4].map((teamSlot) => ({ id: `p${teamSlot}`, teamSlot, teamGroup: null }) as PlayerRecord);
const op = (playerId: string, activated: boolean, damage = 0) =>
  ({ id: `${playerId}-${activated}-${damage}`, playerId, activated, damage, maxWounds: 10 }) as OperativeState;

test("al jugar una peana el turno pasa al rival", () => {
  const duel = players.slice(0, 2);
  assert.equal(nextToPlay(duel, "p1", [op("p1", false), op("p2", false)])?.id, "p2");
  assert.equal(nextToPlay(duel, "p2", [op("p1", false), op("p2", false)])?.id, "p1");
});

test("se queda contigo si al rival no le queda nadie por jugar", () => {
  const duel = players.slice(0, 2);
  assert.equal(nextToPlay(duel, "p1", [op("p1", false), op("p2", true), op("p2", false, 10)]), null);
});

test("con tres jugadores salta a quien ya terminó", () => {
  const trio = players.slice(0, 3);
  assert.equal(nextToPlay(trio, "p1", [op("p1", false), op("p2", true), op("p3", false)])?.id, "p3");
});

test("en 2 contra 2 alterna entre equipos", () => {
  assert.deepEqual(turnOrder(players, "2v2").map((p) => p.id), ["p1", "p3", "p2", "p4"]);
});

test("al cerrar la ronda dice de quién son los agentes en pie sin activar", () => {
  const duel = players.slice(0, 2).map((player) => ({ ...player, displayName: `Jugador ${player.teamSlot}` }));
  const operatives = [op("p1", true), op("p1", false), op("p2", false), op("p2", false, 3), op("p2", false, 10)];
  assert.equal(pendingText(duel, operatives, "p1"), "Sin activar: 1 agente de tu comando y 2 agentes de Jugador 2.");
  assert.equal(pendingText(duel, [op("p1", true), op("p2", false, 10)], "p1"), null);
});
