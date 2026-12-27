import assert from "node:assert/strict";
import { describe, test } from "node:test";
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

describe("ronda 1 con dos sorteos", () => {
  const zone = (id: number, starterId: string, extra: Record<string, unknown> = { rollAgain: true }) =>
    log(id, "initiative", { starterId, how: "winner", dropZones: { a: 0, b: 1 }, ...extra }, starterId);
  const draw = [roll(2, "a", 5), roll(3, "b", 2)];

  test("elegir zona cierra el primer sorteo y abre el segundo con todos por tirar", () => {
    assert.deepEqual([stateOf(...draw).winnerId, stateOf(...draw).zoneWinnerId], ["a", null]);
    const state = stateOf(...draw, zone(4, "a"));
    assert.deepEqual([state.stage, state.zoneWinnerId, state.starterId, state.rolls], ["rolling", "a", null, {}]);
  });

  test("el segundo sorteo lo puede ganar el otro y decide quién empieza", () => {
    const second = [...draw, zone(4, "a"), roll(5, "b", 6), roll(6, "a", 1)];
    assert.deepEqual([stateOf(...second).stage, stateOf(...second).winnerId], ["choosing", "b"]);
    const done = stateOf(...second, log(7, "initiative", { starterId: "b", how: "winner" }));
    assert.deepEqual([done.stage, done.starterId], ["done", "b"]);
  });

  test("un empate en el segundo lo decide quien perdió el de zona", () => {
    const tied = stateOf(...draw, zone(4, "a"), roll(5, "a", 3), roll(6, "b", 3), log(7, "initiative", { tiedRoll: 3 }));
    assert.deepEqual([tied.stage, tied.winnerId], ["choosing", "b"]);
  });

  test("una segunda elección de zona no borra lo tirado", () => {
    const state = stateOf(...draw, zone(4, "a"), roll(5, "b", 6), zone(6, "b"));
    assert.deepEqual([state.zoneWinnerId, Object.keys(state.rolls)], ["a", ["b"]]);
  });

  test("sin la migración, un dado del primer sorteo que empata se descarta y se repite", () => {
    const state = stateOf(...draw, zone(4, "a"), roll(5, "b", 5), log(6, "initiative", { tiedRoll: 5 }));
    assert.deepEqual([state.stage, state.voidedPlayerId, state.zoneWinnerId], ["rolling", "b", "a"]);
  });

  test("una partida empezada con un solo sorteo sigue como estaba", () => {
    const state = stateOf(...draw, zone(4, "a", {}));
    assert.deepEqual([state.stage, state.starterId], ["done", "a"]);
  });
});
