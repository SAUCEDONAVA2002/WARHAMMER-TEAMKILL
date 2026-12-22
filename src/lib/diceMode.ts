import type { LogActionInput } from "./backend";

export function diceModeEntry(playerId: string, physical: boolean): LogActionInput {
  return {
    playerId,
    kind: "system",
    summary: physical ? "Partida con dados físicos." : "Partida con dados en la app.",
    payload: { physicalDice: physical },
  };
}
