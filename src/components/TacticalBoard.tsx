import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Crosshair,
  Dices,
  Eye,
  Flag,
  HeartPulse,
  History,
  Link2,
  LogOut,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import {
  CORE_ACTIONS,
  QUICK_RULES_SECTIONS,
  QUICK_RULES_SHEET_URL,
} from "../data/glossary";
import {
  backend,
  type ConnectionState,
} from "../lib/backend";
import {
  canCounteract,
  getRemainingWounds,
  isIncapacitated,
  isWounded,
  resolveMeleeCombat,
} from "../lib/kt24Rules";
import type {
  ActionLogEntry,
  BroadcastFxEvent,
  CombatRollState,
  FactionData,
  OperativeState,
  OperativeTemplate,
  PlayerRecord,
  RoomSnapshot,
  VpBreakdown,
  WeaponProfile,
} from "../types/game";
import { CombatModal } from "./CombatModal";
import { OperativeCard } from "./OperativeCard";
import type { ClashAgentsInfo } from "./VsHyperFrames";
import {
  WarhammerDice3D,
  type InitiativeDiceEntry,
} from "./WarhammerDice3D";

export interface TacticalBoardProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  factionsById: Record<string, FactionData>;
  connectionState: ConnectionState;
  latestFxEvent: BroadcastFxEvent | null;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onOpenLibrary: (initialFactionId?: string | null) => void;
  onOpenHistory: (initialTab?: "history" | "rules") => void;
  onOpenVs: () => void;
  onTriggerClash: (clash: ClashAgentsInfo) => void;
  onLeaveRoom: () => void;
}

type MainTab = "command" | "rivals" | "logs";

const MAX_VP_TOTAL = 21;
const DEFAULT_SOFT_TIMER_SECONDS = 90;

const LOG_KIND_META: Record<
  ActionLogEntry["kind"],
  { label: string; colorClass: string }
> = {
  damage: { label: "Daño", colorClass: "text-[var(--danger-text)] border-[var(--danger)]" },
  heal: { label: "Curación", colorClass: "text-[var(--life)] border-[var(--heal)]" },
  incapacitated: { label: "Eliminado", colorClass: "text-[var(--danger-text)] border-[var(--danger)]" },
  vp: { label: "VP", colorClass: "text-[var(--amber)] border-[var(--amber)]" },
  cp: { label: "PM", colorClass: "text-[var(--accent-text)] border-[var(--accent)]" },
  round: { label: "Ronda", colorClass: "text-[var(--amber)] border-[var(--border)]" },
  action: { label: "Acción", colorClass: "text-[var(--text)] border-[var(--border)]" },
  combat: { label: "Combate", colorClass: "text-[var(--accent-text)] border-[var(--accent)]" },
  initiative: { label: "Iniciativa", colorClass: "text-[var(--amber)] border-[var(--amber)]" },
  reaction: { label: "Reacción", colorClass: "text-[var(--life)] border-[var(--life)]" },
  system: { label: "Sistema", colorClass: "text-[var(--dim)] border-[var(--border)]" },
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "KT"
  );
}

function buildFallbackTemplate(op: OperativeState): OperativeTemplate {
  return {
    id: op.templateId,
    name: op.customName,
    codename: op.customName,
    role: op.role,
    apl: op.baseApl,
    mov: 6,
    save: 3,
    wounds: op.maxWounds,
    baseMm: 32,
    portraitUrl: op.portraitUrl,
    weapons: [],
    rules: [],
    keywords: [op.role],
  };
}

function resolveTemplateForOperative(
  op: OperativeState,
  faction?: FactionData,
): OperativeTemplate {
  if (!faction || faction.operatives.length === 0) {
    return buildFallbackTemplate(op);
  }
  return (
    faction.operatives.find((tpl) => tpl.id === op.templateId) ??
    faction.operatives[0] ??
    buildFallbackTemplate(op)
  );
}

function playTurnChime(): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [660, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.13);
      gain.gain.setValueAtTime(0.001, now + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.13 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.2);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Web Audio may be blocked prior to user interaction.
  }
}

function FactionMiniBadge({
  faction,
  fallbackLabel,
}: {
  faction?: FactionData;
  fallbackLabel: string;
}) {
  if (!faction?.iconSvg) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--accent-text)]"
      >
        <Shield className="h-3.5 w-3.5" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={faction.name ?? fallbackLabel}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] p-1 text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full"
      dangerouslySetInnerHTML={{ __html: faction.iconSvg }}
    />
  );
}

export function TacticalBoard({
  snapshot,
  currentPlayerId,
  factionsById,
  connectionState,
  latestFxEvent,
  onSnapshotChange,
  onOpenLibrary,
  onOpenHistory,
  onOpenVs,
  onTriggerClash,
  onLeaveRoom,
}: TacticalBoardProps) {
  const { room, players, operatives, logs, activeCombat, lastUndo, rulesVersion } =
    snapshot;

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isSpectator)
        .slice()
        .sort((a, b) => a.teamSlot - b.teamSlot),
    [players],
  );

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === currentPlayerId) ?? null,
    [players, currentPlayerId],
  );

  const isSpectator = currentPlayer?.isSpectator ?? true;
  const isHost = Boolean(currentPlayer?.isHost);
  const canEdit = !isSpectator && room.status !== "finished";

  const rivals = useMemo(
    () => activePlayers.filter((p) => p.id !== currentPlayerId),
    [activePlayers, currentPlayerId],
  );

  const [activeTab, setActiveTab] = useState<MainTab>("command");
  const [selectedRivalId, setSelectedRivalId] = useState<string>(
    rivals[0]?.id ?? "",
  );
  const [busyAction, setBusyAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<"code" | "link" | null>(null);

  const [initiativeModalOpen, setInitiativeModalOpen] = useState(false);
  const [initiativeRollKey, setInitiativeRollKey] = useState(0);

  const [combatModalOpen, setCombatModalOpen] = useState(false);
  const [combatAttackerId, setCombatAttackerId] = useState<string | null>(null);
  const [combatWeaponId, setCombatWeaponId] = useState<string | null>(null);
  const [meleeOverride, setMeleeOverride] = useState<{
    combatId: string;
    meleePairs: NonNullable<CombatRollState["meleePairs"]>;
    resolvedDamage: number;
    hasCriticalBanner: "attack" | "defense" | null;
  } | null>(null);

  const [showRulesSheetLightbox, setShowRulesSheetLightbox] = useState(false);
  const [showOwnPloys, setShowOwnPloys] = useState(false);
  const [expandedVpPlayerId, setExpandedVpPlayerId] = useState<string | null>(
    null,
  );
  const [vpDraftByPlayer, setVpDraftByPlayer] = useState<Record<string, string>>(
    {},
  );
  const [customLogText, setCustomLogText] = useState("");
  const [logKindFilter, setLogKindFilter] = useState<"all" | ActionLogEntry["kind"]>(
    "all",
  );
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const [turnFlashActive, setTurnFlashActive] = useState(false);
  const [turnSoundEnabled, setTurnSoundEnabled] = useState(true);
  const [roundSweepRound, setRoundSweepRound] = useState<number | null>(null);
  const [vpPopPlayerId, setVpPopPlayerId] = useState<string | null>(null);

  // Soft optional turn timer: disabled by default
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDuration, setTimerDuration] = useState(DEFAULT_SOFT_TIMER_SECONDS);
  const [timerRemaining, setTimerRemaining] = useState(DEFAULT_SOFT_TIMER_SECONDS);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const prevActivePlayerRef = useRef<string | null>(room.activePlayerId);
  const prevRoundRef = useRef<number>(room.round);
  const lastTurnFxTsRef = useRef<number>(0);
  const lastRoundFxTsRef = useRef<number>(0);
  const lastVpFxTsRef = useRef<number>(0);

  useEffect(() => {
    if (rivals.length === 0) return;
    if (!selectedRivalId || !rivals.some((r) => r.id === selectedRivalId)) {
      setSelectedRivalId(rivals[0]?.id ?? "");
    }
  }, [rivals, selectedRivalId]);

  const triggerTurnNotification = () => {
    setTurnFlashActive(true);
    if (!prefersReducedMotion && typeof navigator !== "undefined") {
      navigator.vibrate?.([80, 50, 80]);
    }
    if (turnSoundEnabled) {
      playTurnChime();
    }
  };

  useEffect(() => {
    if (!turnFlashActive) return;
    const t = window.setTimeout(() => setTurnFlashActive(false), 900);
    return () => window.clearTimeout(t);
  }, [turnFlashActive]);

  useEffect(() => {
    if (!roundSweepRound) return;
    const t = window.setTimeout(() => setRoundSweepRound(null), 1000);
    return () => window.clearTimeout(t);
  }, [roundSweepRound]);

  useEffect(() => {
    if (!vpPopPlayerId) return;
    const t = window.setTimeout(() => setVpPopPlayerId(null), 500);
    return () => window.clearTimeout(t);
  }, [vpPopPlayerId]);

  useEffect(() => {
    const prev = prevActivePlayerRef.current;
    if (room.activePlayerId !== prev) {
      prevActivePlayerRef.current = room.activePlayerId;
      if (timerEnabled) {
        setTimerRemaining(timerDuration);
      }
      if (
        !isSpectator &&
        room.activePlayerId &&
        room.activePlayerId === currentPlayerId
      ) {
        triggerTurnNotification();
      }
    }
  }, [room.activePlayerId, currentPlayerId, isSpectator, timerEnabled, timerDuration]);

  useEffect(() => {
    if (room.round !== prevRoundRef.current) {
      prevRoundRef.current = room.round;
      if (!prefersReducedMotion) {
        setRoundSweepRound(room.round);
      }
    }
  }, [room.round, prefersReducedMotion]);

  useEffect(() => {
    if (!latestFxEvent) return;
    if (
      latestFxEvent.type === "turn" &&
      latestFxEvent.timestamp > lastTurnFxTsRef.current
    ) {
      lastTurnFxTsRef.current = latestFxEvent.timestamp;
      if (!isSpectator && latestFxEvent.targetPlayerId === currentPlayerId) {
        triggerTurnNotification();
      }
    } else if (
      latestFxEvent.type === "round" &&
      latestFxEvent.timestamp > lastRoundFxTsRef.current
    ) {
      lastRoundFxTsRef.current = latestFxEvent.timestamp;
      if (!prefersReducedMotion) {
        setRoundSweepRound(latestFxEvent.amount ?? room.round);
      }
    } else if (
      latestFxEvent.type === "vp" &&
      latestFxEvent.timestamp > lastVpFxTsRef.current
    ) {
      lastVpFxTsRef.current = latestFxEvent.timestamp;
      if (latestFxEvent.targetPlayerId) {
        setVpPopPlayerId(latestFxEvent.targetPlayerId);
      }
    } else if (latestFxEvent.type === "dice" && latestFxEvent.label === "Iniciativa") {
      setInitiativeRollKey((k) => k + 1);
    }
  }, [latestFxEvent, currentPlayerId, isSpectator, prefersReducedMotion, room.round]);

  useEffect(() => {
    if (!timerEnabled || !timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerEnabled, timerRunning]);

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return `?room=${room.code}`;
    const url = new URL(window.location.href);
    url.searchParams.set("room", room.code);
    return url.toString();
  }, [room.code]);

  useEffect(() => {
    if (!qrModalOpen) return;
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 240,
      margin: 2,
      color: { dark: "#070606", light: "#fffaf2" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrModalOpen, shareUrl]);

  const playersById = useMemo(() => {
    const map: Record<string, PlayerRecord> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const operativesByPlayer = useMemo(() => {
    const map: Record<string, OperativeState[]> = {};
    for (const op of operatives) {
      const bucket = map[op.playerId] ?? [];
      bucket.push(op);
      map[op.playerId] = bucket;
    }
    for (const list of Object.values(map)) {
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
    }
    return map;
  }, [operatives]);

  const standingOperatives = useMemo(
    () =>
      operatives.filter((op) => !isIncapacitated(op.maxWounds, op.damage)),
    [operatives],
  );

  const allStandingActivated =
    standingOperatives.length > 0 &&
    standingOperatives.every((op) => op.activated);

  const myOperatives = useMemo(
    () => (isSpectator ? [] : operativesByPlayer[currentPlayerId] ?? []),
    [isSpectator, operativesByPlayer, currentPlayerId],
  );

  const myStandingCount = useMemo(
    () =>
      myOperatives.filter((op) => !isIncapacitated(op.maxWounds, op.damage))
        .length,
    [myOperatives],
  );

  const myActivatedCount = useMemo(
    () =>
      myOperatives.filter(
        (op) => !isIncapacitated(op.maxWounds, op.damage) && op.activated,
      ).length,
    [myOperatives],
  );

  const getRivalOperativesFor = (ownerId: string): OperativeState[] => {
    const owner = playersById[ownerId];
    if (room.teamFormat === "2v2" && owner?.teamGroup) {
      return operatives.filter((op) => {
        const opOwner = playersById[op.playerId];
        return opOwner && !opOwner.isSpectator && opOwner.teamGroup !== owner.teamGroup;
      });
    }
    return operatives.filter((op) => op.playerId !== ownerId);
  };

  const activePlayerObj = room.activePlayerId
    ? playersById[room.activePlayerId] ?? null
    : null;
  const activeFactionObj = activePlayerObj
    ? factionsById[activePlayerObj.factionId]
    : undefined;
  const isMyTurn = !isSpectator && room.activePlayerId === currentPlayerId;

  const selectedRival = useMemo(
    () => rivals.find((r) => r.id === selectedRivalId) ?? rivals[0] ?? null,
    [rivals, selectedRivalId],
  );
  const selectedRivalFaction = selectedRival
    ? factionsById[selectedRival.factionId]
    : undefined;
  const selectedRivalOps = selectedRival
    ? operativesByPlayer[selectedRival.id] ?? []
    : [];

  const initiativeEntries = useMemo<InitiativeDiceEntry[]>(
    () =>
      activePlayers.map((p) => ({
        id: p.id,
        displayName: p.displayName,
        colorHex: p.colorHex,
        roll: p.initiativeRoll,
      })),
    [activePlayers],
  );

  const allInitiativesRolled =
    activePlayers.length > 0 &&
    activePlayers.every((p) => p.initiativeRoll !== null);

  const initiativeTied = allInitiativesRolled && !room.initiativePlayerId;
  const myInitiativeRoll = currentPlayer?.initiativeRoll ?? null;

  const hasPendingCombat =
    Boolean(activeCombat) && activeCombat?.status !== "resolved";

  const filteredLogs = useMemo(() => {
    if (logKindFilter === "all") return logs;
    return logs.filter((entry) => entry.kind === logKindFilter);
  }, [logs, logKindFilter]);

  const team2v2Totals = useMemo(() => {
    if (room.teamFormat !== "2v2") return null;
    const teamA = activePlayers.filter(
      (p) => p.teamGroup === "A" || (p.teamGroup === null && p.teamSlot <= 2),
    );
    const teamB = activePlayers.filter(
      (p) => p.teamGroup === "B" || (p.teamGroup === null && p.teamSlot > 2),
    );
    return {
      vpA: teamA.reduce((acc, p) => acc + p.victoryPoints, 0),
      vpB: teamB.reduce((acc, p) => acc + p.victoryPoints, 0),
      namesA: teamA.map((p) => p.displayName).join(" + ") || "Escuadra A",
      namesB: teamB.map((p) => p.displayName).join(" + ") || "Escuadra B",
    };
  }, [activePlayers, room.teamFormat]);

  const standingsSorted = useMemo(
    () =>
      activePlayers
        .slice()
        .sort(
          (a, b) => b.victoryPoints - a.victoryPoints || a.teamSlot - b.teamSlot,
        ),
    [activePlayers],
  );

  const runBackendAction = async (fn: () => Promise<RoomSnapshot>) => {
    setActionError(null);
    setBusyAction(true);
    try {
      const next = await fn();
      onSnapshotChange(next);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Error de sincronizacion.",
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleCopyInvite = async (kind: "code" | "link") => {
    const text = kind === "code" ? room.code : shareUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(kind);
      window.setTimeout(() => setCopiedState(null), 1800);
    } catch {
      setCopiedState(null);
    }
  };

  const handlePassTurn = () => {
    if (!canEdit || activePlayers.length === 0) return;
    const currentIdx = activePlayers.findIndex(
      (p) => p.id === room.activePlayerId,
    );
    const nextIdx =
      currentIdx >= 0 ? (currentIdx + 1) % activePlayers.length : 0;
    const nextPlayer = activePlayers[nextIdx];
    if (!nextPlayer) return;
    void runBackendAction(() =>
      backend.updateRoom(room.code, {
        actorPlayerId: currentPlayerId,
        activePlayerId: nextPlayer.id,
      }),
    );
  };

  const handleTogglePhase = () => {
    if (!canEdit) return;
    const nextPhase = room.phase === "strategy" ? "firefight" : "strategy";
    void runBackendAction(() =>
      backend.updateRoom(room.code, {
        actorPlayerId: currentPlayerId,
        phase: nextPhase,
      }),
    );
  };

  const handleUndo = () => {
    if (isSpectator) return;
    void runBackendAction(() =>
      backend.undoLastChange(room.code, currentPlayerId),
    );
  };

  const handleAdjustVp = (player: PlayerRecord, delta: number) => {
    if (!canEdit || player.id !== currentPlayerId) return;
    const nextVp = clamp(player.victoryPoints + delta, 0, MAX_VP_TOTAL);
    if (nextVp === player.victoryPoints) return;
    setVpPopPlayerId(player.id);
    void runBackendAction(() =>
      backend.updatePlayerScore(room.code, player.id, {
        victoryPoints: nextVp,
      }),
    );
  };

  const handleSetVpDirect = (player: PlayerRecord, rawValue: string) => {
    if (!canEdit || player.id !== currentPlayerId) return;
    const parsed = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) return;
    const nextVp = clamp(parsed, 0, MAX_VP_TOTAL);
    if (nextVp === player.victoryPoints) return;
    setVpPopPlayerId(player.id);
    void runBackendAction(() =>
      backend.updatePlayerScore(room.code, player.id, {
        victoryPoints: nextVp,
      }),
    );
  };

  const handleAdjustVpCategory = (
    player: PlayerRecord,
    key: keyof VpBreakdown,
    delta: number,
  ) => {
    if (!canEdit || player.id !== currentPlayerId) return;
    const catMax = key === "primaryOp" ? 3 : 6;
    const currentVal = player.vpBreakdown[key] ?? 0;
    const nextCat = clamp(currentVal + delta, 0, catMax);
    const otherSum =
      (key === "critOp" ? 0 : player.vpBreakdown.critOp) +
      (key === "tacOp" ? 0 : player.vpBreakdown.tacOp) +
      (key === "killOp" ? 0 : player.vpBreakdown.killOp) +
      (key === "primaryOp" ? 0 : player.vpBreakdown.primaryOp);
    const cappedCat = Math.min(nextCat, Math.max(0, MAX_VP_TOTAL - otherSum));
    if (cappedCat === currentVal) return;

    const nextBreakdown: VpBreakdown = {
      ...player.vpBreakdown,
      [key]: cappedCat,
    };
    setVpPopPlayerId(player.id);
    void runBackendAction(() =>
      backend.updatePlayerScore(room.code, player.id, {
        vpBreakdown: nextBreakdown,
      }),
    );
  };

  const handleAdjustCp = (player: PlayerRecord, delta: number) => {
    if (!canEdit || player.id !== currentPlayerId) return;
    const nextCp = clamp(player.commandPoints + delta, 0, 20);
    if (nextCp === player.commandPoints) return;
    void runBackendAction(() =>
      backend.updatePlayerScore(room.code, player.id, {
        commandPoints: nextCp,
      }),
    );
  };

  const handleOperativeDamage = (op: OperativeState, delta: number) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        ...(delta >= 0
          ? { damageDelta: delta }
          : { healDelta: Math.abs(delta) }),
      }),
    );
  };

  const handleOperativeSetDamage = (op: OperativeState, damage: number) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        damage: clamp(damage, 0, op.maxWounds),
      }),
    );
  };

  const handleToggleActivated = (op: OperativeState) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        activated: !op.activated,
      }),
    );
  };

  const handleToggleReaction = (op: OperativeState) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        reacted: !op.reacted,
      }),
    );
  };

  const handleToggleOrder = (op: OperativeState) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    const nextOrder = op.orderState === "engage" ? "conceal" : "engage";
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        orderState: nextOrder,
      }),
    );
  };

  const handleAdjustApl = (op: OperativeState, delta: number) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    const nextMod = clamp(op.aplModifier + delta, -1, 1);
    if (nextMod === op.aplModifier) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        aplModifier: nextMod,
      }),
    );
  };

  const handleSpendAction = (
    op: OperativeState,
    actionName: string,
    apCost: number,
  ) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.logAction(room.code, {
        playerId: currentPlayerId,
        operativeId: op.id,
        kind: "action",
        summary: `${op.customName}: ${actionName} (${apCost} PA).`,
        apCost,
      }),
    );
  };

  const handleRenameOperative = (op: OperativeState, newName: string) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    const trimmed = newName.trim().slice(0, 60);
    if (!trimmed || trimmed === op.customName) return;
    void runBackendAction(() =>
      backend.updateOperative(room.code, op.id, {
        actorPlayerId: currentPlayerId,
        customName: trimmed,
      }),
    );
  };

  const handleSetActiveOperative = (op: OperativeState) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    void runBackendAction(() =>
      backend.updateRoom(room.code, {
        actorPlayerId: currentPlayerId,
        activePlayerId: currentPlayerId,
        activeOperativeId: room.activeOperativeId === op.id ? null : op.id,
      }),
    );
  };

  const handleOpenCombatForWeapon = (
    op: OperativeState,
    weapon: WeaponProfile,
  ) => {
    setCombatAttackerId(op.id);
    setCombatWeaponId(weapon.id);
    setCombatModalOpen(true);
  };

  const handleCreateCombat = async (
    combat: Omit<CombatRollState, "id" | "roomId" | "createdAt">,
  ): Promise<void> => {
    setActionError(null);
    setBusyAction(true);
    try {
      const snap1 = await backend.createCombatRoll(room.code, {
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

      if (!snap1.activeCombat) {
        onSnapshotChange(snap1);
        return;
      }

      const snap2 = await backend.rollCombatDefense(
        room.code,
        snap1.activeCombat.id,
        {
          playerId: combat.defenderPlayerId,
          defenderAttacks: Math.max(1, combat.defenseDice.length),
          defenderHitThreshold: combat.saveThreshold,
        },
      );

      if (snap2.activeCombat && combat.mode === "fight") {
        const atkOp = operatives.find(
          (o) => o.id === combat.attackerOperativeId,
        );
        const defOp = operatives.find(
          (o) => o.id === combat.defenderOperativeId,
        );
        const atkPlayer = atkOp ? playersById[atkOp.playerId] : undefined;
        const defPlayer = defOp ? playersById[defOp.playerId] : undefined;
        const atkFaction = atkPlayer
          ? factionsById[atkPlayer.factionId]
          : undefined;
        const defFaction = defPlayer
          ? factionsById[defPlayer.factionId]
          : undefined;
        const atkTpl = atkOp
          ? resolveTemplateForOperative(atkOp, atkFaction)
          : undefined;
        const defTpl = defOp
          ? resolveTemplateForOperative(defOp, defFaction)
          : undefined;
        const defMelee =
          defTpl?.weapons.find((w) => w.kind === "melee") ??
          atkTpl?.weapons.find((w) => w.kind === "melee");

        const meleeRes = resolveMeleeCombat({
          seed: snap2.activeCombat.seed,
          attacker: {
            atk: Math.max(1, snap2.activeCombat.attackDice.length),
            hit: combat.hitThreshold,
            dmgNormal: combat.dmgNormal,
            dmgCrit: combat.dmgCrit,
            rules: combat.weaponRules,
            wounded: atkOp ? isWounded(atkOp.maxWounds, atkOp.damage) : false,
            woundsRemaining: atkOp
              ? getRemainingWounds(atkOp.maxWounds, atkOp.damage)
              : 10,
          },
          defender: {
            atk: Math.max(1, snap2.activeCombat.defenseDice.length),
            hit: combat.saveThreshold,
            dmgNormal: defMelee?.dmgNormal ?? 3,
            dmgCrit: defMelee?.dmgCrit ?? 4,
            rules: defMelee?.rules ?? [],
            wounded: defOp ? isWounded(defOp.maxWounds, defOp.damage) : false,
            woundsRemaining: defOp
              ? getRemainingWounds(defOp.maxWounds, defOp.damage)
              : 10,
          },
          attackRollsOverride: snap2.activeCombat.attackDice.map(
            (d) => d.value,
          ),
          defenseRollsOverride: snap2.activeCombat.defenseDice.map(
            (d) => d.value,
          ),
        });

        setMeleeOverride({
          combatId: snap2.activeCombat.id,
          meleePairs: meleeRes.meleePairs,
          resolvedDamage: meleeRes.resolvedDamage,
          hasCriticalBanner: meleeRes.hasCriticalBanner,
        });
      } else {
        setMeleeOverride(null);
      }

      onSnapshotChange(snap2);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Error al crear tirada de combate.",
      );
      throw err;
    } finally {
      setBusyAction(false);
    }
  };

  const handleResolveCombat = async (
    combatId: string,
    resolvedDamage: number,
    _hotSelfDamage: number,
  ): Promise<void> => {
    const override =
      meleeOverride?.combatId === combatId ? meleeOverride : null;
    await runBackendAction(() =>
      backend.resolveCombatRoll(room.code, combatId, {
        playerId: currentPlayerId,
        resolvedDamage,
        ...(override
          ? {
              meleePairs: override.meleePairs,
              hasCriticalBanner: override.hasCriticalBanner,
            }
          : {}),
      }),
    );
    if (override) {
      setMeleeOverride(null);
    }
  };

  const handleTriggerClash = (
    attackerName: string,
    attackerPortrait: string,
    defenderName: string,
    defenderPortrait: string,
    weaponName: string,
  ) => {
    onTriggerClash({
      attackerName,
      attackerPortrait,
      defenderName,
      defenderPortrait,
      weaponName,
    });
  };

  const effectiveActiveCombat = useMemo<CombatRollState | null>(() => {
    if (!activeCombat) return null;
    if (
      activeCombat.mode === "fight" &&
      meleeOverride &&
      meleeOverride.combatId === activeCombat.id
    ) {
      return {
        ...activeCombat,
        meleePairs: meleeOverride.meleePairs,
        resolvedDamage: meleeOverride.resolvedDamage,
        hasCriticalBanner: meleeOverride.hasCriticalBanner,
      };
    }
    return activeCombat;
  }, [activeCombat, meleeOverride]);

  const handleRollMyInitiative = () => {
    if (isSpectator) return;
    setInitiativeRollKey((k) => k + 1);
    void runBackendAction(() =>
      backend.rollInitiative(room.code, currentPlayerId),
    );
  };

  const handleRollAllInitiative = () => {
    if (isSpectator || !isHost) return;
    setInitiativeRollKey((k) => k + 1);
    void runBackendAction(() => backend.rollInitiative(room.code));
  };

  const handleAdvanceRound = () => {
    if (!canEdit) return;
    void runBackendAction(() =>
      backend.advanceRound(room.code, currentPlayerId),
    );
  };

  const handleFinishMatch = () => {
    if (isSpectator) return;
    setConfirmEndOpen(false);
    void runBackendAction(() =>
      backend.updateRoom(room.code, {
        actorPlayerId: currentPlayerId,
        status: "finished",
      }),
    );
  };

  const handleRematch = (skipVs = false) => {
    if (isSpectator) return;
    void runBackendAction(() =>
      backend.rematchRoom(room.code, currentPlayerId, { skipVs }),
    );
  };

  const handleCustomLogSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canEdit) return;
    const trimmed = customLogText.trim();
    if (!trimmed) return;
    setCustomLogText("");
    void runBackendAction(() =>
      backend.logAction(room.code, {
        playerId: currentPlayerId,
        kind: "action",
        summary: trimmed,
      }),
    );
  };

  const connectionBadge = useMemo(() => {
    const engineLabel = backend.isSupabaseConfigured() ? "Supabase" : "Local SQL";
    if (connectionState === "connected") {
      return {
        label: `En línea · ${engineLabel}`,
        dotClass: "bg-[var(--life)]",
        textClass: "text-[var(--life)]",
        Icon: Wifi,
      };
    }
    if (connectionState === "reconnecting") {
      return {
        label: `Reconectando... · ${engineLabel}`,
        dotClass: "bg-[var(--amber)]",
        textClass: "text-[var(--amber)]",
        Icon: RefreshCw,
      };
    }
    return {
      label: `Sin conexión · ${engineLabel}`,
      dotClass: "bg-[var(--danger-text)]",
      textClass: "text-[var(--danger-text)]",
      Icon: WifiOff,
    };
  }, [connectionState]);

  const myFaction = currentPlayer
    ? factionsById[currentPlayer.factionId]
    : undefined;

  return (
    <div className="relative min-h-[100dvh] bg-[var(--bg)] pb-28 text-[var(--text)]">
      {turnFlashActive ? (
        <div
          aria-hidden="true"
          className="animate-flash-green pointer-events-none fixed inset-0 z-50 border-4 border-[var(--life)] bg-[#a3d97e]/25"
        />
      ) : null}

      {roundSweepRound !== null ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-4"
        >
          <div className="animate-round-sweep rounded border-2 border-[var(--amber)] bg-[#141110]/95 px-6 py-2.5 text-center shadow-2xl">
            <p className="font-sheet text-xl font-black uppercase tracking-[0.18em] text-[var(--amber)]">
              Punto de Inflexión {roundSweepRound}
            </p>
          </div>
        </div>
      ) : null}

      {/* Tactical Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[#0c0a09]/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2.5 px-3 py-2.5 sm:px-5">
          {/* Row 1: Room code, connection, rules badge, exit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                aria-label={`Invitar a la sala ${room.code} con codigo QR`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-left hover:border-[var(--accent)]"
              >
                <QrCode className="h-4 w-4 text-[var(--accent-text)]" />
                <span className="font-sheet tabular-nums text-base font-black tracking-[0.16em] text-[var(--text)]">
                  {room.code}
                </span>
                <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--dim)]">
                  QR
                </span>
              </button>

              <span
                role="status"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${connectionBadge.dotClass} ${
                    connectionState === "reconnecting" && !prefersReducedMotion
                      ? "animate-pulse"
                      : ""
                  }`}
                />
                <span className={connectionBadge.textClass}>
                  {connectionBadge.label}
                </span>
              </span>

              <button
                type="button"
                onClick={() => onOpenHistory("rules")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--dim)] hover:border-[var(--amber)] hover:text-[var(--text)]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--amber)]" />
                <span>
                  Reglas actualizadas a{" "}
                  <strong className="text-[var(--text)]">
                    {rulesVersion.version || room.rulesVersion}
                  </strong>
                </span>
                {rulesVersion.pendingReviewCount > 0 ? (
                  <span className="tabular-nums rounded-full bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-black text-[#070606]">
                    {rulesVersion.pendingReviewCount}
                  </span>
                ) : null}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTurnSoundEnabled((prev) => !prev)}
                aria-label={
                  turnSoundEnabled
                    ? "Silenciar aviso de turno"
                    : "Activar aviso sonoro de turno"
                }
                aria-pressed={turnSoundEnabled}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:border-[var(--accent)] hover:text-[var(--text)]"
              >
                {turnSoundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[var(--life)]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onLeaveRoom}
                aria-label="Salir de la sala"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--danger-text)] hover:border-[var(--danger)]"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>

          {/* Row 2: Turn Banner + Soft Optional Timer */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2.5 rounded border px-3 py-2 transition-colors ${
              isMyTurn
                ? "border-[var(--life)] bg-[#112214]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-8 w-1.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    activePlayerObj?.colorHex ?? "var(--accent)",
                }}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-sheet text-base font-black uppercase tracking-wide sm:text-lg ${
                      isMyTurn ? "text-[var(--life)]" : "text-[var(--text)]"
                    }`}
                  >
                    {activePlayerObj
                      ? `Turno de ${activePlayerObj.displayName}`
                      : "Turno por asignar"}
                  </span>
                  {isMyTurn ? (
                    <span className="rounded bg-[var(--heal)] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--on-accent)]">
                      Te toca
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-[var(--dim)]">
                  Punto de Inflexión {room.round}/4 ·{" "}
                  {room.phase === "strategy"
                    ? "Fase de Estrategia"
                    : "Fase de Tiroteo"}
                  {activeFactionObj ? ` · ${activeFactionObj.name}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canEdit ? (
                <>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleTogglePhase}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-bold uppercase text-[var(--dim)] hover:border-[var(--amber)] hover:text-[var(--text)] disabled:opacity-50"
                  >
                    <Zap className="h-3.5 w-3.5 text-[var(--amber)]" />
                    <span>
                      {room.phase === "strategy" ? "A Tiroteo" : "A Estrategia"}
                    </span>
                  </button>

                  {activePlayers.length >= 2 ? (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handlePassTurn}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--accent)] px-3 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Pasar turno</span>
                    </button>
                  ) : null}
                </>
              ) : null}

              {/* Optional soft timer, OFF by default */}
              <div className="flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg)] p-1">
                <Timer
                  className={`ml-1.5 h-4 w-4 ${
                    timerEnabled && timerRemaining === 0
                      ? "text-[var(--amber)]"
                      : "text-[var(--dim)]"
                  }`}
                />
                {timerEnabled ? (
                  <>
                    <span
                      className={`tabular-nums px-1.5 text-xs font-black ${
                        timerRemaining === 0
                          ? "text-[var(--amber)]"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {formatTimerClock(timerRemaining)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      aria-label={
                        timerRunning ? "Pausar temporizador" : "Reanudar temporizador"
                      }
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded bg-[var(--surface-2)] px-2 text-xs font-bold text-[var(--text)]"
                    >
                      {timerRunning ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRemaining(timerDuration);
                        setTimerRunning(false);
                      }}
                      aria-label="Reiniciar temporizador"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded bg-[var(--surface)] px-2 text-xs font-bold text-[var(--dim)] hover:text-[var(--text)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerEnabled(false);
                        setTimerRunning(false);
                      }}
                      aria-label="Apagar temporizador"
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded px-1.5 text-xs font-bold text-[var(--dim)] hover:text-[var(--danger-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTimerDuration(DEFAULT_SOFT_TIMER_SECONDS);
                      setTimerRemaining(DEFAULT_SOFT_TIMER_SECONDS);
                      setTimerEnabled(true);
                      setTimerRunning(true);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 px-2 text-xs font-bold uppercase text-[var(--dim)] hover:text-[var(--text)]"
                  >
                    <span>Timer</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Quick Tactical Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isSpectator || busyAction}
              onClick={handleUndo}
              title={lastUndo ? `Deshacer: ${lastUndo.label}` : "Deshacer ultimo cambio"}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Undo2 className="h-4 w-4 text-[var(--amber)]" />
              <span>Deshacer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCombatAttackerId(
                  room.activeOperativeId ?? myOperatives[0]?.id ?? null,
                );
                setCombatWeaponId(null);
                setCombatModalOpen(true);
              }}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded border px-3 text-xs font-black uppercase ${
                hasPendingCombat
                  ? "border-[var(--amber)] bg-[#261a0c] text-[var(--amber)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]"
              }`}
            >
              <Crosshair className="h-4 w-4 text-[var(--accent-text)]" />
              <span>Dado 3D / Combate</span>
              {hasPendingCombat ? (
                <span className="rounded bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-black text-[#070606]">
                  En curso
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setInitiativeModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--amber)]"
            >
              <Dices className="h-4 w-4 text-[var(--amber)]" />
              <span>Iniciativa 3D</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenLibrary(currentPlayer?.factionId ?? null)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--accent)]"
            >
              <BookOpen className="h-4 w-4 text-[var(--accent-text)]" />
              <span>Biblioteca / Reglas</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenHistory("history")}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--accent)]"
            >
              <History className="h-4 w-4 text-[var(--amber)]" />
              <span>Historial</span>
            </button>

            <button
              type="button"
              onClick={onOpenVs}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--accent)]"
            >
              <Swords className="h-4 w-4 text-[var(--danger-text)]" />
              <span>Pantalla VS</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-5">
        {/* Spectator Banner */}
        {isSpectator ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded border border-[var(--amber)] bg-[#221a0f] px-4 py-3 text-sm font-semibold text-[var(--text)]"
          >
            <Eye className="h-5 w-5 shrink-0 text-[var(--amber)]" />
            <div>
              <p className="font-bold uppercase tracking-wide text-[var(--amber)]">
                Modo espectador
              </p>
              <p className="text-xs text-[var(--dim)]">
                Acceso de solo lectura en tiempo real. Puedes inspeccionar todos los comandos, logs y tiradas 3D.
              </p>
            </div>
          </div>
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded border border-[var(--danger)] bg-[#231012] px-4 py-3 text-sm text-[var(--text)]"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--danger-text)]" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Cerrar error"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Shared Scoreboard (2 to 4 players) */}
        <section aria-label="Marcador compartido">
          {team2v2Totals ? (
            <div className="mb-2.5 grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <span className="truncate text-xs font-bold uppercase text-[var(--accent-text)]">
                  Eq. A: {team2v2Totals.namesA}
                </span>
                <span className="tabular-nums text-base font-black text-[var(--text)]">
                  {team2v2Totals.vpA} VP
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <span className="truncate text-xs font-bold uppercase text-[var(--danger-text)]">
                  Eq. B: {team2v2Totals.namesB}
                </span>
                <span className="tabular-nums text-base font-black text-[var(--text)]">
                  {team2v2Totals.vpB} VP
                </span>
              </div>
            </div>
          ) : null}

          <div
            className={`grid gap-3 ${
              activePlayers.length >= 3
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {activePlayers.map((player) => {
              const faction = factionsById[player.factionId];
              const isMe = player.id === currentPlayerId;
              const isRival = !isMe;
              const hasInitiative = room.initiativePlayerId === player.id;
              const isTurnOwner = room.activePlayerId === player.id;
              const playerOps = operativesByPlayer[player.id] ?? [];
              const standingCount = playerOps.filter(
                (o) => !isIncapacitated(o.maxWounds, o.damage),
              ).length;
              const canEditScore = canEdit && isMe;
              const vpPop = vpPopPlayerId === player.id;
              const isVpExpanded = expandedVpPlayerId === player.id;
              const draftVp = vpDraftByPlayer[player.id];

              return (
                <article
                  key={player.id}
                  onClick={() => {
                    if (isRival) {
                      setSelectedRivalId(player.id);
                      setActiveTab("rivals");
                    } else if (!isSpectator) {
                      setActiveTab("command");
                    }
                  }}
                  className={`clip-corner relative flex flex-col gap-3 rounded border bg-[var(--surface)] p-3.5 transition-colors ${
                    isRival ? "cursor-pointer hover:border-[var(--accent)]" : ""
                  } ${
                    isTurnOwner
                      ? "border-[var(--life)]"
                      : "border-[var(--border)]"
                  }`}
                  style={{
                    borderLeftWidth: "4px",
                    borderLeftColor: player.colorHex || "#c93a08",
                  }}
                >
                  {/* Player Header */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded border-2 bg-[var(--bg)]"
                        style={{ borderColor: player.colorHex || "#c93a08" }}
                      >
                        {player.avatarUrl ? (
                          <img
                            src={player.avatarUrl}
                            alt={player.displayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="font-sheet text-sm font-black text-[var(--text)]">
                            {getInitials(player.displayName)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="font-sheet truncate text-base font-black uppercase tracking-wide text-[var(--text)]">
                            {player.displayName}
                          </h2>
                          {isMe ? (
                            <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-black uppercase text-[var(--on-accent)]">
                              Tu
                            </span>
                          ) : null}
                          {hasInitiative ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-black uppercase text-[#070606]">
                              <Award className="h-3 w-3" />
                              Iniciativa
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--dim)]">
                          <FactionMiniBadge
                            faction={faction}
                            fallbackLabel={player.factionId}
                          />
                          <span className="truncate">
                            {faction?.name ?? player.factionId}
                          </span>
                          <span className="tabular-nums text-[11px] text-[var(--dim)]">
                            · {standingCount}/{playerOps.length} en pie
                          </span>
                        </div>
                      </div>
                    </div>

                    {isRival ? (
                      <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-bold uppercase text-[var(--accent-text)]">
                        Ver rival
                      </span>
                    ) : null}
                  </div>

                  {/* VP & CP Controls */}
                  <div
                    className="grid grid-cols-[1fr_auto] items-center gap-2.5 border-t border-[var(--border)]/60 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* VP Block */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={vpPop ? "animate-vp-pop" : ""}>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                          Puntos Victoria (max {MAX_VP_TOTAL})
                        </span>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          {canEditScore && room.vpMode === "simple" ? (
                            <>
                              <button
                                type="button"
                                disabled={busyAction || player.victoryPoints <= 0}
                                onClick={() => handleAdjustVp(player, -1)}
                                aria-label={`Restar 1 VP a ${player.displayName}`}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-base font-black text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-40"
                              >
                                -1
                              </button>

                              <input
                                type="tel"
                                inputMode="numeric"
                                aria-label={`VP de ${player.displayName}`}
                                value={
                                  draftVp !== undefined
                                    ? draftVp
                                    : String(player.victoryPoints)
                                }
                                onChange={(e) =>
                                  setVpDraftByPlayer((prev) => ({
                                    ...prev,
                                    [player.id]: e.target.value.replace(
                                      /[^0-9]/g,
                                      "",
                                    ),
                                  }))
                                }
                                onBlur={() => {
                                  const raw = vpDraftByPlayer[player.id];
                                  setVpDraftByPlayer((prev) => {
                                    const copy = { ...prev };
                                    delete copy[player.id];
                                    return copy;
                                  });
                                  if (raw !== undefined) {
                                    handleSetVpDirect(player, raw);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    (e.target as HTMLInputElement).blur();
                                  }
                                }}
                                className="font-sheet tabular-nums min-h-[44px] w-14 rounded border border-[var(--border)] bg-[var(--bg)] text-center text-xl font-black text-[var(--amber)] focus:border-[var(--accent)] focus:outline-none"
                              />

                              <button
                                type="button"
                                disabled={
                                  busyAction ||
                                  player.victoryPoints >= MAX_VP_TOTAL
                                }
                                onClick={() => handleAdjustVp(player, 1)}
                                aria-label={`Sumar 1 VP a ${player.displayName}`}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-base font-black text-[var(--amber)] hover:border-[var(--amber)] disabled:opacity-40"
                              >
                                +1
                              </button>
                            </>
                          ) : (
                            <span className="font-sheet tabular-nums text-2xl font-black text-[var(--amber)]">
                              {Math.min(MAX_VP_TOTAL, player.victoryPoints)}
                              <span className="text-xs font-semibold text-[var(--dim)]">
                                /{MAX_VP_TOTAL}
                              </span>
                            </span>
                          )}

                          {room.vpMode === "detailed" ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedVpPlayerId((prev) =>
                                  prev === player.id ? null : player.id,
                                )
                              }
                              className="inline-flex min-h-[44px] items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-bold text-[var(--dim)] hover:border-[var(--amber)] hover:text-[var(--text)]"
                            >
                              <span>Desglose</span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${
                                  isVpExpanded ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* PM (Command Points) Block */}
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                        PM Mando
                      </span>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        {canEditScore ? (
                          <>
                            <button
                              type="button"
                              disabled={busyAction || player.commandPoints <= 0}
                              onClick={() => handleAdjustCp(player, -1)}
                              aria-label={`Restar 1 PM a ${player.displayName}`}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-sm font-black text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-40"
                            >
                              -1
                            </button>
                            <span className="font-sheet tabular-nums min-w-[2rem] text-center text-xl font-black text-[var(--accent-text)]">
                              {player.commandPoints}
                            </span>
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleAdjustCp(player, 1)}
                              aria-label={`Sumar 1 PM a ${player.displayName}`}
                              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-sm font-black text-[var(--accent-text)] hover:border-[var(--accent)] disabled:opacity-40"
                            >
                              +1
                            </button>
                          </>
                        ) : (
                          <span className="font-sheet tabular-nums rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-lg font-black text-[var(--accent-text)]">
                            {player.commandPoints} PM
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Detailed VP Breakdown (Crit / Tac / Kill / Primary, max 21) */}
                  {room.vpMode === "detailed" &&
                  (isVpExpanded || canEditScore) ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="grid grid-cols-2 gap-2 border-t border-[var(--border)]/60 pt-2.5 sm:grid-cols-4"
                    >
                      {(
                        [
                          { key: "critOp", label: "Crit Op", max: 6 },
                          { key: "tacOp", label: "Tac Op", max: 6 },
                          { key: "killOp", label: "Kill Op", max: 6 },
                          { key: "primaryOp", label: "Primary", max: 3 },
                        ] as const
                      ).map((cat) => {
                        const val = player.vpBreakdown[cat.key] ?? 0;
                        return (
                          <div
                            key={cat.key}
                            className="flex items-center justify-between gap-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5"
                          >
                            <div>
                              <span className="block text-[10px] font-bold uppercase text-[var(--dim)]">
                                {cat.label}
                              </span>
                              <span className="tabular-nums text-sm font-black text-[var(--text)]">
                                {val}/{cat.max}
                              </span>
                            </div>
                            {canEditScore ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={busyAction || val <= 0}
                                  onClick={() =>
                                    handleAdjustVpCategory(player, cat.key, -1)
                                  }
                                  aria-label={`Restar 1 ${cat.label}`}
                                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] text-xs font-black text-[var(--text)] disabled:opacity-40"
                                >
                                  -
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    busyAction ||
                                    val >= cat.max ||
                                    player.victoryPoints >= MAX_VP_TOTAL
                                  }
                                  onClick={() =>
                                    handleAdjustVpCategory(player, cat.key, 1)
                                  }
                                  aria-label={`Sumar 1 ${cat.label}`}
                                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-xs font-black text-[var(--amber)] disabled:opacity-40"
                                >
                                  +
                                </button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>

        {/* Main Workspace Tabs */}
        <nav
          role="tablist"
          aria-label="Secciones del tablero"
          className="grid grid-cols-3 gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "command"}
            onClick={() => setActiveTab("command")}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded px-1 text-center text-[12px] font-black uppercase leading-tight tracking-normal transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:text-sm ${
              activeTab === "command"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span>
              {isSpectator ? "Comandos" : "Mi Comando"}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rivals"}
            onClick={() => setActiveTab("rivals")}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded px-1 text-center text-[12px] font-black uppercase leading-tight tracking-normal transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:text-sm ${
              activeTab === "rivals"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>
              Rival{rivals.length > 1 ? "es" : ""} ({rivals.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "logs"}
            onClick={() => setActiveTab("logs")}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded px-1 text-center text-[12px] font-black uppercase leading-tight tracking-normal transition-colors sm:flex-row sm:gap-1.5 sm:px-2 sm:text-sm ${
              activeTab === "logs"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <ScrollText className="h-4 w-4 shrink-0" />
            <span>Log y Reglas</span>
          </button>
        </nav>

        {/* Tab 1: Mi Comando (or all commands in read-only for Spectator) */}
        {activeTab === "command" ? (
          <section className="flex flex-col gap-4">
            {isSpectator ? (
              activePlayers.map((player) => {
                const faction = factionsById[player.factionId];
                const playerOps = operativesByPlayer[player.id] ?? [];
                const rivalOps = getRivalOperativesFor(player.id);

                return (
                  <div key={player.id} className="flex flex-col gap-3">
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5"
                      style={{
                        borderLeftWidth: "4px",
                        borderLeftColor: player.colorHex,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <FactionMiniBadge
                          faction={faction}
                          fallbackLabel={player.factionId}
                        />
                        <h3 className="font-sheet text-lg font-black uppercase text-[var(--text)]">
                          {player.displayName} · {faction?.name ?? player.factionId}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLibrary(player.factionId)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--accent-text)] hover:border-[var(--accent)]"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Reglas de su facción</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      {playerOps.map((op) => {
                        const tpl = resolveTemplateForOperative(op, faction);
                        const fxForOp =
                          latestFxEvent?.targetOperativeId === op.id
                            ? latestFxEvent
                            : null;
                        return (
                          <OperativeCard
                            key={op.id}
                            operative={op}
                            template={tpl}
                            factionName={faction?.name ?? player.factionId}
                            factionColor={player.colorHex}
                            allegiance={faction?.allegiance ?? "Imperium"}
                            mode={room.mode}
                            canEdit={false}
                            isActive={room.activeOperativeId === op.id}
                            canReact={canCounteract(playerOps, rivalOps, op)}
                            fxEvent={fxForOp}
                            onDamage={() => {}}
                            onSetDamage={() => {}}
                            onToggleActivated={() => {}}
                            onToggleReaction={() => {}}
                            onToggleOrder={() => {}}
                            onAdjustApl={() => {}}
                            onSpendAction={() => {}}
                            onRename={() => {}}
                            onSetActive={() => {}}
                            onAttackWithWeapon={() => {}}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : currentPlayer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold uppercase tracking-wider text-[var(--text)]">
                      {myFaction?.name ?? currentPlayer.factionId}
                    </span>
                    <span className="tabular-nums rounded bg-[var(--bg)] px-2 py-1 font-bold text-[var(--amber)]">
                      Ya jugaron: {myActivatedCount}/{myStandingCount} en pie
                    </span>
                    <span className="rounded bg-[var(--bg)] px-2 py-1 font-semibold text-[var(--dim)]">
                      Modo {room.mode === "complete" ? "Completo" : "Simplificado"}
                    </span>
                  </div>

                  {myFaction && myFaction.ploys.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowOwnPloys((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--accent-text)] hover:border-[var(--accent)]"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Ardides ({myFaction.ploys.length})</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          showOwnPloys ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  ) : null}
                </div>

                {showOwnPloys && myFaction ? (
                  <div className="grid grid-cols-1 gap-2.5 rounded border border-[var(--border)] bg-[var(--surface)] p-3.5 md:grid-cols-2">
                    {myFaction.ploys.map((ploy) => (
                      <article
                        key={ploy.id}
                        className="rounded border border-[var(--border)]/70 bg-[var(--bg)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black uppercase text-[var(--text)]">
                            {ploy.name}
                          </span>
                          <span className="tabular-nums shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-black text-[var(--amber)]">
                            {ploy.kind === "strategy" ? "Estrategia" : "Tiroteo"} ·{" "}
                            {ploy.cpCost} PM
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : null}

                {myOperatives.length === 0 ? (
                  <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
                    No hay agentes cargados para tu comando en esta sala.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {myOperatives.map((op) => {
                      const tpl = resolveTemplateForOperative(op, myFaction);
                      const rivalOps = getRivalOperativesFor(currentPlayer.id);
                      const reactEligible = canCounteract(
                        myOperatives,
                        rivalOps,
                        op,
                      );
                      const fxForOp =
                        latestFxEvent?.targetOperativeId === op.id
                          ? latestFxEvent
                          : null;

                      return (
                        <OperativeCard
                          key={op.id}
                          operative={op}
                          template={tpl}
                          factionName={myFaction?.name ?? currentPlayer.factionId}
                          factionColor={currentPlayer.colorHex}
                          allegiance={myFaction?.allegiance ?? "Imperium"}
                          mode={room.mode}
                          canEdit={canEdit}
                          isActive={room.activeOperativeId === op.id}
                          canReact={reactEligible}
                          fxEvent={fxForOp}
                          onDamage={(delta) => handleOperativeDamage(op, delta)}
                          onSetDamage={(dmg) => handleOperativeSetDamage(op, dmg)}
                          onToggleActivated={() => handleToggleActivated(op)}
                          onToggleReaction={() => handleToggleReaction(op)}
                          onToggleOrder={() => handleToggleOrder(op)}
                          onAdjustApl={(delta) => handleAdjustApl(op, delta)}
                          onSpendAction={(name, cost) =>
                            handleSpendAction(op, name, cost)
                          }
                          onRename={(name) => handleRenameOperative(op, name)}
                          onSetActive={() => handleSetActiveOperative(op)}
                          onAttackWithWeapon={(weapon) =>
                            handleOpenCombatForWeapon(op, weapon)
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </>
            ) : null}
          </section>
        ) : null}

        {/* Tab 2: Rival(es) */}
        {activeTab === "rivals" ? (
          <section className="flex flex-col gap-4">
            {rivals.length === 0 ? (
              <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
                Aun no hay rivales conectados en la sala. Comparte el codigo{" "}
                <strong className="text-[var(--text)]">{room.code}</strong> o el QR.
              </div>
            ) : (
              <>
                {rivals.length > 1 ? (
                  <div
                    role="tablist"
                    aria-label="Seleccionar rival"
                    className="flex flex-wrap gap-2"
                  >
                    {rivals.map((rival) => {
                      const selected = rival.id === selectedRival?.id;
                      const rOps = operativesByPlayer[rival.id] ?? [];
                      const rStanding = rOps.filter(
                        (o) => !isIncapacitated(o.maxWounds, o.damage),
                      ).length;
                      return (
                        <button
                          key={rival.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setSelectedRivalId(rival.id)}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-3 text-xs font-bold uppercase ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)]"
                          }`}
                          style={{
                            borderLeftWidth: "4px",
                            borderLeftColor: rival.colorHex,
                          }}
                        >
                          <span>{rival.displayName}</span>
                          <span className="tabular-nums text-[var(--amber)]">
                            {rival.victoryPoints} VP · {rStanding}/{rOps.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {selectedRival ? (
                  <>
                    <div
                      className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-4"
                      style={{
                        borderLeftWidth: "4px",
                        borderLeftColor: selectedRival.colorHex,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <FactionMiniBadge
                          faction={selectedRivalFaction}
                          fallbackLabel={selectedRival.factionId}
                        />
                        <div>
                          <h3 className="font-sheet text-lg font-black uppercase text-[var(--text)]">
                            {selectedRival.displayName}
                          </h3>
                          <p className="text-xs text-[var(--dim)]">
                            {selectedRivalFaction?.name ?? selectedRival.factionId} ·{" "}
                            <span className="tabular-nums font-bold text-[var(--amber)]">
                              {selectedRival.victoryPoints} VP
                            </span>{" "}
                            ·{" "}
                            <span className="tabular-nums font-bold text-[var(--accent-text)]">
                              {selectedRival.commandPoints} PM
                            </span>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenLibrary(selectedRival.factionId)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[var(--accent)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Ver reglas de su facción</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {selectedRivalOps.map((op) => {
                        const tpl = resolveTemplateForOperative(
                          op,
                          selectedRivalFaction,
                        );
                        const remaining = getRemainingWounds(
                          op.maxWounds,
                          op.damage,
                        );
                        const wounded = isWounded(op.maxWounds, op.damage);
                        const dead = isIncapacitated(op.maxWounds, op.damage);
                        const pct =
                          op.maxWounds > 0
                            ? Math.round((remaining / op.maxWounds) * 100)
                            : 0;
                        const isOpActive = room.activeOperativeId === op.id;

                        return (
                          <article
                            key={op.id}
                            className={`clip-corner relative flex flex-col gap-3 rounded border p-3.5 transition-opacity ${
                              dead
                                ? "border-[var(--danger)] bg-[#190c0e] opacity-75"
                                : wounded
                                  ? "border-[var(--danger)] bg-[#1e1112]"
                                  : isOpActive
                                    ? "border-[var(--amber)] bg-[var(--surface)]"
                                    : "border-[var(--border)] bg-[var(--surface)]"
                            } ${op.activated && !dead ? "opacity-80" : ""}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-[var(--bg)]">
                                {op.portraitUrl || tpl.portraitUrl ? (
                                  <img
                                    src={op.portraitUrl || tpl.portraitUrl}
                                    alt={op.customName}
                                    className={`h-full w-full object-cover object-top ${
                                      dead ? "grayscale" : ""
                                    }`}
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-[var(--dim)]">
                                    <Shield className="h-6 w-6" />
                                  </div>
                                )}
                                {dead ? (
                                  <span className="absolute inset-x-0 bottom-0 bg-[#b92c32]/90 py-0.5 text-center text-[9px] font-black uppercase text-[var(--on-accent)]">
                                    Eliminado
                                  </span>
                                ) : null}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <h4 className="font-sheet truncate text-base font-black uppercase text-[var(--text)]">
                                    {op.customName}
                                  </h4>
                                  <span className="tabular-nums text-xs font-black text-[var(--text)]">
                                    {remaining}/{op.maxWounds} H
                                  </span>
                                </div>

                                <p className="text-xs text-[var(--dim)]">
                                  {op.role} · MOV {wounded ? Math.max(2, tpl.mov - 2) : tpl.mov}&quot; · SALV {tpl.save}+
                                </p>

                                {/* Wounds bar */}
                                <div
                                  aria-label={`Heridas restantes ${remaining} de ${op.maxWounds}`}
                                  className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg)]"
                                >
                                  <div
                                    className={`h-full transition-all ${
                                      dead
                                        ? "bg-[var(--danger)]"
                                        : wounded
                                          ? "bg-[var(--danger-text)]"
                                          : "bg-[var(--life)]"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>

                                {/* Status badges */}
                                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-bold uppercase">
                                  <span
                                    className={`rounded border px-2 py-0.5 ${
                                      op.orderState === "engage"
                                        ? "border-[var(--accent)] bg-[#2a150b] text-[var(--accent-text)]"
                                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                                    }`}
                                  >
                                    {op.orderState === "engage"
                                      ? "Trabarse"
                                      : "Ocultarse"}
                                  </span>

                                  <span
                                    className={`rounded border px-2 py-0.5 ${
                                      op.activated
                                        ? "border-[var(--life)] bg-[#172819] text-[var(--life)]"
                                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                                    }`}
                                  >
                                    {op.activated ? "Ya jugué" : "Apostado"}
                                  </span>

                                  {op.reacted ? (
                                    <span className="rounded border border-[var(--amber)] bg-[#261a0c] px-2 py-0.5 text-[var(--amber)]">
                                      Reacción usada
                                    </span>
                                  ) : null}

                                  {wounded ? (
                                    <span className="inline-flex items-center gap-1 rounded bg-[var(--danger)] px-2 py-0.5 text-[var(--on-accent)]">
                                      <HeartPulse className="h-3 w-3" />
                                      Herido (-2&quot; MOV, +1 Imp)
                                    </span>
                                  ) : null}

                                  {dead ? (
                                    <span className="inline-flex items-center gap-1 rounded bg-[var(--danger)] px-2 py-0.5 text-[var(--on-accent)]">
                                      <Skull className="h-3 w-3" />
                                      Incapacitado
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>

                            {canEdit && !dead && myOperatives.length > 0 ? (
                              <div className="flex justify-end border-t border-[var(--border)]/50 pt-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCombatAttackerId(
                                      room.activeOperativeId ??
                                        myOperatives.find(
                                          (m) =>
                                            !isIncapacitated(
                                              m.maxWounds,
                                              m.damage,
                                            ),
                                        )?.id ??
                                        myOperatives[0]?.id ??
                                        null,
                                    );
                                    setCombatWeaponId(null);
                                    setCombatModalOpen(true);
                                  }}
                                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--accent-text)] hover:border-[var(--accent)]"
                                >
                                  <Crosshair className="h-4 w-4" />
                                  <span>Tirar ataque 3D</span>
                                </button>
                              </div>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  </>
                ) : null}
              </>
            )}
          </section>
        ) : null}

        {/* Tab 3: Log y Reglas */}
        {activeTab === "logs" ? (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Real-time Action Logs */}
            <div className="flex flex-col gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                <h3 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
                  Registro en Tiempo Real ({filteredLogs.length})
                </h3>

                <select
                  aria-label="Filtrar registro"
                  value={logKindFilter}
                  onChange={(e) =>
                    setLogKindFilter(
                      e.target.value as "all" | ActionLogEntry["kind"],
                    )
                  }
                  className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-bold uppercase text-[var(--text)]"
                >
                  <option value="all">Todos los eventos</option>
                  <option value="combat">Combates</option>
                  <option value="damage">Daño y bajas</option>
                  <option value="vp">Puntos de Victoria</option>
                  <option value="round">Rondas</option>
                  <option value="action">Acciones</option>
                </select>
              </div>

              {canEdit && room.mode === "complete" ? (
                <form
                  onSubmit={handleCustomLogSubmit}
                  className="flex flex-wrap gap-2"
                >
                  <input
                    type="text"
                    maxLength={140}
                    value={customLogText}
                    onChange={(e) => setCustomLogText(e.target.value)}
                    placeholder="Apuntar jugada o ardid rapido..."
                    className="min-h-[44px] flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyAction || !customLogText.trim()}
                    className="inline-flex min-h-[44px] items-center rounded bg-[var(--accent)] px-4 text-xs font-black uppercase text-[var(--on-accent)] disabled:opacity-45"
                  >
                    Registrar
                  </button>
                </form>
              ) : null}

              {filteredLogs.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--dim)]">
                  Sin eventos registrados todavia en esta partida.
                </p>
              ) : (
                <ul className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
                  {filteredLogs.map((entry) => {
                    const meta = LOG_KIND_META[entry.kind] ?? LOG_KIND_META.system;
                    const actor = entry.playerId
                      ? playersById[entry.playerId]
                      : null;

                    return (
                      <li
                        key={entry.id}
                        className="rounded border border-[var(--border)]/70 bg-[var(--bg)] p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="tabular-nums rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-black text-[var(--amber)]">
                              PI {entry.round}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${meta.colorClass}`}
                            >
                              {meta.label}
                            </span>
                            {actor ? (
                              <span
                                className="font-bold"
                                style={{ color: actor.colorHex }}
                              >
                                {actor.displayName}
                              </span>
                            ) : null}
                          </div>
                          <span className="tabular-nums text-[11px] text-[var(--dim)]">
                            {formatTimeShort(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-[var(--text)]">
                          {entry.summary}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Quick Rules Accordion + Sheet Image */}
            <div className="flex flex-col gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                <h3 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
                  Reglas Breves KT24
                </h3>
                <button
                  type="button"
                  onClick={() => setShowRulesSheetLightbox(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--accent-text)] hover:border-[var(--accent)]"
                >
                  <Eye className="h-4 w-4" />
                  <span>Ampliar lamina</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowRulesSheetLightbox(true)}
                className="group relative overflow-hidden rounded border border-[var(--border)] bg-[var(--bg)] text-left focus:border-[var(--accent)]"
              >
                <img
                  src={QUICK_RULES_SHEET_URL}
                  alt="Hoja oficial de reglas breves de Kill Team"
                  loading="lazy"
                  className="max-h-48 w-full object-cover object-top opacity-90 transition-opacity group-hover:opacity-100"
                />
                <span className="absolute bottom-2 right-2 rounded bg-[#070606]/90 px-2.5 py-1 text-[11px] font-bold uppercase text-[var(--text)]">
                  Tocar para ampliar
                </span>
              </button>

              <div className="flex flex-col gap-2">
                {QUICK_RULES_SECTIONS.map((section) => (
                  <details
                    key={section.id}
                    className="group rounded border border-[var(--border)] bg-[var(--bg)]"
                  >
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-bold uppercase text-[var(--text)]">
                      <span className="flex items-center gap-2">
                        <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black text-[var(--amber)]">
                          {section.badge}
                        </span>
                        <span>{section.title}</span>
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="space-y-2 border-t border-[var(--border)] px-3 py-2.5 text-xs leading-relaxed text-[var(--dim)]">
                      {section.blocks.map((block, idx) => (
                        <div key={idx} className="space-y-1">
                          {block.heading ? (
                            <p className="font-bold uppercase text-[var(--accent-text)]">
                              {block.heading}
                            </p>
                          ) : null}
                          {block.paragraphs.map((p, pIdx) => (
                            <p key={pIdx}>{p}</p>
                          ))}
                          {block.bullets ? (
                            <ul className="list-disc space-y-1 pl-4">
                              {block.bullets.map((b, bIdx) => (
                                <li key={bIdx}>{b}</li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </details>
                ))}

                <details className="group rounded border border-[var(--border)] bg-[var(--bg)]">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-bold uppercase text-[var(--text)]">
                    <span className="flex items-center gap-2">
                      <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black text-[var(--accent-text)]">
                        PA
                      </span>
                      <span>Acciones Basicas ({CORE_ACTIONS.length})</span>
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="divide-y divide-[var(--border)]/50 border-t border-[var(--border)] px-3 py-2 text-xs">
                    {CORE_ACTIONS.map((action) => (
                      <div key={action.id} className="py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[var(--text)]">
                            {action.name}
                          </span>
                          <span className="tabular-nums rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black text-[var(--amber)]">
                            {action.apCost} PA
                          </span>
                        </div>
                        <p className="mt-1 text-[var(--dim)]">{action.summary}</p>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      {/* Fixed Bottom Action Bar (Manual Turning Point Advance & End/Rematch) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[#0c0a09]/95 px-3 py-2.5 backdrop-blur-sm sm:px-5">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
          {room.status === "finished" ? (
            <>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--amber)]">
                <Trophy className="h-4 w-4" />
                <span>Partida finalizada en Ronda {room.round}</span>
              </div>
              {!isSpectator ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(false)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50 sm:flex-none"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Revancha en un toque</span>
                </button>
              ) : null}
            </>
          ) : (
            <>
              {!isSpectator ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleAdvanceRound}
                  className={`inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded px-3 py-1.5 text-center text-[13px] font-black uppercase leading-tight tracking-normal transition-all disabled:opacity-50 sm:text-sm ${
                    allStandingActivated
                      ? "border-2 border-[var(--amber)] bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_0_20px_rgba(201,58,8,0.45)]"
                      : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
                  }`}
                >
                  <Flag className="h-4 w-4 shrink-0" />
                  <span>
                    Terminar Punto de Inflexión
                    <span className="block text-[11px] font-bold normal-case tracking-normal opacity-90">
                      {allStandingActivated ? "Todos activaron · " : ""}
                      Ronda {room.round} → {room.round + 1}
                    </span>
                  </span>
                </button>
              ) : (
                <div className="flex min-h-[44px] flex-1 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase text-[var(--dim)]">
                  Punto de Inflexión {room.round} en curso
                </div>
              )}

              {!isSpectator && (room.round >= 4 || isHost) ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => setConfirmEndOpen(true)}
                  className={`inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded px-3 text-center text-[12px] font-black uppercase leading-tight tracking-normal disabled:opacity-50 sm:text-xs ${
                    room.round >= 4
                      ? "bg-[var(--heal)] text-[var(--on-accent)]"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:border-[var(--danger)] hover:text-[var(--danger-text)]"
                  }`}
                >
                  <Trophy className="h-4 w-4" />
                  <span>Finalizar partida</span>
                </button>
              ) : null}
            </>
          )}
        </div>
      </footer>

      {/* QR Invite Modal */}
      {qrModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Codigo QR de sala ${room.code}`}
          onClick={() => setQrModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070606]/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-sm flex-col items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex w-full items-center justify-between">
              <h2 className="font-sheet text-lg font-black uppercase text-[var(--text)]">
                Invitar a Sala {room.code}
              </h2>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                aria-label="Cerrar QR"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex h-[220px] w-[220px] items-center justify-center rounded bg-[#fffaf2] p-2">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR sala ${room.code}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs font-bold text-[#070606]">
                  Generando QR...
                </span>
              )}
            </div>

            <div className="grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopyInvite("code")}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] text-xs font-bold uppercase text-[var(--text)]"
              >
                {copiedState === "code" ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--life)]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>Codigo</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInvite("link")}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] text-xs font-bold uppercase text-[var(--text)]"
              >
                {copiedState === "link" ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--life)]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>Enlace</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Initiative 3D Modal */}
      {initiativeModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Iniciativa 3D"
          onClick={() => setInitiativeModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#070606]/85 p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-t-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:rounded-lg sm:p-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2.5">
                <Dices className="h-5 w-5 text-[var(--amber)]" />
                <div>
                  <h2 className="font-sheet text-xl font-black uppercase text-[var(--text)]">
                    Tirada de Iniciativa 3D
                  </h2>
                  <p className="text-xs text-[var(--dim)]">
                    Punto de Inflexión {room.round} · Sincronizado en toda la sala
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInitiativeModalOpen(false)}
                aria-label="Cerrar iniciativa"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <WarhammerDice3D
              mode="initiative"
              initiativePlayers={initiativeEntries}
              label={`Iniciativa Ronda ${room.round}`}
              seed={`${room.id}:r${room.round}`}
              rollKey={initiativeRollKey}
            />

            {room.initiativePlayerId ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded border border-[var(--amber)] bg-[#221a0f] px-4 py-3 text-sm"
              >
                <span className="font-bold text-[var(--amber)]">
                  Gana la iniciativa:{" "}
                  {playersById[room.initiativePlayerId]?.displayName ?? "Jugador"}
                </span>
                {canEdit &&
                room.activePlayerId !== room.initiativePlayerId ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() =>
                      void runBackendAction(() =>
                        backend.updateRoom(room.code, {
                          actorPlayerId: currentPlayerId,
                          activePlayerId: room.initiativePlayerId,
                        }),
                      )
                    }
                    className="inline-flex min-h-[44px] items-center rounded bg-[var(--amber)] px-3 text-xs font-black uppercase text-[#070606]"
                  >
                    Dar primer turno
                  </button>
                ) : null}
              </div>
            ) : initiativeTied ? (
              <div
                role="status"
                className="rounded border border-[var(--danger)] bg-[#231012] px-4 py-3 text-sm font-semibold text-[var(--danger-text)]"
              >
                Empate de iniciativa. Cada jugador debe lanzar de nuevo.
              </div>
            ) : null}

            {!isSpectator ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleRollMyInitiative}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50"
                >
                  <Dices className="h-4 w-4" />
                  <span>
                    {myInitiativeRoll !== null && !initiativeTied
                      ? `Relanzar iniciativa (${myInitiativeRoll})`
                      : "Lanzar iniciativa"}
                  </span>
                </button>

                {isHost && activePlayers.length >= 2 ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleRollAllInitiative}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-black uppercase tracking-wider text-[var(--text)] hover:border-[var(--amber)] disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4 text-[var(--amber)]" />
                    <span>Tirar todos</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Combat 3D Modal */}
      <CombatModal
        open={combatModalOpen}
        onClose={() => setCombatModalOpen(false)}
        room={room}
        players={players}
        operatives={operatives}
        factionsById={factionsById}
        currentPlayerId={currentPlayerId}
        initialAttackerOperativeId={combatAttackerId}
        initialWeaponId={combatWeaponId}
        activeCombat={effectiveActiveCombat}
        onCreateCombat={handleCreateCombat}
        onResolveCombat={handleResolveCombat}
        onTriggerClash={handleTriggerClash}
      />

      {/* Quick Rules Sheet Lightbox */}
      {showRulesSheetLightbox ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hoja de reglas breves ampliada"
          onClick={() => setShowRulesSheetLightbox(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070606]/90 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92dvh] max-w-4xl overflow-auto rounded border border-[var(--border)] bg-[var(--surface)]"
          >
            <button
              type="button"
              onClick={() => setShowRulesSheetLightbox(false)}
              aria-label="Cerrar lamina de reglas"
              className="fixed right-6 top-6 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[#070606]/90 text-[var(--text)]"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={QUICK_RULES_SHEET_URL}
              alt="Hoja oficial de reglas breves Kill Team"
              className="h-auto w-full object-contain"
            />
          </div>
        </div>
      ) : null}

      {/* Confirm Finish Match Modal */}
      {confirmEndOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar fin de partida"
          onClick={() => setConfirmEndOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070606]/85 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h2 className="font-sheet text-xl font-black uppercase text-[var(--text)]">
              Finalizar Partida
            </h2>
            <p className="text-sm text-[var(--dim)]">
              Se mostrara el marcador final de la sala {room.code} y podran iniciar una revancha en un toque guardando el resultado en el historial.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmEndOpen(false)}
                className="inline-flex min-h-[44px] items-center rounded border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold uppercase text-[var(--dim)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={handleFinishMatch}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--heal)] px-5 text-xs font-black uppercase text-[var(--on-accent)]"
              >
                <Trophy className="h-4 w-4" />
                <span>Confirmar fin</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Match Finished Summary Overlay */}
      {room.status === "finished" ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Resultado final de partida"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#070606]/88 p-4 pb-20"
        >
          <div className="clip-corner flex max-h-[85dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto border-2 border-[var(--amber)] bg-[var(--surface)] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-[var(--amber)]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[var(--amber)]">
                    Batalla Concluida · Ronda {room.round}
                  </p>
                  <h2 className="font-sheet text-2xl font-black uppercase text-[var(--text)]">
                    Marcador Final
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenHistory("history")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--text)]"
              >
                <History className="h-4 w-4 text-[var(--amber)]" />
                <span>Historial</span>
              </button>
            </div>

            <ul className="flex flex-col gap-2.5">
              {standingsSorted.map((p, index) => {
                const faction = factionsById[p.factionId];
                const pOps = operativesByPlayer[p.id] ?? [];
                const eliminated = pOps.filter((o) =>
                  isIncapacitated(o.maxWounds, o.damage),
                ).length;

                return (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--bg)] p-3"
                    style={{
                      borderLeftWidth: "4px",
                      borderLeftColor: p.colorHex,
                    }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-sheet tabular-nums text-xl font-black text-[var(--amber)]">
                        #{index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[var(--text)]">
                          {p.displayName}
                        </p>
                        <p className="text-xs text-[var(--dim)]">
                          {faction?.name ?? p.factionId} · {eliminated}/
                          {pOps.length} bajas
                        </p>
                      </div>
                    </div>

                    <span className="font-sheet tabular-nums shrink-0 rounded bg-[var(--surface-2)] px-3 py-1.5 text-xl font-black text-[var(--amber)]">
                      {p.victoryPoints} VP
                    </span>
                  </li>
                );
              })}
            </ul>

            {!isSpectator ? (
              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(false)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Revancha en un toque</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(true)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-bold uppercase text-[var(--text)] hover:border-[var(--amber)] disabled:opacity-50"
                >
                  <Zap className="h-4 w-4 text-[var(--amber)]" />
                  <span>Revancha rapida</span>
                </button>

                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold uppercase text-[var(--dim)] hover:text-[var(--text)]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Salir</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onLeaveRoom}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold uppercase text-[var(--text)]"
              >
                <LogOut className="h-4 w-4" />
                <span>Salir de la sala</span>
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
