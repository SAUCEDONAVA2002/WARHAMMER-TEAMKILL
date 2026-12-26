import { useEffect, useMemo, useRef, useState } from "react";
import {
  backend,
  type CreateCombatRollInput,
  type RerollCombatDiceInput,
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
  FactionPloy,
} from "../../types/game";
import type { SheetAction } from "../../data/operativeActions";
import { combatRev, type CombatSide, type MeleeOrder, type TypedDamage } from "../../lib/combatStages";
import type { VantageCover } from "../../lib/kt24Rules";
import type { PendingUse } from "../../lib/autoEffects";
import { PLOY_NEEDS, PLOY_OPTIONS } from "../../data/autoEffects";
import { diceModeEntry } from "../../lib/diceMode";
import { effectEntry, usedInRound, type EffectUse } from "../../lib/effectUses";
import { armedTemplate } from "../../lib/armament";
import { withGear } from "../../lib/gear";
import { ployPrice, ployQuestions, type PloyPayer, type PloyPrice } from "../../lib/ployCost";
import { grenadesOf, withGrenades, type GrenadeState } from "../../lib/grenades";
import { killTallies, withKillOp } from "../../lib/killOp";
import { withUpgrades, type Loadout } from "../../lib/loadout";
import { useMiniPhotos, withMiniPhotos } from "../../lib/miniPhotos";
import {
  actionCost,
  actionEntry,
  actionUndoEntry,
  lastUse,
  sheetActions,
  withPendingUses,
  type ActionUse,
} from "../../lib/operativeActions";
import { hasSkillAtArms, skillEntry, withSkillAtArms, type SkillAtArmsId } from "../../lib/skillAtArms";
import {
  activationHurt,
  isReadyFor,
  rollHurt,
  tokenEntry,
  tokenHurtEntry,
  tokensFor,
  type ActivationHurt,
  type HurtExit,
  EXIT_ROLL,
} from "../../lib/tokens";
import { TOKEN_BY_ID, type TokenDef } from "../../data/tokens";
import type { Soak } from "../../lib/combatTokens";
import { passEntry, passesInRow, ployEntry } from "../../lib/strategyPhase";
import { deriveDeployment } from "../entry/deploymentState";
import { deriveInitiative } from "../entry/initiativeState";
import { actionErrorText, clamp, isStanding, MAX_VP_TOTAL, nextToPlay, resolveTemplate, teamOf, turnOrder } from "./boardUtils";

const STUNNED = TOKEN_BY_ID.get("stunned");
const MAX_CP = 20;
const MAX_AP_SPENT = 6;

type OperativeChange = Pick<
  UpdateOperativeInput,
  "damage" | "activated" | "reacted" | "orderState" | "aplModifier" | "apSpent"
>;
type ScoreChange = Pick<UpdatePlayerScoreInput, "victoryPoints" | "commandPoints" | "automatic"> & {
  vpBreakdown?: VpBreakdown;
};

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

interface PendingUses {
  added: ActionUse[];
  undone: ActionUse[];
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
  const photoVersion = useMiniPhotos();
  const ownFactionId = snapshot.players.find((p) => p.id === currentPlayerId && !p.isSpectator)?.factionId;
  const operatives = useMemo(
    () => (ownFactionId ? withMiniPhotos(optimisticOps.merged, currentPlayerId, ownFactionId) : optimisticOps.merged),
    [optimisticOps.merged, currentPlayerId, ownFactionId, photoVersion],
  );
  const [pendingUses, setPendingUses] = useState<PendingUses>({ added: [], undone: [] });
  const savedUseIds = useRef(new Map<string, string>());
  const actionUses = withPendingUses(snapshot.actionUses ?? [], pendingUses.added, pendingUses.undone);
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

  const skillOf = (playerId: string): SkillAtArmsId | null =>
    hasSkillAtArms(playersById[playerId]?.factionId) ? (snapshot.skillsAtArms?.[playerId] ?? null) : null;

  const grenadesFor = (op: OperativeState): GrenadeState[] => grenadesOf({ ...snapshot, players, operatives }, op.id);

  const loadoutOf = (playerId: string): Loadout | null => snapshot.loadouts?.revealed?.[playerId] ?? null;

  const templateOf = (op: OperativeState): OperativeTemplate => {
    const owner = playersById[op.playerId];
    const sheet = resolveTemplate(op, owner ? factionsById[owner.factionId] : undefined);
    const template = owner ? armedTemplate(sheet, owner.factionId, op, snapshot.armament?.[owner.id]) : sheet;
    if (!owner) return withSkillAtArms(template, skillOf(op.playerId));
    const used = usedInRound(snapshot.effectUses ?? [], owner.id, room.round);
    const loadout = loadoutOf(owner.id);
    const geared = withGear(withUpgrades(template, owner.factionId, loadout), loadout?.equipment ?? [], used);
    return withSkillAtArms(withGrenades(geared, owner.factionId, grenadesFor(op)), skillOf(op.playerId));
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
  const enqueue = (action: () => Promise<RoomSnapshot | null>, settle: () => void) => {
    setError(null);
    writeChain.current = writeChain.current.then(async () => {
      try {
        const next = await action();
        if (next) onSnapshotChange(next);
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

  const spendAction = (op: OperativeState, action: SheetAction) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    const key = `${op.id}:${Date.now()}`;
    const cost = actionCost(action, op);
    const use: ActionUse = {
      logId: key,
      key,
      operativeId: op.id,
      actionId: action.id,
      name: action.name,
      cost,
      round: room.round,
    };
    optimisticOps.start(op.id, { apSpent: clamp(op.apSpent + cost, 0, MAX_AP_SPENT) });
    setPendingUses((prev) => ({ ...prev, added: [...prev.added, use] }));
    enqueue(
      async () => {
        const next = await backend.logAction(room.code, actionEntry(op, action, key));
        const saved = next.actionUses?.find((item) => item.key === key);
        if (saved) savedUseIds.current.set(key, saved.logId);
        return next;
      },
      () => {
        optimisticOps.settle(op.id);
        setPendingUses((prev) => ({ ...prev, added: prev.added.filter((item) => item !== use) }));
      },
    );
  };

  const correctAction = (op: OperativeState, use: ActionUse) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    optimisticOps.start(op.id, { apSpent: clamp(op.apSpent - use.cost, 0, MAX_AP_SPENT) });
    setPendingUses((prev) => ({ ...prev, undone: [...prev.undone, use] }));
    enqueue(
      async () => {
        const isUnsaved = use.logId === use.key;
        const logId = isUnsaved ? savedUseIds.current.get(use.logId) : use.logId;
        // Si la acción no llegó a guardarse, no hay nada que devolver.
        return logId ? backend.logAction(room.code, actionUndoEntry(op, { ...use, logId })) : null;
      },
      () => {
        optimisticOps.settle(op.id);
        setPendingUses((prev) => ({ ...prev, undone: prev.undone.filter((item) => item !== use) }));
      },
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

  const createCombat = async (combat: CreateCombatRollInput, uses: readonly PendingUse[] = []): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      await writeChain.current;
      let next = await backend.createCombatRoll(room.code, combat);
      onSnapshotChange(next);
      const combatId = next.activeCombat?.id;
      for (const use of uses) {
        const { ploys } = factionsById[playersById[use.playerId]?.factionId ?? ""] ?? {};
        const ploy = ploys?.find((item) => item.id === use.ploy);
        if (ploy && current) {
          const { operativeId, cost, free } = use;
          adjustCp(-cost);
          const entry = ployEntry(current.id, room.round, current.displayName, ploy, { operativeId, cost, free });
          next = await backend.logAction(room.code, entry);
        } else {
          const owner = playersById[use.playerId]?.displayName ?? "";
          next = await backend.logAction(room.code, effectEntry(use, owner, combatId));
        }
        onSnapshotChange(next);
      }
    } finally {
      setBusy(false);
    }
  };

  // Un segundo toque antes de que la pantalla cambie no debe gastar otro PM.
  const inCombatStep = useRef(false);
  const combatStep = async (action: () => Promise<RoomSnapshot>): Promise<boolean> => {
    if (inCombatStep.current) return false;
    inCombatStep.current = true;
    const done = await run(action);
    inCombatStep.current = false;
    return done;
  };

  const rerollCombat = (combat: CombatRollState, step: Omit<RerollCombatDiceInput, "playerId">) =>
    combatStep(() => backend.rerollCombatDice(room.code, combat.id, { playerId: currentPlayerId, ...step }));

  const keepCombat = (combat: CombatRollState, side: CombatSide) =>
    combatStep(() => backend.keepCombatDice(room.code, combat.id, { playerId: currentPlayerId, side }));

  const chooseCover = (combat: CombatRollState, cover: VantageCover) =>
    combatStep(() =>
      backend.keepCombatDice(room.code, combat.id, { playerId: currentPlayerId, side: "defender", cover }),
    );

  const chooseMelee = (combat: CombatRollState, order: MeleeOrder) =>
    combatStep(() =>
      backend.chooseMeleeDie(room.code, combat.id, { playerId: currentPlayerId, rev: combatRev(combat), order }),
    );

  const rollInApp = (combat: CombatRollState) =>
    combatStep(() => backend.rollCombatInApp(room.code, combat.id, currentPlayerId));

  const discardCombat = (combat: CombatRollState) =>
    combatStep(() => backend.discardCombatRoll(room.code, combat.id, currentPlayerId));

  const resolveCombat = (combat: CombatRollState, typed?: TypedDamage) =>
    combatStep(() => backend.resolveCombatRoll(room.code, combat.id, { playerId: currentPlayerId, typed }));

  const changeToken = (op: OperativeState, def: TokenDef, ownerId: string, by: number) =>
    run(() =>
      backend.logAction(
        room.code,
        tokenEntry({ def, ownerId, carrier: op, actorId: currentPlayerId, by, ready: isReadyFor(def, op, room) }),
      ),
    );

  const applyActivationHurt = (op: OperativeState, { token, def, ...hurt }: ActivationHurt, exit?: HurtExit) => {
    if (busy || op.playerId !== currentPlayerId) return;
    const damage = rollHurt(hurt);
    setDamage(op, op.damage + damage);
    const falls = op.damage + damage >= op.maxWounds;
    const die = exit === "roll" && !falls ? 1 + Math.floor(Math.random() * 6) : null;
    const leaves = !falls && (exit === "apl" || (die !== null && die >= EXIT_ROLL));
    const after = die === null ? "" : `, saca ${die} y ${leaves ? "la apaga" : "la conserva"}`;
    const own = { carrier: op, actorId: currentPlayerId, ready: true };
    const entries = [
      tokenHurtEntry(op, token, damage, after),
      ...(leaves ? [tokenEntry({ ...own, def, ownerId: token.playerId, by: -token.count })] : []),
      ...(leaves && exit === "apl" && STUNNED ? [tokenEntry({ ...own, def: STUNNED, ownerId: currentPlayerId, by: 1 })] : []),
    ];
    void run(async () => {
      let next = snapshot;
      for (const entry of entries) next = await backend.logAction(room.code, entry);
      return next;
    });
  };

  /** Gasta la ficha y devuelve heridas de lo que acaba de recibir. */
  const soakDamage = (op: OperativeState, { def, damage, most }: Soak, before: number): number => {
    const ignored = Math.min(most, 1 + Math.floor(Math.random() * 6));
    const left = Math.max(0, before - (damage - ignored));
    writeOperative(op, { damage: op.maxWounds - left, orderState: "engage" });
    void run(() =>
      backend.logAction(room.code, tokenEntry({ def, ownerId: op.playerId, carrier: op, actorId: currentPlayerId, by: -1, ready: false })),
    );
    return ignored;
  };

  const deploying = deriveDeployment(snapshot) !== null;
  const initiativePending = deploying || deriveInitiative(snapshot).stage !== "done";

  const effectUses: readonly EffectUse[] = snapshot.effectUses ?? [];
  const usedPloys = usedInRound(effectUses, currentPlayerId, room.round);

  const payer: PloyPayer = {
    factionId: current?.factionId ?? "",
    loadout: loadoutOf(currentPlayerId),
    team: opsByPlayer[currentPlayerId] ?? [],
    uses: effectUses.filter((use) => use.playerId === currentPlayerId),
    round: room.round,
  };
  const ployPriceOf = (ploy: FactionPloy, choice?: string): PloyPrice => ployPrice(ploy, payer, { choice });
  const ployQuestionsOf = (ploy: FactionPloy) => ployQuestions(ploy, payer);

  const isPloyOpen = (ploy: FactionPloy): boolean => {
    const needed = PLOY_NEEDS[ploy.id];
    return !usedPloys.has(ploy.id) && (!needed || usedPloys.has(needed));
  };

  /** Le llegan los PM con alguna de sus opciones. */
  const canUsePloy = (ploy: FactionPloy): boolean => {
    const prices = [undefined, ...(PLOY_OPTIONS[ploy.id] ?? []).map(({ id }) => id)].map((choice) => ployPriceOf(ploy, choice).cost);
    return isPloyOpen(ploy) && (current?.commandPoints ?? 0) >= Math.min(...prices);
  };

  // Un segundo toque antes de que llegue el registro no debe cobrar el ardid otra vez.
  const inPloy = useRef(false);
  const usePloy = async (ploy: FactionPloy, choiceId?: string, waived?: PloyPrice["free"]) => {
    const { cost, free } = waived ? { cost: 0, free: waived } : ployPriceOf(ploy, choiceId);
    if (!current || !isPloyOpen(ploy) || current.commandPoints < cost || inPloy.current) return;
    inPloy.current = true;
    const choice = PLOY_OPTIONS[ploy.id]?.find((option) => option.id === choiceId);
    adjustCp(-cost);
    const done = await run(() =>
      backend.logAction(room.code, ployEntry(current.id, room.round, current.displayName, ploy, { choice, cost, free })),
    );
    inPloy.current = false;
    if (done && ploy.kind === "strategy" && room.phase === "strategy" && isMyTurn && nextPlayer) {
      await updateRoom({ activePlayerId: nextPlayer.id });
    }
  };

  const canChooseSkill =
    canEdit &&
    isMyTurn &&
    !initiativePending &&
    room.phase === "strategy" &&
    hasSkillAtArms(current?.factionId) &&
    skillOf(currentPlayerId) === null;

  const chooseSkill = async (skill: SkillAtArmsId) => {
    if (!current || !canChooseSkill || busy) return;
    const done = await run(() =>
      backend.logAction(room.code, skillEntry(current.id, room.round, current.displayName, skill)),
    );
    if (done && nextPlayer) await updateRoom({ activePlayerId: nextPlayer.id });
  };

  const passStrategy = async () => {
    if (!current || !canEdit) return;
    const entry = passEntry(current.id, room.round, current.displayName);
    let passes = 0;
    const done = await run(async () => {
      const next = await backend.logAction(room.code, entry);
      passes = passesInRow(next.logs, room.round);
      return next;
    });
    if (!done) return;
    if (passes < order.length) {
      const next = order[(turnIndex + 1) % order.length];
      if (next) await updateRoom({ activePlayerId: next.id });
      return;
    }
    const starterId = deriveInitiative(snapshot).starterId ?? room.initiativePlayerId ?? current.id;
    await updateRoom({ phase: "firefight", activePlayerId: starterId });
  };

  return {
    ...derived,
    loadoutOf,
    initiativePending,
    deploying,
    usedPloys,
    ployPriceOf,
    ployQuestionsOf,
    isPloyOpen,
    canUsePloy,
    usePloy,
    effectUsesOf: (playerId: string) => effectUses.filter((use) => use.playerId === playerId),
    passStrategy,
    skillOf,
    canChooseSkill,
    chooseSkill,
    room,
    players,
    operatives,
    kills,
    combat: activeCombat,
    canEdit,
    isMyTurn,
    nextPlayer,
    busy,
    error,
    clearError: () => setError(null),
    // Solo se ofrece si el último cambio de la sala es tuyo.
    undoEntry: canEdit && lastUndo?.playerId === currentPlayerId ? lastUndo : null,
    templateOf,
    grenadesOf: grenadesFor,
    enemiesOf,
    opsOf: (playerId: string) => opsByPlayer[playerId] ?? [],
    tokensFor: (op: OperativeState): TokenDef[] => (current ? tokensFor(current, op) : []),
    changeToken,
    activationHurtOf: (op: OperativeState) => activationHurt(op, snapshot),
    applyActivationHurt,
    soakDamage,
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
    actionsOf: (op: OperativeState) =>
      sheetActions({
        op,
        template: templateOf(op),
        factionId: playersById[op.playerId]?.factionId,
        uses: actionUses,
        round: room.round,
        grenades: grenadesFor(op),
      }),
    lastActionOf: (op: OperativeState) => lastUse(actionUses, op.id, room.round),
    spendAction,
    correctAction,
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
    setPhysicalDice: (physical: boolean) => {
      if (canEdit && current?.isHost) {
        void run(() => backend.logAction(room.code, diceModeEntry(currentPlayerId, physical)));
      }
    },
    advanceRound: () => run(() => backend.advanceRound(room.code, currentPlayerId)),
    finishMatch: () => updateRoom({ status: "finished" }),
    rematch: (skipVs: boolean) => run(() => backend.rematchRoom(room.code, currentPlayerId, { skipVs })),
    undo: () => run(() => backend.undoLastChange(room.code, currentPlayerId)),
    createCombat,
    rerollCombat,
    keepCombat,
    chooseCover,
    chooseMelee,
    rollInApp,
    discardCombat,
    resolveCombat,
  };
}

export type BoardState = ReturnType<typeof useBoardState>;
