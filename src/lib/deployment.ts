import type { ActionLogEntry, PlayerRecord, TeamFormat } from "../types/game";
import { sinceRematch } from "./strategyPhase";

/** Zona de cada jugador y grupos ya colocados. Sale del registro y dura toda la partida, también para el mapa. */
export interface DeploymentRecord {
  starterId: string;
  zones: Record<string, number>;
  /** Grupos colocados por jugador, numerados desde 1. */
  placed: Record<string, number[]>;
  /** Se dio por terminado sin marcar los grupos uno a uno. */
  closed: boolean;
}

type DeploymentLog = Pick<ActionLogEntry, "playerId" | "payload" | "createdAt">;

const THIRDS = 3;

const isZoneMap = (value: unknown): value is Record<string, number> =>
  typeof value === "object" && value !== null && Object.values(value).every((zone) => Number.isInteger(zone));

/** Null si nadie eligió zona: partidas sin tirada todavía o anteriores al despliegue en la app. */
export function deploymentFromLogs(logs: readonly DeploymentLog[]): DeploymentRecord | null {
  const entries = sinceRematch(logs).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const start = entries.findIndex(
    ({ payload }) => isZoneMap(payload.dropZones) && typeof payload.starterId === "string",
  );
  const chosen = entries[start]?.payload;
  if (!chosen || !isZoneMap(chosen.dropZones) || typeof chosen.starterId !== "string") return null;

  const placed: Record<string, number[]> = {};
  let closed = false;
  for (const { payload } of entries.slice(start + 1)) {
    if (payload.deployDone === true) closed = true;
    const { deployOf, deployGroup } = payload;
    if (typeof deployOf !== "string" || typeof deployGroup !== "number") continue;
    const groups = (placed[deployOf] ??= []);
    if (!groups.includes(deployGroup)) groups.push(deployGroup);
  }
  return { starterId: chosen.starterId, zones: chosen.dropZones, placed, closed };
}

/** Puestos de la mesa sin elección de zona. En 2 contra 2 los compañeros quedan juntos. */
export function seatOrder(players: readonly PlayerRecord[]): PlayerRecord[] {
  return players
    .filter((player) => !player.isSpectator)
    .sort((a, b) => (a.teamGroup ?? "").localeCompare(b.teamGroup ?? "") || a.teamSlot - b.teamSlot);
}

/** Quién ocupa cada zona del mapa. Sin zonas elegidas para todos, cada quien va en su puesto. */
export function playersByZone(
  players: readonly PlayerRecord[],
  count: number,
  zones?: Readonly<Record<string, number>> | null,
): Array<PlayerRecord | undefined> {
  const seated = seatOrder(players);
  const isAssigned = zones && seated.every(({ id }) => (zones[id] ?? count) < count);
  return Array.from({ length: count }, (_, index) =>
    isAssigned ? seated.find(({ id }) => zones[id] === index) : seated[index],
  );
}

/** Quien gana toma la zona que quiera; en 2 contra 2 su compañero queda al lado. El resto ocupa las libres en orden. */
export function assignZones(
  players: readonly PlayerRecord[],
  format: TeamFormat,
  count: number,
  winnerId: string,
  zone: number,
): Record<string, number> {
  const seated = seatOrder(players);
  const winner = seated.find(({ id }) => id === winnerId);
  const zones: Record<string, number> = { [winnerId]: zone };
  const mate =
    format === "2v2" && winner?.teamGroup
      ? seated.find(({ id, teamGroup }) => id !== winnerId && teamGroup === winner.teamGroup)
      : undefined;
  const besides = zone ^ 1;
  if (mate && besides < count) zones[mate.id] = besides;

  const taken = new Set(Object.values(zones));
  const free = Array.from({ length: count }, (_, index) => index).filter((index) => !taken.has(index));
  for (const { id } of seated) {
    const next = zones[id] === undefined ? free.shift() : undefined;
    if (next !== undefined) zones[id] = next;
  }
  return zones;
}

/** Un tercio del equipo cada vez, redondeando hacia arriba: 10 agentes son 4, 4 y 2. */
export function deploymentGroups(total: number): number[] {
  const size = Math.ceil(total / THIRDS);
  const groups: number[] = [];
  for (let left = total; left > 0; left -= size) groups.push(Math.min(size, left));
  return groups;
}

export const zoneEntry = (
  actorId: string,
  winner: Pick<PlayerRecord, "id" | "displayName">,
  zones: Record<string, number>,
  how: "winner" | "skip",
) => ({
  playerId: actorId,
  kind: "initiative" as const,
  summary: `${winner.displayName} elige la zona ${(zones[winner.id] ?? 0) + 1} y despliega primero.`,
  // La regla pide otra tirada en la primera fase de Estrategia. Sin la marca, es una partida de un solo sorteo.
  payload: { starterId: winner.id, how, dropZones: zones, rollAgain: true },
});

export const groupEntry = (
  actorId: string,
  player: Pick<PlayerRecord, "id" | "displayName">,
  group: number,
  count: number,
) => ({
  playerId: actorId,
  kind: "action" as const,
  summary: `${player.displayName} despliega ${count} ${count === 1 ? "agente" : "agentes"}.`,
  payload: { deployOf: player.id, deployGroup: group },
});

export const deployDoneEntry = (actorId: string) => ({
  playerId: actorId,
  kind: "action" as const,
  summary: "Todos los equipos están desplegados.",
  payload: { deployDone: true },
});
