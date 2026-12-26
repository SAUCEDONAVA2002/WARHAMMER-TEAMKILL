import { ANY_OWNER, TOKEN_BY_ID, TOKENS, type TokenDef, type TokenStats } from "../data/tokens";
import type { ActionLogEntry, OperativeState, OperativeToken, PlayerRecord, RoomRecord, RoomSnapshot } from "../types/game";
import { sinceRematch } from "./strategyPhase";

type TokenLog = Pick<ActionLogEntry, "playerId" | "operativeId" | "round" | "payload" | "createdAt">;
type Table = {
  players: readonly Pick<PlayerRecord, "id" | "factionId">[];
  operatives: readonly OperativeState[];
  room: Pick<RoomRecord, "round" | "activeOperativeId">;
};

const isDown = ({ damage, maxWounds }: OperativeState): boolean => damage >= maxWounds;

export const ownerCanUse = (def: TokenDef, factionId: string | undefined): boolean =>
  def.factionId === ANY_OWNER || def.factionId === factionId;

type Carrier = Pick<OperativeState, "playerId" | "templateId">;

/** Si ese agente puede llevar una ficha de ese dueño. */
export const canCarry = ({ on, carriers, except }: TokenDef, ownerId: string, carrier: Carrier): boolean =>
  (on === "any" || (on === "friend") === (carrier.playerId === ownerId)) &&
  (!carriers || carriers.includes(carrier.templateId)) &&
  !except?.includes(carrier.templateId);

/** Las que ese jugador puede poner sobre ese agente. */
export const tokensFor = (owner: Pick<PlayerRecord, "id" | "factionId">, carrier: Carrier): TokenDef[] =>
  TOKENS.filter((def) => ownerCanUse(def, owner.factionId) && canCarry(def, owner.id, carrier));

/** Las quita su dueño y, si la regla lo deja, quien la lleva. */
export const canRemoveToken = (token: OperativeToken, carrier: Pick<OperativeState, "playerId">, playerId: string): boolean =>
  token.playerId === playerId || (carrier.playerId === playerId && Boolean(TOKEN_BY_ID.get(token.id)?.carrierRemoves));

export function tokensOn(op: Pick<OperativeState, "tokens">, id: string, ownerId: string): number {
  return op.tokens?.find((token) => token.id === id && token.playerId === ownerId)?.count ?? 0;
}

/** Con 0 heridas sigue en juego mientras lleve la ficha. */
export const isUndying = ({ tokens = [] }: Pick<OperativeState, "tokens">): boolean => tokens.some(({ id }) => TOKEN_BY_ID.get(id)?.undying);

/** Lo que cambian en la ficha todas las que lleva. */
export function tokenStats(
  op: Pick<OperativeState, "tokens">,
): Required<Pick<TokenStats, "apl" | "mov">> & Pick<TokenStats, "save"> & { worsened: boolean; slowed: boolean; sureFooted: boolean } {
  const all = (op.tokens ?? []).flatMap(({ id }) => TOKEN_BY_ID.get(id)?.stats ?? []);
  return {
    apl: all.reduce((sum, { apl = 0 }) => sum + apl, 0),
    mov: all.reduce((sum, { mov = 0 }) => sum + mov, 0),
    save: all.find(({ save }) => save !== undefined)?.save,
    worsened: all.some((stats) => stats.worsened),
    slowed: all.some((stats) => stats.slowed),
    sureFooted: all.some((stats) => stats.sureFooted),
  };
}

/** Cambio total de LPA: entre todas las reglas nunca pasa de 1. */
export const aplChange = (op: Pick<OperativeState, "aplModifier" | "tokens">): number =>
  Math.min(1, Math.max(-1, op.aplModifier + tokenStats(op).apl));

const hasStarted = (op: Pick<OperativeState, "id" | "activated">, room: Pick<RoomRecord, "activeOperativeId">): boolean =>
  op.activated || op.id === room.activeOperativeId;

function hasEnded(def: TokenDef, token: OperativeToken, carrier: OperativeState, { operatives, room }: Table): boolean {
  const age = room.round - token.round;
  switch (def.ends) {
    case undefined:
      return false;
    case "round":
      return age > 0;
    case "carrier":
      return token.ready ? age > 0 || carrier.activated : age > 1 || (age === 1 && carrier.activated);
    case "start":
      return age > 1 || ((token.ready || age === 1) && hasStarted(carrier, room));
    case "restart":
      return age > 1 || (age === 1 && hasStarted(carrier, room));
    case "source": {
      const sources = operatives.filter(
        (op) => op.playerId === token.playerId && !isDown(op) && (!def.source || def.source.includes(op.templateId)),
      );
      return sources.length === 0 || age > 1 || (age === 1 && sources.every((op) => hasStarted(op, room)));
    }
  }
}

/** Los agentes con las fichas que llevan ahora. */
export function withTokens(logs: readonly TokenLog[], table: Table): OperativeState[] {
  const factionOf = new Map(table.players.map(({ id, factionId }) => [id, factionId]));
  const carriers = new Map(table.operatives.map((op) => [op.id, op]));
  const held = new Map<string, OperativeToken[]>();
  const settled = new Set<string>();

  for (const { playerId, operativeId, round, payload } of sinceRematch(logs).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )) {
    const def = typeof payload.token === "string" ? TOKEN_BY_ID.get(payload.token) : undefined;
    const carrier = carriers.get(operativeId ?? "");
    const ownerId = payload.tokenBy;
    if (!def || !carrier || !playerId || typeof ownerId !== "string") continue;
    if (!ownerCanUse(def, factionOf.get(ownerId)) || !canCarry(def, ownerId, carrier)) continue;
    const list = held.get(carrier.id) ?? [];
    const before = list.find((token) => token.id === def.id && token.playerId === ownerId);

    if (payload.tokenHurt === true) {
      if (before && playerId === carrier.playerId) before.hurtRound = round;
      continue;
    }
    const by = typeof payload.tokenAdd === "number" ? Math.trunc(payload.tokenAdd) : 0;
    if (by === 0 || (by > 0 ? playerId !== ownerId : !before || !canRemoveToken(before, carrier, playerId))) continue;
    const combatId = typeof payload.combatId === "string" ? payload.combatId : undefined;
    if (combatId) {
      // Los dos teléfonos pueden cerrar la misma tirada.
      const key = `${combatId}:${def.id}:${ownerId}:${carrier.id}:${Math.sign(by)}`;
      if (settled.has(key)) continue;
      settled.add(key);
    }
    if (by > 0 && def.single) {
      for (const [id, tokens] of held) {
        if (id !== carrier.id) held.set(id, tokens.filter((token) => token.id !== def.id || token.playerId !== ownerId));
      }
    }
    const count = Math.min(def.max ?? 1, Math.max(0, (before?.count ?? 0) + by));
    const rest = list.filter((token) => token !== before);
    const base = by > 0 || !before ? { round, ready: payload.tokenReady === true } : before;
    held.set(
      carrier.id,
      count === 0
        ? rest
        : [
            ...rest,
            { id: def.id, playerId: ownerId, ...base, count, hurtRound: before?.hurtRound, combatId: by > 0 ? combatId : before?.combatId },
          ],
    );
  }

  return table.operatives.map((op) => {
    const tokens = (held.get(op.id) ?? []).filter((token) => {
      const def = TOKEN_BY_ID.get(token.id);
      return def && !hasEnded(def, token, op, table);
    });
    if (tokens.length === 0) return op;
    return { ...op, tokens, ...(isUndying({ tokens }) ? { damage: Math.min(op.damage, op.maxWounds - 1), orderState: "engage" as const } : {}) };
  });
}

export interface TokenChange {
  def: TokenDef;
  ownerId: string;
  carrier: Pick<OperativeState, "id" | "customName">;
  /** Quien la pone o la quita. */
  actorId: string;
  by: number;
  ready: boolean;
  combatId?: string;
}

export const tokenEntry = ({ def, ownerId, carrier, actorId, by, ready, combatId }: TokenChange) => ({
  playerId: actorId,
  operativeId: carrier.id,
  kind: "action" as const,
  summary: `${carrier.customName} ${by > 0 ? "gana" : "pierde"} ${Math.abs(by) > 1 ? `${Math.abs(by)} fichas` : "una ficha"} de ${def.name}.`,
  payload: {
    token: def.id,
    tokenBy: ownerId,
    tokenAdd: by,
    ...(by > 0 ? { tokenReady: ready } : {}),
    ...(combatId ? { combatId } : {}),
  },
});

export const tokenHurtEntry = (carrier: Pick<OperativeState, "id" | "playerId" | "customName">, token: OperativeToken, damage: number, after = "") => ({
  playerId: carrier.playerId,
  operativeId: carrier.id,
  kind: "action" as const,
  summary: `${TOKEN_BY_ID.get(token.id)?.name ?? "Ficha"}: ${carrier.customName} sufre ${damage} al activarse${after}.`,
  payload: { token: token.id, tokenBy: token.playerId, tokenHurt: true },
});

/** Le queda por empezar una activación en esta ronda: la que está haciendo no cuenta. */
export const isReadyCarrier = (op: Pick<OperativeState, "id" | "activated">, room: Pick<RoomRecord, "activeOperativeId">): boolean =>
  !hasStarted(op, room);

/** Si la activación que la acaba es la primera que termine desde ahora. Al Frenesí lo acaba también la que está haciendo. */
export const isReadyFor = (def: TokenDef, op: Pick<OperativeState, "id" | "activated">, room: Pick<RoomRecord, "activeOperativeId">): boolean =>
  def.undying ? !op.activated : isReadyCarrier(op, room);

export type HurtExit = "stay" | "roll" | "apl";

/** Con esto o más en 1D6 se apaga. */
export const EXIT_ROLL = 3;

export interface ActivationHurt {
  token: OperativeToken;
  def: TokenDef;
  count: number;
  /** Tira 1D3 por ficha. */
  roll: boolean;
}

export const rollHurt = ({ count, roll }: Pick<ActivationHurt, "count" | "roll">): number =>
  roll ? Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 3)).reduce((sum, die) => sum + die, 0) : count;

/** Daño al activarse que todavía no se ha aplicado en esta ronda. */
export function activationHurt(
  op: Pick<OperativeState, "tokens">,
  { room, loadouts }: Pick<RoomSnapshot, "room" | "loadouts">,
): ActivationHurt[] {
  return (op.tokens ?? []).flatMap((token) => {
    const def = TOKEN_BY_ID.get(token.id);
    if (!def?.hurt || token.hurtRound === room.round) return [];
    const gear = loadouts?.revealed?.[token.playerId]?.equipment ?? [];
    const roll = def.hurt.by === "D3" || Boolean(def.hurt.d3Gear && gear.includes(def.hurt.d3Gear));
    return [{ token, def, count: token.count, roll }];
  });
}
