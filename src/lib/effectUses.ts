import type { ActionLogEntry } from "../types/game";
import { sinceRematch } from "./strategyPhase";

/**
 * Un ardid, un equipo, una habilidad con armas o una regla con límite de usos que alguien ya usó en esta partida.
 * La regla que dejó gratis un ardid es otro uso, y en `choice` lleva ese ardid.
 */
export interface EffectUse {
  id: string;
  playerId: string;
  operativeId: string | null;
  round: number;
  choice?: string;
}

type UseLog = Pick<ActionLogEntry, "playerId" | "operativeId" | "round" | "payload" | "createdAt">;

/** Regla gratis con límite de usos. Con `combatId`, descartar esa tirada la devuelve. */
export const effectEntry = (
  use: { id: string; name: string; playerId: string; operativeId: string; choice?: string },
  playerName: string,
  combatId?: string,
) => ({
  playerId: use.playerId,
  operativeId: use.operativeId,
  kind: "action" as const,
  summary: `${playerName} usa ${use.name}.`,
  payload: { effect: use.id, ...(use.choice ? { effectChoice: use.choice } : {}), ...(combatId ? { combatId } : {}) },
});

/** En orden, sin lo de antes de una revancha ni lo de tiradas descartadas. */
export function effectUses(logs: readonly UseLog[]): EffectUse[] {
  const current = sinceRematch(logs).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const discarded = new Set(current.flatMap(({ payload }) => (payload.combatDiscarded === true ? [payload.combatId] : [])));
  return current.flatMap(({ playerId, operativeId, round, payload }) => {
    const ploy = typeof payload.ploy === "string";
    const id = ploy ? payload.ploy : (payload.effect ?? payload.skillAtArms);
    if (!playerId || typeof id !== "string" || (payload.combatId !== undefined && discarded.has(payload.combatId))) return [];
    const choice = ploy ? payload.ployChoice : payload.effectChoice;
    const by = {
      playerId,
      operativeId: operativeId ?? null,
      round: typeof payload.ployRound === "number" ? payload.ployRound : round,
    };
    return [
      { id, ...by, ...(typeof choice === "string" ? { choice } : {}) },
      ...(typeof payload.ployFree === "string" ? [{ id: payload.ployFree, ...by, choice: id }] : []),
    ];
  });
}

export const usedInRound = (uses: readonly EffectUse[], playerId: string, round: number): ReadonlySet<string> =>
  new Set(uses.filter((use) => use.playerId === playerId && use.round === round).map((use) => use.id));
