import { deploymentGroups } from "../../lib/deployment";
import type { PlayerRecord, RoomSnapshot } from "../../types/game";
import { teamOf, turnOrder } from "../board/boardUtils";
import { getActivePlayers, hasRoundBegun } from "./initiativeState";

export interface DeploymentStep {
  playerId: string;
  /** Empieza en 1. */
  group: number;
  count: number;
  isPlaced: boolean;
}

export interface Deployment {
  starterId: string;
  zones: Record<string, number>;
  steps: DeploymentStep[];
  next: DeploymentStep;
}

/** Despliegue en curso; null si no toca o ya terminó. */
export function deriveDeployment(snapshot: RoomSnapshot): Deployment | null {
  const { room, players, operatives, deployment: record } = snapshot;
  if (!record || record.closed || room.round !== 1 || hasRoundBegun(snapshot)) return null;

  const order = turnOrder(getActivePlayers(players), room.teamFormat);
  const first = Math.max(0, order.findIndex((p) => p.id === record.starterId));
  const teams = [...order.slice(first), ...order.slice(0, first)].map(({ id }) => ({
    id,
    groups: deploymentGroups(operatives.filter((op) => op.playerId === id).length),
  }));
  const rounds = Math.max(0, ...teams.map(({ groups }) => groups.length));
  const steps = Array.from({ length: rounds }, (_, index) =>
    teams.flatMap(({ id, groups }): DeploymentStep[] => {
      const count = groups[index];
      if (count === undefined) return [];
      const group = index + 1;
      return [{ playerId: id, group, count, isPlaced: record.placed[id]?.includes(group) ?? false }];
    }),
  ).flat();

  const next = steps.find((step) => !step.isPlaced);
  return next ? { starterId: record.starterId, zones: record.zones, steps, next } : null;
}

/** Sin mapa, o con uno para menos jugadores, basta una zona por jugador. */
export function dropZoneCount({ players, map }: Pick<RoomSnapshot, "players" | "map">): number {
  const count = Math.max(2, getActivePlayers(players).length);
  return map && map.players >= count ? map.players : count;
}

/** Quién recibe la carta Re-roll initiative. La regla es para dos bandos: todos contra todos no la reparte. */
export function rerollCardHolders(snapshot: RoomSnapshot, starterId: string): PlayerRecord[] {
  const active = getActivePlayers(snapshot.players);
  const starter = active.find((p) => p.id === starterId);
  if (!starter) return [];
  if (snapshot.room.teamFormat === "2v2") return active.filter((p) => teamOf(p) !== teamOf(starter));
  return active.length === 2 ? active.filter((p) => p !== starter) : [];
}
