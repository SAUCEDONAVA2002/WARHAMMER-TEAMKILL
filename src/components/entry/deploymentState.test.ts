import assert from "node:assert/strict";
import { test } from "node:test";
import type { DeploymentRecord } from "../../lib/deployment";
import type { OperativeState, PlayerRecord, RoomRecord, RoomSnapshot, TeamFormat } from "../../types/game";
import { deriveDeployment, dropZoneCount, rerollCardHolders } from "./deploymentState";

interface Setup {
  sizes: number[];
  format?: TeamFormat;
  record?: Partial<DeploymentRecord> | null;
  room?: Partial<RoomRecord>;
  activated?: boolean;
}

const ids = ["a", "b", "c", "d"];

function snapshotOf({ sizes, format = "duel", record = {}, room, activated = false }: Setup): RoomSnapshot {
  const players = sizes.map((_, i) => ({
    id: ids[i],
    teamSlot: i + 1,
    teamGroup: format === "2v2" ? (i < 2 ? "A" : "B") : null,
    isSpectator: false,
  }));
  const operatives = sizes.flatMap((size, i) =>
    Array.from({ length: size }, () => ({ playerId: ids[i], activated, reacted: false, apSpent: 0 })),
  );
  return {
    room: { status: "playing", phase: "strategy", round: 1, teamFormat: format, ...room },
    players: players as PlayerRecord[],
    operatives: operatives as OperativeState[],
    deployment: record && { starterId: "a", zones: { a: 0, b: 1 }, placed: {}, closed: false, ...record },
    map: null,
  } as unknown as RoomSnapshot;
}

const turns = (snapshot: RoomSnapshot) =>
  deriveDeployment(snapshot)?.steps.map((step) => `${step.playerId}${step.count}`).join(" ");

test("se alterna por grupos empezando por quien ganó", () => {
  assert.equal(turns(snapshotOf({ sizes: [10, 6] })), "a4 b2 a4 b2 a2 b2");
  assert.equal(turns(snapshotOf({ sizes: [10, 6], record: { starterId: "b" } })), "b2 a4 b2 a4 b2 a2");
});

test("quien se queda sin grupos ya no tiene turno", () => {
  assert.equal(turns(snapshotOf({ sizes: [4, 10] })), "a2 b4 a2 b4 b2");
});

test("en 2 contra 2 alternan los equipos", () => {
  assert.equal(turns(snapshotOf({ sizes: [3, 3, 3, 3], format: "2v2", record: { starterId: "c" } })), "c1 b1 d1 a1 c1 b1 d1 a1 c1 b1 d1 a1");
});

test("avanza con cada grupo y termina con el último", () => {
  const sizes = [2, 2];
  const next = (placed: Record<string, number[]>) => {
    const step = deriveDeployment(snapshotOf({ sizes, record: { placed } }))?.next;
    return step ? `${step.playerId}${step.group}` : null;
  };
  assert.equal(next({}), "a1");
  assert.equal(next({ a: [1] }), "b1");
  assert.equal(next({ a: [1], b: [1] }), "a2");
  assert.equal(next({ a: [1, 2], b: [1, 2] }), null);
});

test("no hay despliegue en partidas anteriores, rondas siguientes, cerrado o ya en juego", () => {
  const sizes = [6, 6];
  assert.equal(deriveDeployment(snapshotOf({ sizes, record: null })), null);
  assert.equal(deriveDeployment(snapshotOf({ sizes, room: { round: 2 } })), null);
  assert.equal(deriveDeployment(snapshotOf({ sizes, room: { phase: "firefight" } })), null);
  assert.equal(deriveDeployment(snapshotOf({ sizes, record: { closed: true } })), null);
  assert.equal(deriveDeployment(snapshotOf({ sizes, activated: true })), null);
});

test("las zonas salen del mapa si alcanza para todos", () => {
  const four = { seed: "x", players: 4, density: "medium", generatorVersion: 1 } as const;
  assert.equal(dropZoneCount(snapshotOf({ sizes: [1, 1] })), 2);
  assert.equal(dropZoneCount({ ...snapshotOf({ sizes: [1, 1, 1] }), map: four }), 4);
  assert.equal(dropZoneCount({ ...snapshotOf({ sizes: [1, 1, 1] }), map: { ...four, players: 2 } }), 3);
});

test("la carta de repetir iniciativa es del bando rival", () => {
  const holders = (setup: Setup) => rerollCardHolders(snapshotOf(setup), "a").map((p) => p.id);
  assert.deepEqual(holders({ sizes: [1, 1] }), ["b"]);
  assert.deepEqual(holders({ sizes: [1, 1, 1, 1], format: "2v2" }), ["c", "d"]);
  assert.deepEqual(holders({ sizes: [1, 1, 1], format: "ffa" }), []);
});
