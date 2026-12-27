import type { ActionLogEntry, PlayerRecord, RoomSnapshot } from "../../types/game";

/**
 * La base de datos no borra las tiradas al avanzar de ronda ni guarda si el ganador ya eligió
 * quién empieza. Las dos cosas se deducen del registro, que sí es común a todos los teléfonos.
 */
export interface InitiativeRoll {
  value: number;
  /** Cambia en cada tirada aunque salga el mismo número. */
  key: string;
}

type Rolls = Readonly<Record<string, InitiativeRoll>>;

export interface InitiativeState {
  stage: "rolling" | "choosing" | "done";
  /** Identifica esta ronda de esta partida: cambia con cada avance de ronda o revancha. */
  key: string;
  rolls: Rolls;
  winnerId: string | null;
  starterId: string | null;
  /** Ronda 1: quien ya ganó el sorteo de zona. Con él, la tirada en curso es la de la fase de Estrategia. */
  zoneWinnerId: string | null;
  tie: { value: number; rolls: Rolls } | null;
  /** Su tirada empató con un resultado de la ronda anterior: la base la descarta y hay que repetirla. */
  voidedPlayerId: string | null;
  voidedKey: string | null;
}

const DONE: InitiativeState = {
  stage: "done",
  key: "",
  rolls: {},
  winnerId: null,
  starterId: null,
  zoneWinnerId: null,
  tie: null,
  voidedPlayerId: null,
  voidedKey: null,
};

export function getActivePlayers(players: PlayerRecord[]): PlayerRecord[] {
  return players.filter((p) => !p.isSpectator).sort((a, b) => a.teamSlot - b.teamSlot);
}

function startsRound(log: ActionLogEntry): boolean {
  return log.kind === "round" || (log.kind === "system" && "skipVs" in log.payload);
}

function rankInTransaction(log: ActionLogEntry): number {
  if (startsRound(log)) return 0;
  if ("starterId" in log.payload) return 3;
  if ("winnerId" in log.payload || "tiedRoll" in log.payload) return 2;
  return 1;
}

/** Las entradas de una misma transacción comparten fecha: la tirada va antes que su resultado. */
function byTime(a: ActionLogEntry, b: ActionLogEntry): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
  return rankInTransaction(a) - rankInTransaction(b);
}

/** Cambia con cada dado tirado y con cada empate; vacío si en esta ronda todavía no tiró nadie. */
export function rollProgress({ rolls, tie, voidedKey }: InitiativeState): string {
  return [...Object.values(tie?.rolls ?? {}), ...Object.values(rolls)]
    .map((roll) => roll.key)
    .concat(voidedKey ?? [])
    .join();
}

/**
 * "skip": elegir sin tirar, solo mientras no haya ninguna tirada. "unblock": ya se tiró, pero lleva un
 * rato parada porque alguien no responde.
 */
export function skipOffer(state: InitiativeState, isHost: boolean, waited: boolean): "skip" | "unblock" | null {
  if (rollProgress(state) !== "") return waited ? "unblock" : null;
  return isHost || waited ? "skip" : null;
}

/** Ya se juega con los agentes, o la partida no está en su fase de estrategia. */
export function hasRoundBegun({ room, operatives }: Pick<RoomSnapshot, "room" | "operatives">): boolean {
  if (room.status !== "playing" || room.phase !== "strategy") return true;
  return operatives.some((op) => op.activated || op.reacted || op.apSpent > 0);
}

export function deriveInitiative(snapshot: RoomSnapshot): InitiativeState {
  if (hasRoundBegun(snapshot)) return DONE;
  const { room, logs } = snapshot;

  const roundLogs = logs.filter((log) => log.round === room.round).sort(byTime);
  const start = roundLogs.filter(startsRound).at(-1);
  // El registro llega recortado: si el inicio ya no está, la ronda lleva rato en juego.
  if (!start) return DONE;

  let state: InitiativeState = { ...DONE, stage: "rolling", key: start.id };
  let rolls: Rolls = {};

  for (const log of roundLogs.slice(roundLogs.indexOf(start) + 1)) {
    if (log.kind !== "initiative") continue;
    const { starterId, rollAgain, tiedRoll, winnerId, roll } = log.payload;
    if (typeof starterId === "string" && rollAgain === true) {
      if (state.zoneWinnerId) continue;
      state = { ...DONE, stage: "rolling", key: start.id, zoneWinnerId: starterId };
      rolls = {};
    } else if (typeof starterId === "string") {
      return { ...state, stage: "done", rolls, starterId };
    } else if (typeof tiedRoll === "number") {
      const rollers = Object.keys(rolls);
      if (rollers.length === 1) {
        state.voidedPlayerId = rollers[0] ?? null;
        state.voidedKey = log.id;
      } else {
        state.tie = { value: tiedRoll, rolls };
      }
      rolls = {};
    } else if (winnerId === undefined && typeof roll === "number" && log.playerId) {
      rolls = { ...rolls, [log.playerId]: { value: roll, key: log.id } };
      state.voidedPlayerId = null;
      state.voidedKey = null;
    }
  }

  const contenders = getActivePlayers(snapshot.players);
  // Entre dos, el empate no se repite: decide quien no tenía la iniciativa en la ronda anterior o en el sorteo de zona.
  const hadInitiative = state.zoneWinnerId ?? start.payload.hadInitiative;
  if (state.tie && Object.keys(rolls).length === 0 && contenders.length === 2) {
    const decider = contenders.find((p) => p.id !== hadInitiative);
    if (decider && contenders.some((p) => p.id === hadInitiative)) {
      return { ...state, stage: "choosing", rolls: state.tie.rolls, winnerId: decider.id };
    }
  }
  const everyoneRolled = contenders.length > 0 && contenders.every((p) => rolls[p.id] !== undefined);
  if (everyoneRolled) {
    const best = Math.max(...contenders.map((p) => rolls[p.id]?.value ?? 0));
    const winners = contenders.filter((p) => rolls[p.id]?.value === best);
    if (winners.length === 1) {
      return { ...state, stage: "choosing", rolls, winnerId: winners[0]?.id ?? null };
    }
  }
  return { ...state, rolls };
}
