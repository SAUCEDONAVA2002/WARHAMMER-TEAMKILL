import assert from "node:assert/strict";
import { test } from "node:test";
import type { ActionLogEntry, PlayerRecord, RoomSnapshot } from "../../types/game";
import { deriveInitiative, rollProgress, skipOffer } from "./initiativeState";

const players = ["a", "b"].map((id, i) => ({ id, teamSlot: i + 1, isSpectator: false }) as PlayerRecord);

const log = (id: number, kind: ActionLogEntry["kind"], payload: Record<string, unknown>, playerId: string | null = null) =>
  ({ id: `l${id}`, kind, payload, playerId, round: 2, createdAt: `2026-12-22T10:00:0${id}Z` }) as ActionLogEntry;

const START = log(1, "round", { round: 2 });
const roll = (id: number, playerId: string, value: number) => log(id, "initiative", { roll: value }, playerId);
const stateOf = (...logs: ActionLogEntry[]) =>
  deriveInitiative({
    room: { status: "playing", phase: "strategy", round: 2 },
    players,
    operatives: [],
    logs: [START, ...logs],
  } as unknown as RoomSnapshot);

test("sin tiradas, elegir sin tirar es del anfitrión y luego de cualquiera", () => {
  const state = stateOf();
  assert.equal(skipOffer(state, true, false), "skip");
  assert.equal(skipOffer(state, false, false), null);
  assert.equal(skipOffer(state, false, true), "skip");
});

test("con una tirada hecha ya no se elige sin tirar, solo se destraba tras la espera", () => {
  const state = stateOf(roll(2, "a", 5));
  assert.equal(state.stage, "rolling");
  assert.equal(skipOffer(state, true, false), null);
  assert.equal(skipOffer(state, true, true), "unblock");
});

test("quien gana elige y nadie más elige sin tirar", () => {
  const state = stateOf(roll(2, "a", 5), roll(3, "b", 2));
  assert.equal(state.stage, "choosing");
  assert.equal(state.winnerId, "a");
  assert.equal(skipOffer(state, true, false), null);
});

test("tras un empate se vuelve a tirar, sin la opción de elegir", () => {
  const tied = stateOf(roll(2, "a", 4), roll(3, "b", 4), log(4, "initiative", { tiedRoll: 4 }));
  assert.equal(tied.tie?.value, 4);
  assert.deepEqual(tied.rolls, {});
  assert.equal(skipOffer(tied, true, false), null);
  const again = stateOf(roll(2, "a", 4), roll(3, "b", 4), log(4, "initiative", { tiedRoll: 4 }), roll(5, "a", 6));
  assert.notEqual(rollProgress(again), rollProgress(tied));
});

test("entre dos, el empate lo decide quien no tenía la iniciativa", () => {
  const tied = (hadInitiative: string | null) =>
    deriveInitiative({
      room: { status: "playing", phase: "strategy", round: 2 },
      players,
      operatives: [],
      logs: [log(1, "round", { round: 2, hadInitiative }), roll(2, "a", 4), roll(3, "b", 4), log(4, "initiative", { tiedRoll: 4 })],
    } as unknown as RoomSnapshot);
  assert.deepEqual([tied("a").stage, tied("a").winnerId, tied("b").winnerId], ["choosing", "b", "a"]);
  assert.deepEqual(Object.keys(tied("a").rolls), ["a", "b"]);
  assert.equal(tied(null).stage, "rolling");
});
