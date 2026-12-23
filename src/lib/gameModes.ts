import type { ActionLogEntry } from "../types/game";

export type GameModeId = "deathmatch" | "dominio" | "toma-objetivo";

export const GAME_MODES: Array<{ id: GameModeId; label: string; rules: string }> = [
  { id: "deathmatch", label: "Deathmatch", rules: "Sin objetivos. PV por bajas (Kill Op, tope 6). Gana quien tenga más PV al final del punto de inflexión 4 o deje sin agentes al rival." },
  { id: "dominio", label: "Dominio", rules: "Objetivos 1-6. Al final de cada punto de inflexión después del primero: 1 PV por controlar algún objetivo y +1 PV por controlar más que el rival. Tope 6 PV." },
  { id: "toma-objetivo", label: "Toma de objetivo", rules: "Acción Tomar objetivo (1 PA) sobre un marcador que controlas; no en el primer punto de inflexión ni en rango de control enemigo. Queda asegurado hasta que el rival lo tome. Puntuación como Dominio, tope 6 PV." },
];

export const gameModeLabel = (id: GameModeId) => GAME_MODES.find((m) => m.id === id)?.label ?? id;
export const isGameModeId = (v: unknown): v is GameModeId => v === "deathmatch" || v === "dominio" || v === "toma-objetivo";

export interface ObjectiveState { objective: number; playerId: string | null; operativeId: string | null; operativeName: string | null; }

export function deriveGameMode(logs: ActionLogEntry[]): GameModeId {
  for (const log of logs) if (isGameModeId(log.payload.gameMode)) return log.payload.gameMode;
  return "deathmatch";
}

export function deriveObjectives(logs: ActionLogEntry[]): ObjectiveState[] {
  const out: ObjectiveState[] = Array.from({ length: 6 }, (_, i) => ({ objective: i + 1, playerId: null, operativeId: null, operativeName: null }));
  // logs vienen del más nuevo al más viejo: la primera captura por objetivo manda.
  const seen = new Set<number>();
  for (const log of logs) {
    const cap = log.payload.objectiveCapture as { objective?: unknown; playerId?: unknown; operativeId?: unknown; operativeName?: unknown } | undefined;
    if (!cap || typeof cap.objective !== "number" || cap.objective < 1 || cap.objective > 6 || seen.has(cap.objective)) continue;
    seen.add(cap.objective);
    out[cap.objective - 1] = {
      objective: cap.objective,
      playerId: typeof cap.playerId === "string" ? cap.playerId : log.playerId,
      operativeId: typeof cap.operativeId === "string" ? cap.operativeId : log.operativeId,
      operativeName: typeof cap.operativeName === "string" ? cap.operativeName : null,
    };
  }
  return out;
}

export function captureVpAlreadyScored(logs: ActionLogEntry[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const log of logs) {
    const awards = log.payload.captureAwards as Record<string, unknown> | undefined;
    if (!awards) continue;
    for (const [playerId, vp] of Object.entries(awards)) if (typeof vp === "number") totals[playerId] = (totals[playerId] ?? 0) + vp;
  }
  return totals;
}

export function isCaptureScored(logs: ActionLogEntry[], round: number): boolean {
  return logs.some((log) => log.payload.captureScoredRound === round);
}

/** PV de captura de una ronda: 1 por controlar alguno, +1 por controlar más que cada rival. Tope total 6. */
export function scoreCapture(objectives: ObjectiveState[], playerIds: string[], already: Record<string, number>): Record<string, number> {
  const counts = new Map(playerIds.map((id) => [id, 0]));
  for (const o of objectives) if (o.playerId && counts.has(o.playerId)) counts.set(o.playerId, (counts.get(o.playerId) ?? 0) + 1);
  const awards: Record<string, number> = {};
  for (const id of playerIds) {
    const mine = counts.get(id) ?? 0;
    if (mine === 0) continue;
    const most = Math.max(...counts.values());
    const raw = 1 + (mine === most && [...counts.values()].filter((c) => c === most).length === 1 ? 1 : 0);
    const room = Math.max(0, 6 - (already[id] ?? 0));
    if (Math.min(raw, room) > 0) awards[id] = Math.min(raw, room);
  }
  return awards;
}

export const gameModeEntry = (playerId: string, gameMode: GameModeId) => ({
  playerId, kind: "system" as const,
  summary: `Modo de juego: ${gameModeLabel(gameMode)}.`,
  payload: { gameMode },
});
