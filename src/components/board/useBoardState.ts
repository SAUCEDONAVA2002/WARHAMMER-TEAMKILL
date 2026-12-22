import { useEffect, useMemo, useRef, useState } from "react";
import {
  backend,
  type UpdateOperativeInput,
  type UpdatePlayerScoreInput,
  type UpdateRoomInput,
} from "../../lib/backend";
import type {
  CombatRollState,
  FactionData,
  OperativeState,
  OperativeTemplate,
  PlayerRecord,
  RoomSnapshot,
  VpBreakdown,
} from "../../types/game";
import { diceModeEntry } from "../../lib/diceMode";
import { killTallies, withKillOp } from "../../lib/killOp";
import { actionErrorText, clamp, isStanding, MAX_VP_TOTAL, nextToPlay, resolveTemplate, teamOf, turnOrder } from "./boardUtils";
import { resolveMeleeFromDice } from "./combat/meleeResolution";

const MAX_CP = 20;

type OperativeChange = Pick<
  UpdateOperativeInput,
  "damage" | "activated" | "reacted" | "orderState" | "aplModifier"
>;
type ScoreChange = Pick<UpdatePlayerScoreInput, "victoryPoints" | "commandPoints" | "automatic"> & {
  vpBreakdown?: VpBreakdown;
};
export type NewCombat = Omit<CombatRollState, "id" | "roomId" | "createdAt">;

export const VP_CATEGORIES = [
  { key: "critOp", label: "Crítica", max: 6 },
  { key: "tacOp", label: "Táctica", max: 6 },
  { key: "killOp", label: "Bajas", max: 6, automatic: true },
  { key: "primaryOp", label: "Primaria", max: 3 },
] as const satisfies ReadonlyArray<{
  key: keyof VpBreakdown;
  label: string;
  max: number;
  automatic?: boolean;
}>;

function sumVp({ critOp, tacOp, killOp, primaryOp }: VpBreakdown): number {
  return critOp + tacOp + killOp + primaryOp;
}

function errorText(err: unknown): string {
  return actionErrorText(err, "No se guardó el cambio. Revisa la conexión y repítelo.");
}

/** Cambios propios que ya se ven en pantalla y todavía se están guardando. */
function useOptimistic<T extends { id: string }>(items: T[]) {
  const [pending, setPending] = useState<Record<string, Partial<T>>>({});
  const inFlight = useRef<Record<string, number>>({});
  const merged = useMemo(
    () => items.map((item) => (pending[item.id] ? { ...item, ...pending[item.id] } : item)),
    [items, pending],
  );
  const start = (id: string, change: Partial<T>) => {
    setPending((prev) => ({ ...prev, [id]: { ...prev[id], ...change } }));
    inFlight.current[id] = (inFlight.current[id] ?? 0) + 1;
  };
  const settle = (id: string) => {
    inFlight.current[id] = (inFlight.current[id] ?? 1) - 1;
    if (inFlight.current[id] > 0) return;
    setPending(({ [id]: _saved, ...rest }) => rest as Record<string, Partial<T>>);
  };
  return { merged, start, settle };
}

interface BoardStateInput {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  factionsById: Record<string, FactionData>;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
}

export function useBoardState({
  snapshot,
  currentPlayerId,
  factionsById,
  onSnapshotChange,
}: BoardStateInput) {
  const { room, activeCombat, lastUndo } = snapshot;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const writeChain = useRef<Promise<void>>(Promise.resolve());

  const optimisticOps = useOptimistic(snapshot.operatives);
  const optimisticPlayers = useOptimistic(snapshot.players);
  const operatives = optimisticOps.merged;
  const stored = optimisticPlayers.merged;

  const kills = useMemo(
    () =>
      killTallies(stored, operatives, {
        sideOf: (p) => (room.teamFormat === "2v2" ? teamOf(p) : p.id),
        finished: room.status === "finished",
      }),
    [stored, operatives, room.teamFormat, room.status],
  );
  const players = useMemo(() => stored.map((p) => withKillOp(p, kills[p.id])), [stored, kills]);

  const derived = useMemo(() => {
    const playersById: Record<string, PlayerRecord> = Object.fromEntries(players.map((p) => [p.id, p]));
    const opsByPlayer: Record<string, OperativeState[]> = {};
    for (const op of operatives) (opsByPlayer[op.playerId] ??= []).push(op);
    for (const list of Object.values(opsByPlayer)) {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
    }
    const activePlayers = players.filter((p) => !p.isSpectator).sort((a, b) => a.teamSlot - b.teamSlot);
    const current = playersById[currentPlayerId] ?? null;
    const isSpectator = current?.isSpectator ?? true;
    const viewPlayer = isSpectator ? (activePlayers[0] ?? null) : current;
    const standing = operatives.filter(isStanding);
    return {
      playersById,
      opsByPlayer,
      activePlayers,
      current,
      isSpectator,
      viewPlayer,
      rivals: activePlayers.filter((p) => p.id !== viewPlayer?.id),
      allActivated: standing.length > 0 && standing.every((op) => op.activated),
    };
  }, [players, operatives, currentPlayerId]);

  const { playersById, opsByPlayer, activePlayers, current, isSpectator } = derived;
  const canEdit = !isSpectator && room.status !== "finished";
  const isMyTurn = !isSpectator && room.activePlayerId === currentPlayerId;

  const order = turnOrder(activePlayers, room.teamFormat);
  const turnIndex = order.findIndex((p) => p.id === room.activePlayerId);
  const nextPlayer =
    order.length < 2
      ? null
      : (nextToPlay(order, room.activePlayerId, operatives) ?? order[(turnIndex + 1) % order.length] ?? null);

  const templateOf = (op: OperativeState): OperativeTemplate => {
    const owner = playersById[op.playerId];
    return resolveTemplate(op, owner ? factionsById[owner.factionId] : undefined);
  };

  const enemiesOf = (playerId: string): OperativeState[] => {
    const owner = playersById[playerId];
    return operatives.filter((op) => {
      const opOwner = playersById[op.playerId];
      if (!opOwner || opOwner.isSpectator || op.playerId === playerId) return false;
      return room.teamFormat !== "2v2" || !owner || teamOf(opOwner) !== teamOf(owner);
    });
  };

  const run = async (action: () => Promise<RoomSnapshot>): Promise<boolean> => {
    setError(null);
    setBusy(true);
    try {
      await writeChain.current;
      onSnapshotChange(await action());
      return true;
    } catch (err: unknown) {
      setError(errorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  // En fila: dos toques seguidos no deben pisarse.
  const enqueue = (action: () => Promise<RoomSnapshot>, settle: () => void) => {
    setError(null);
    writeChain.current = writeChain.current.then(async () => {
      try {
        onSnapshotChange(await action());
      } catch (err: unknown) {
        setError(errorText(err));
      } finally {
        settle();
      }
    });
  };

  const writeOperative = (op: OperativeState, change: OperativeChange) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    optimisticOps.start(op.id, change);
    enqueue(
      () => backend.updateOperative(room.code, op.id, { actorPlayerId: currentPlayerId, ...change }),
      () => optimisticOps.settle(op.id),
    );
  };

  const writeScore = (change: ScoreChange) => {
    if (isSpectator || !current || (!canEdit && !change.automatic)) return;
    const { automatic: _automatic, ...shown } = change;
    optimisticPlayers.start(current.id, shown);
    enqueue(
      () => backend.updatePlayerScore(room.code, current.id, change),
      () => optimisticPlayers.settle(current.id),
    );
  };

  const setDamage = (op: OperativeState, damage: number) => {
    const next = clamp(damage, 0, op.maxWounds);
    if (next !== op.damage) writeOperative(op, { damage: next });
  };

  const setVp = (value: number) => {
    if (!current) return;
    const next = clamp(value, current.vpBreakdown.killOp, MAX_VP_TOTAL);
    if (next !== current.victoryPoints) writeScore({ victoryPoints: next, vpBreakdown: current.vpBreakdown });
  };

  const adjustVpCategory = (key: keyof VpBreakdown, delta: number) => {
    if (!current) return;
    const category = VP_CATEGORIES.find((c) => c.key === key);
    if (!category) return;
    const value = current.vpBreakdown[key];
    const rest = sumVp(current.vpBreakdown) - value;
    const next = clamp(value + delta, 0, Math.min(category.max, Math.max(0, MAX_VP_TOTAL - rest)));
    if (next !== value) {
      writeScore({
        victoryPoints: rest + next,
        vpBreakdown: { ...current.vpBreakdown, [key]: next },
      });
    }
  };

  const adjustCp = (delta: number) => {
    if (!current) return;
    const next = clamp(current.commandPoints + delta, 0, MAX_CP);
    if (next !== current.commandPoints) writeScore({ commandPoints: next });
  };

  // El total sale del estado de los agentes; se guarda para el historial y los demás teléfonos.
  const savedKillOp = snapshot.players.find((p) => p.id === currentPlayerId)?.vpBreakdown.killOp;
  const killOp = current?.vpBreakdown.killOp;
  const inBattle = room.status === "playing" || room.status === "finished";
  useEffect(() => {
    if (!inBattle || !current || killOp === savedKillOp) return;
    writeScore({ victoryPoints: current.victoryPoints, vpBreakdown: current.vpBreakdown, automatic: true });
    // Solo reacciona al cambio de bajas; el resto se lee en ese instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [killOp, savedKillOp, inBattle]);

  const log = (summary: string, operativeId?: string, apCost?: number) =>
    run(() =>
      backend.logAction(room.code, { playerId: currentPlayerId, operativeId, kind: "action", summary, apCost }),
    );

  const updateRoom = (change: Omit<UpdateRoomInput, "actorPlayerId">) =>
    run(() => backend.updateRoom(room.code, { actorPlayerId: currentPlayerId, ...change }));

  const createCombat = async (combat: NewCombat): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      const created = await backend.createCombatRoll(room.code, {
        mode: combat.mode,
        attackerPlayerId: combat.attackerPlayerId,
        defenderPlayerId: combat.defenderPlayerId,
        attackerOperativeId: combat.attackerOperativeId,
        defenderOperativeId: combat.defenderOperativeId,
        weaponName: combat.weaponName,
        weaponRules: combat.weaponRules,
        attacks: Math.max(1, combat.attackDice.length),
        hitThreshold: combat.hitThreshold,
        critThreshold: combat.critThreshold,
        saveThreshold: combat.saveThreshold,
        dmgNormal: combat.dmgNormal,
        dmgCrit: combat.dmgCrit,
        piercing: combat.piercing,
        inCover: combat.inCover,
        obscured: combat.obscured,
      });
      onSnapshotChange(
        created.activeCombat
          ? await backend.rollCombatDefense(room.code, created.activeCombat.id, {
              playerId: combat.defenderPlayerId,
              defenderAttacks: Math.max(1, combat.defenseDice.length),
              defenderHitThreshold: combat.saveThreshold,
            })
          : created,
      );
    } finally {
      setBusy(false);
    }
  };

  const combat = useMemo<CombatRollState | null>(() => {
    if (!activeCombat || activeCombat.mode !== "fight" || activeCombat.status === "resolved") {
      return activeCombat;
    }
    const attacker = operatives.find((o) => o.id === activeCombat.attackerOperativeId);
    const defender = operatives.find((o) => o.id === activeCombat.defenderOperativeId);
    const templateFor = (op: OperativeState | undefined) => {
      const owner = op ? playersById[op.playerId] : undefined;
      return op ? resolveTemplate(op, owner ? factionsById[owner.factionId] : undefined) : undefined;
    };
    const melee = resolveMeleeFromDice(
      activeCombat,
      { op: attacker, template: templateFor(attacker) },
      { op: defender, template: templateFor(defender) },
    );
    return {
      ...activeCombat,
      meleePairs: melee.meleePairs,
      resolvedDamage: melee.resolvedDamage,
      hasCriticalBanner: melee.hasCriticalBanner,
    };
  }, [activeCombat, operatives, playersById, factionsById]);

  const resolveCombat = (resolved: CombatRollState) =>
    run(() =>
      backend.resolveCombatRoll(room.code, resolved.id, {
        playerId: currentPlayerId,
        resolvedDamage: resolved.resolvedDamage,
        ...(resolved.mode === "fight"
          ? { meleePairs: resolved.meleePairs, hasCriticalBanner: resolved.hasCriticalBanner }
          : {}),
      }),
    );

  return {
    ...derived,
    room,
    players,
    operatives,
    kills,
    combat,
    canEdit,
    isMyTurn,
    nextPlayer,
    busy,
    error,
    clearError: () => setError(null),
    // Solo se ofrece si el último cambio de la sala es tuyo.
    undoEntry: canEdit && lastUndo?.playerId === currentPlayerId ? lastUndo : null,
    templateOf,
    enemiesOf,
    opsOf: (playerId: string) => opsByPlayer[playerId] ?? [],
    setDamage,
    markPlayed: (op: OperativeState, orderState: OperativeState["orderState"]) => {
      writeOperative(op, { activated: true, orderState });
      const next = nextToPlay(order, room.activePlayerId, operatives);
      if (isMyTurn && canEdit && next) void updateRoom({ activePlayerId: next.id });
    },
    unmarkPlayed: (op: OperativeState) => writeOperative(op, { activated: false }),
    toggleReaction: (op: OperativeState) => writeOperative(op, { reacted: !op.reacted }),
    setOrder: (op: OperativeState, order: OperativeState["orderState"]) => {
      if (order !== op.orderState) writeOperative(op, { orderState: order });
    },
    adjustApl: (op: OperativeState, delta: number) => {
      const next = clamp(op.aplModifier + delta, -1, 1);
      if (next !== op.aplModifier) writeOperative(op, { aplModifier: next });
    },
    spendAction: (op: OperativeState, name: string, apCost: number) =>
      log(`${op.customName}: ${name} (${apCost} PA).`, op.id, apCost),
    rename: (op: OperativeState, name: string) => {
      const next = name.trim().slice(0, 60);
      if (!next || next === op.customName) return;
      void run(() =>
        backend.updateOperative(room.code, op.id, { actorPlayerId: currentPlayerId, customName: next }),
      );
    },
    toggleActive: (op: OperativeState) =>
      updateRoom({
        activePlayerId: currentPlayerId,
        activeOperativeId: room.activeOperativeId === op.id ? null : op.id,
      }),
    setVp,
    adjustVpCategory,
    adjustCp,
    log,
    passTurn: () => {
      const target = nextPlayer ?? activePlayers[0];
      if (canEdit && target) void updateRoom({ activePlayerId: target.id });
    },
    giveTurn: (playerId: string) => {
      if (canEdit && playerId !== room.activePlayerId) void updateRoom({ activePlayerId: playerId });
    },
    setPhase: (phase: typeof room.phase) => {
      if (canEdit && phase !== room.phase) void updateRoom({ phase });
    },
    physicalDice: snapshot.physicalDice === true,
    setPhysicalDice: (physical: boolean) =>
      run(() => backend.logAction(room.code, diceModeEntry(currentPlayerId, physical))),
    advanceRound: () => run(() => backend.advanceRound(room.code, currentPlayerId)),
    finishMatch: () => updateRoom({ status: "finished" }),
    rematch: (skipVs: boolean) => run(() => backend.rematchRoom(room.code, currentPlayerId, { skipVs })),
    undo: () => run(() => backend.undoLastChange(room.code, currentPlayerId)),
    createCombat,
    resolveCombat,
  };
}

export type BoardState = ReturnType<typeof useBoardState>;
