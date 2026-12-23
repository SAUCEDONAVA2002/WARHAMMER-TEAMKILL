import type { ActionLogEntry } from "../types/game";

/**
 * La fase de estrategia alterna ardides empezando por quien tiene el turno y se cierra cuando todos pasan
 * seguidos. Sale del registro, que es común a todos los teléfonos.
 */
type StrategyLog = Pick<ActionLogEntry, "round" | "playerId" | "payload" | "createdAt">;

export const passEntry = (playerId: string, round: number, name: string) => ({
  playerId,
  kind: "action" as const,
  summary: `${name} pasa en la fase de estrategia.`,
  payload: { strategyPass: round },
});

export const ployEntry = (
  playerId: string,
  round: number,
  name: string,
  ploy: { id: string; name: string; cpCost: number; kind: "strategy" | "firefight" },
) => ({
  playerId,
  kind: "action" as const,
  summary: `${name} usa ${ploy.name} (${ploy.cpCost} PM).`,
  payload: { ploy: ploy.id, ployRound: round, ployKind: ploy.kind },
});

/** La revancha conserva el registro: lo anterior a ella es de otra partida. */
export function sinceRematch<T extends Pick<StrategyLog, "payload" | "createdAt">>(logs: readonly T[]): T[] {
  const rematch = logs.reduce((last, log) => ("skipVs" in log.payload && log.createdAt > last ? log.createdAt : last), "");
  return logs.filter((log) => log.createdAt > rematch);
}

/** Pases seguidos en esta ronda: un ardid de estrategia vuelve a abrir la vuelta. */
export function passesInRow(logs: readonly StrategyLog[], round: number): number {
  const steps = sinceRematch(logs)
    .filter((log) => log.payload.strategyPass === round || (log.payload.ployRound === round && log.payload.ployKind === "strategy"))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const passed = new Set<string>();
  for (const step of steps) {
    if (step.payload.strategyPass !== round) passed.clear();
    else if (step.playerId) passed.add(step.playerId);
  }
  return passed.size;
}

/** Ardides que ese jugador ya gastó en este punto de inflexión: cada uno se usa una vez. */
export function usedPloys(logs: readonly StrategyLog[], playerId: string, round: number): ReadonlySet<string> {
  return new Set(
    sinceRematch(logs).flatMap((log) =>
      log.playerId === playerId && log.payload.ployRound === round && typeof log.payload.ploy === "string"
        ? [log.payload.ploy]
        : [],
    ),
  );
}
