import assert from "node:assert/strict";
import { test } from "node:test";
import type { ActionLogEntry, PlayerRecord } from "../types/game";
import {
  assignZones,
  deployDoneEntry,
  deploymentFromLogs,
  deploymentGroups,
  groupEntry,
  playersByZone,
  zoneEntry,
} from "./deployment";

const player = (id: string, teamSlot: number, teamGroup: "A" | "B" | null = null) =>
  ({ id, teamSlot, teamGroup, displayName: id, isSpectator: false }) as PlayerRecord;

const log = (id: number, payload: Record<string, unknown>) =>
  ({ playerId: "a", payload, createdAt: `2026-12-23T10:00:0${id}Z` }) as Pick<ActionLogEntry, "playerId" | "payload" | "createdAt">;

const duel = [player("a", 1), player("b", 2)];
const pairs = [player("a", 1, "A"), player("b", 2, "A"), player("c", 3, "B"), player("d", 4, "B")];

test("se despliega por tercios redondeando hacia arriba", () => {
  assert.deepEqual(deploymentGroups(6), [2, 2, 2]);
  assert.deepEqual(deploymentGroups(10), [4, 4, 2]);
  assert.deepEqual(deploymentGroups(14), [5, 5, 4]);
  assert.deepEqual(deploymentGroups(4), [2, 2]);
  assert.deepEqual(deploymentGroups(1), [1]);
  assert.deepEqual(deploymentGroups(0), []);
});

test("en 1 contra 1 el rival recibe la otra zona", () => {
  assert.deepEqual(assignZones(duel, "duel", 2, "b", 0), { b: 0, a: 1 });
  assert.deepEqual(assignZones(duel, "duel", 2, "b", 1), { b: 1, a: 0 });
});

test("en 2 contra 2 los compañeros quedan juntos, elija la zona que elija", () => {
  for (const winner of ["a", "b", "c", "d"]) {
    for (const zone of [0, 1, 2, 3]) {
      const zones = assignZones(pairs, "2v2", 4, winner, zone);
      assert.equal(zones[winner], zone);
      assert.deepEqual(Object.values(zones).sort(), [0, 1, 2, 3]);
      assert.equal((zones.a ?? 0) >> 1, (zones.b ?? 0) >> 1);
      assert.equal((zones.c ?? 0) >> 1, (zones.d ?? 0) >> 1);
    }
  }
});

test("todos contra todos: nadie comparte zona y sobran las que no hacen falta", () => {
  const three = [player("a", 1), player("b", 2), player("c", 3)];
  assert.deepEqual(assignZones(three, "ffa", 3, "c", 0), { c: 0, a: 1, b: 2 });
  assert.equal(new Set(Object.values(assignZones(three, "ffa", 4, "b", 3))).size, 3);
});

test("el mapa sigue las zonas elegidas y, sin ellas, el orden de los puestos", () => {
  const ids = (zones?: Record<string, number>) => playersByZone(duel, 2, zones).map((p) => p?.id);
  assert.deepEqual(ids(), ["a", "b"]);
  assert.deepEqual(ids({ a: 1, b: 0 }), ["b", "a"]);
  assert.deepEqual(ids({ a: 1 }), ["a", "b"]);
});

test("una partida que eligió quién empieza sin zonas no tiene despliegue pendiente", () => {
  assert.equal(deploymentFromLogs([log(1, { starterId: "a", how: "winner" })]), null);
});

test("el registro guarda zonas y grupos sin contar dos veces un grupo repetido", () => {
  const [a, b] = duel as [PlayerRecord, PlayerRecord];
  const record = deploymentFromLogs([
    log(5, groupEntry("b", b, 1, 2).payload),
    log(4, groupEntry("a", a, 1, 2).payload),
    log(3, groupEntry("a", a, 1, 2).payload),
    log(2, zoneEntry("a", b, { a: 0, b: 1 }, "skip").payload),
    log(1, zoneEntry("a", a, { a: 1, b: 0 }, "winner").payload),
  ]);
  assert.deepEqual(record, { starterId: "a", zones: { a: 1, b: 0 }, placed: { a: [1], b: [1] }, closed: false });
});

test("cerrar el despliegue vale para esta partida y la revancha empieza de cero", () => {
  const [a] = duel as [PlayerRecord];
  const played = [log(1, zoneEntry("a", a, { a: 0, b: 1 }, "winner").payload), log(2, deployDoneEntry("a").payload)];
  assert.equal(deploymentFromLogs(played)?.closed, true);
  assert.equal(deploymentFromLogs([...played, log(3, { skipVs: false })]), null);
});
