import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Menu,
  Copy,
  Crosshair,
  Dices,
  Eye,
  Flag,
  History,
  Link2,
  LogOut,
  Minus,
  Pause,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  Swords,
  Timer,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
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
import { CompactOperative } from "./CompactOperative";
import { OperativeCard } from "./OperativeCard";
import { QuickRulesPanel } from "./QuickRulesPanel";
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
  damage: { label: "Daño", colorClass: "text-[var(--danger-text)]" },
  heal: { label: "Curación", colorClass: "text-[var(--life)]" },
  incapacitated: { label: "Eliminado", colorClass: "text-[var(--danger-text)]" },
  vp: { label: "PV", colorClass: "text-[var(--amber)]" },
  cp: { label: "PM", colorClass: "text-[var(--text)]" },
  round: { label: "Ronda", colorClass: "text-[var(--text)]" },
  action: { label: "Acción", colorClass: "text-[var(--text)]" },
  combat: { label: "Combate", colorClass: "text-[var(--accent-text)]" },
  initiative: { label: "Iniciativa", colorClass: "text-[var(--text)]" },
  reaction: { label: "Reacción", colorClass: "text-[var(--life)]" },
  system: { label: "Sistema", colorClass: "text-[var(--dim)]" },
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

function PlayerAvatarBadge({
  player,
  faction,
}: {
  player: PlayerRecord;
  faction?: FactionData;
}) {
  const [avatarError, setAvatarError] = useState(false);
  const [heroError, setHeroError] = useState(false);

  const rawAvatar = player.avatarUrl?.trim() ?? "";
  const hasRealPhoto =
    Boolean(rawAvatar) &&
    !rawAvatar.startsWith("data:image/svg+xml") &&
    !avatarError;

  const fallbackMini = useMemo(() => {
    if (!faction) return null;
    return (
      faction.heroImages.find(
        (src) => !src.includes("/factions/") && !src.includes("reglas-breves"),
      ) ?? null
    );
  }, [faction]);

  useEffect(() => {
    setAvatarError(false);
  }, [player.avatarUrl]);

  useEffect(() => {
    setHeroError(false);
  }, [faction?.id]);

  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded border-2 bg-[var(--bg)]"
      style={{ borderColor: player.colorHex || faction?.accentColor || "#c93a08" }}
    >
      {hasRealPhoto ? (
        <img
          src={rawAvatar}
          alt={player.displayName}
          onError={() => setAvatarError(true)}
          className="h-full w-full object-cover"
        />
      ) : faction?.iconSvg ? (
        <span
          role="img"
          aria-label={faction.name}
          className="flex h-full w-full items-center justify-center p-2 [&>svg]:h-full [&>svg]:w-full"
          style={{
            color: player.colorHex || faction.accentColor || "var(--accent-text)",
          }}
          dangerouslySetInnerHTML={{ __html: faction.iconSvg }}
        />
      ) : fallbackMini && !heroError ? (
        <img
          src={fallbackMini}
          alt={faction?.name ?? player.displayName}
          onError={() => setHeroError(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <Shield className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
      )}
    </div>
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

function ScoreStepper({
  label,
  decLabel,
  incLabel,
  decDisabled,
  incDisabled,
  onDec,
  onInc,
  children,
}: {
  label: string;
  decLabel: string;
  incLabel: string;
  decDisabled: boolean;
  incDisabled: boolean;
  onDec: () => void;
  onInc: () => void;
  children: React.ReactNode;
}) {
  const stepClass =
    "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--border)] text-[var(--text)] hover:border-[var(--text)] disabled:opacity-35";
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-1.5">
      <span className="min-w-0 text-sm text-[var(--dim)]">{label}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" aria-label={decLabel} disabled={decDisabled} onClick={onDec} className={stepClass}>
          <Minus aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="font-sheet min-w-[3.25rem] text-center text-2xl font-bold tabular-nums text-[var(--text)]">
          {children}
        </span>
        <button type="button" aria-label={incLabel} disabled={incDisabled} onClick={onInc} className={stepClass}>
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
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
  const { room, players, logs, activeCombat, lastUndo, rulesVersion } = snapshot;

  // Cambios propios que ya se ven en pantalla y todavía se están guardando.
  const [pending, setPending] = useState<Record<string, Partial<OperativeState>>>({});
  const pendingCount = useRef<Record<string, number>>({});
  const writeChain = useRef<Promise<void>>(Promise.resolve());
  const operatives = useMemo(
    () => snapshot.operatives.map((o) => (pending[o.id] ? { ...o, ...pending[o.id] } : o)),
    [snapshot.operatives, pending],
  );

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
  const [moreOpen, setMoreOpen] = useState(false);
  const [openScoreId, setOpenScoreId] = useState<string | null>(null);
  const [logView, setLogView] = useState<"rules" | "log">("log");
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
  const [confirmKind, setConfirmKind] = useState<"endTp" | "finish" | "leave" | null>(null);
  const [undoNotice, setUndoNotice] = useState<string | null>(null);
  const [summaryHidden, setSummaryHidden] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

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

  const closeConfirm = () => {
    setConfirmKind(null);
    moreButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!qrModalOpen && !initiativeModalOpen && !confirmKind && !moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmKind) {
        setConfirmKind(null);
        moreButtonRef.current?.focus();
      } else if (initiativeModalOpen) {
        setInitiativeModalOpen(false);
      } else if (qrModalOpen) {
        setQrModalOpen(false);
      } else if (moreOpen) {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qrModalOpen, initiativeModalOpen, confirmKind, moreOpen]);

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
    if (!undoNotice) return;
    const t = window.setTimeout(() => setUndoNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [undoNotice]);

  useEffect(() => {
    if (room.status !== "finished") setSummaryHidden(false);
  }, [room.status]);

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
  const nextTurnPlayer = useMemo(() => {
    if (activePlayers.length < 2) return null;
    const idx = activePlayers.findIndex((p) => p.id === room.activePlayerId);
    return activePlayers[idx >= 0 ? (idx + 1) % activePlayers.length : 0] ?? null;
  }, [activePlayers, room.activePlayerId]);
  // Con el turno en manos de otro, pasar el turno equivale a tomarlo cuando el siguiente eres tú.
  const takesTurn = !isMyTurn && Boolean(activePlayerObj) && nextTurnPlayer?.id === currentPlayerId;
  const primaryIsEndTp = canEdit && (allStandingActivated || activePlayers.length < 2);
  // La acción principal de la barra sigue a la fase: en estrategia se pasa a tiroteo, no de turno.
  const primaryAction: "phase" | "endTp" | "pass" =
    canEdit && room.phase === "strategy" ? "phase" : primaryIsEndTp ? "endTp" : "pass";
  // Deshacer revierte el último cambio propio; solo se ofrece si el último cambio de la sala es tuyo.
  const canUndo = !isSpectator && lastUndo?.playerId === currentPlayerId;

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

  const finalHeadline = (() => {
    if (team2v2Totals) {
      if (team2v2Totals.vpA === team2v2Totals.vpB) return `Empate a ${team2v2Totals.vpA} PV`;
      return team2v2Totals.vpA > team2v2Totals.vpB
        ? `Gana el equipo A (${team2v2Totals.namesA})`
        : `Gana el equipo B (${team2v2Totals.namesB})`;
    }
    const [first, second] = standingsSorted;
    if (!first) return "Partida terminada";
    if (second && second.victoryPoints === first.victoryPoints) {
      return `Empate a ${first.victoryPoints} PV`;
    }
    return first.id === currentPlayerId ? "Has ganado" : `Gana ${first.displayName}`;
  })();

  const runBackendAction = async (fn: () => Promise<RoomSnapshot>) => {
    setActionError(null);
    setBusyAction(true);
    try {
      const next = await fn();
      onSnapshotChange(next);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Error de sincronización.",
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

  const handleUndo = async () => {
    if (!canUndo || !lastUndo) return;
    const label = lastUndo.label;
    setActionError(null);
    setBusyAction(true);
    try {
      onSnapshotChange(await backend.undoLastChange(room.code, currentPlayerId));
      setUndoNotice(`Deshecho: ${label}`);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Error de sincronización.");
    } finally {
      setBusyAction(false);
    }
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

  const writeOperative = (
    op: OperativeState,
    change: Partial<
      Pick<OperativeState, "damage" | "activated" | "reacted" | "orderState" | "aplModifier">
    >,
  ) => {
    if (!canEdit || op.playerId !== currentPlayerId) return;
    setActionError(null);
    setPending((prev) => ({ ...prev, [op.id]: { ...prev[op.id], ...change } }));
    pendingCount.current[op.id] = (pendingCount.current[op.id] ?? 0) + 1;
    // En fila: dos toques seguidos no deben pisarse.
    writeChain.current = writeChain.current.then(async () => {
      try {
        const next = await backend.updateOperative(room.code, op.id, {
          actorPlayerId: currentPlayerId,
          ...change,
        });
        onSnapshotChange(next);
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : "Error de sincronización.");
      } finally {
        pendingCount.current[op.id] -= 1;
        if (pendingCount.current[op.id] === 0) {
          setPending(({ [op.id]: _saved, ...rest }) => rest);
        }
      }
    });
  };

  const handleOperativeDamage = (op: OperativeState, delta: number) => {
    writeOperative(op, { damage: clamp(op.damage + delta, 0, op.maxWounds) });
  };

  const handleOperativeSetDamage = (op: OperativeState, damage: number) => {
    writeOperative(op, { damage: clamp(damage, 0, op.maxWounds) });
  };

  const handleToggleActivated = (op: OperativeState) => {
    writeOperative(op, { activated: !op.activated });
  };

  const handleToggleReaction = (op: OperativeState) => {
    writeOperative(op, { reacted: !op.reacted });
  };

  const handleToggleOrder = (op: OperativeState) => {
    writeOperative(op, { orderState: op.orderState === "engage" ? "conceal" : "engage" });
  };

  const handleAdjustApl = (op: OperativeState, delta: number) => {
    const nextMod = clamp(op.aplModifier + delta, -1, 1);
    if (nextMod !== op.aplModifier) writeOperative(op, { aplModifier: nextMod });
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
    setConfirmKind(null);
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

      {/* Cabecera fija: de quién es el turno y las pestañas, visibles a cualquier altura de scroll */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg)]">
        {/* En horizontal (poca altura) turno y pestañas comparten una sola fila */}
        <div className="mx-auto w-full max-w-6xl px-3 sm:px-5 [@media(max-height:500px)]:flex [@media(max-height:500px)]:items-end [@media(max-height:500px)]:gap-4">
          <div className="flex min-h-[56px] items-center gap-3 py-1.5 [@media(max-height:500px)]:min-h-[48px] [@media(max-height:500px)]:min-w-0 [@media(max-height:500px)]:flex-1 [@media(max-height:500px)]:self-center">
            <span
              aria-hidden="true"
              className="h-9 w-1 shrink-0 rounded-full"
              style={{ backgroundColor: activePlayerObj?.colorHex ?? "var(--border)" }}
            />
            <div role="status" aria-live="polite" className="min-w-0 flex-1">
              <p
                className={`font-sheet break-words text-xl font-bold leading-tight ${
                  isMyTurn ? "text-[var(--life)]" : "text-[var(--text)]"
                }`}
              >
                {room.status === "finished"
                  ? "Partida terminada"
                  : isMyTurn
                    ? "Te toca"
                    : activePlayerObj
                      ? `Turno de ${activePlayerObj.displayName}`
                      : "Turno sin asignar"}
              </p>
              <p className="text-sm text-[var(--dim)] tabular-nums">
                Punto de inflexión {room.round} de 4 ·{" "}
                {room.phase === "strategy" ? "Estrategia" : "Tiroteo"}
              </p>
            </div>

            {connectionState !== "connected" ? (
              <span
                role="status"
                className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${connectionBadge.textClass}`}
              >
                <connectionBadge.Icon
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    connectionState === "reconnecting" && !prefersReducedMotion ? "animate-spin" : ""
                  }`}
                />
                {connectionState === "reconnecting" ? "Reconectando" : "Sin conexión"}
              </span>
            ) : null}

            {timerEnabled ? (
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={`${formatTimerClock(timerRemaining)} de temporizador. ${
                  timerRunning ? "Pausar" : "Reanudar"
                }`}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-[var(--border)] px-2.5 font-sheet text-lg font-bold tabular-nums ${
                  timerRemaining === 0 ? "text-[var(--amber)]" : "text-[var(--text)]"
                }`}
              >
                {timerRunning ? (
                  <Pause aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Play aria-hidden="true" className="h-4 w-4" />
                )}
                {formatTimerClock(timerRemaining)}
              </button>
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="Secciones del tablero"
            className="-mb-px grid grid-cols-3 [@media(max-height:500px)]:w-[26rem] [@media(max-height:500px)]:shrink-0"
          >
            {(
              [
                ["command", isSpectator ? "Comandos" : "Mi comando"],
                ["rivals", rivals.length > 1 ? `Rivales (${rivals.length})` : "Rival"],
                ["logs", "Registro y reglas"],
              ] as const
            ).map(([tab, label], index, all) => (
              <button
                key={tab}
                id={`pestana-${tab}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls="panel-tablero"
                tabIndex={activeTab === tab ? 0 : -1}
                onClick={() => setActiveTab(tab)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  const next = all[(index + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
                  if (!next) return;
                  setActiveTab(next[0]);
                  document.getElementById(`pestana-${next[0]}`)?.focus();
                }}
                className={`min-h-[44px] border-b-[3px] px-1 text-center text-sm font-semibold leading-tight ${
                  activeTab === tab
                    ? "border-[var(--accent)] text-[var(--text)]"
                    : "border-transparent text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-3 py-3 sm:px-5">
        {isSpectator ? (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-[var(--dim)]"
          >
            <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
            Miras como espectador: ves todo en tiempo real, sin poder cambiar nada.
          </p>
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded border border-[var(--danger)] bg-[#231012] px-3 py-2 text-sm text-[var(--text)]"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--danger-text)]" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Cerrar error"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {canEdit && room.phase === "strategy" && activeTab === "command" ? (
          <section
            aria-label="Fase de estrategia"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded border border-[var(--border-subtle)] bg-[var(--surface)] p-3"
          >
            <p className="min-w-[12rem] flex-1 text-sm text-[var(--dim)]">
              <strong className="font-semibold text-[var(--text)]">Fase de estrategia.</strong>{" "}
              Tirad la iniciativa y usad los ardides. Después, «Pasar a tiroteo» abajo.
            </p>
            <button
              type="button"
              onClick={() => setInitiativeModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
            >
              <Dices aria-hidden="true" className="h-4 w-4" />
              Tirar iniciativa
            </button>
          </section>
        ) : null}

        {/* Marcador: una fila por jugador, el propio se edita al tocarlo */}
        <section
          aria-label="Marcador"
          className={`flex-col gap-2 ${activeTab === "logs" ? "hidden" : "flex"}`}
        >
          {team2v2Totals ? (
            <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-[var(--dim)] tabular-nums">
              <span className="min-w-0 break-words">
                Equipo A ({team2v2Totals.namesA}):{" "}
                <strong className="text-[var(--amber)]">{team2v2Totals.vpA} PV</strong>
              </span>
              <span className="min-w-0 break-words">
                Equipo B ({team2v2Totals.namesB}):{" "}
                <strong className="text-[var(--amber)]">{team2v2Totals.vpB} PV</strong>
              </span>
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {activePlayers.map((player) => {
              const faction = factionsById[player.factionId];
              const isMe = player.id === currentPlayerId;
              const hasInitiative = room.initiativePlayerId === player.id;
              const playerOps = operativesByPlayer[player.id] ?? [];
              const standingCount = playerOps.filter(
                (o) => !isIncapacitated(o.maxWounds, o.damage),
              ).length;
              const editable = canEdit && isMe;
              const open = editable && openScoreId === player.id;
              const vpPop = vpPopPlayerId === player.id;

              return (
                <button
                  key={player.id}
                  type="button"
                  aria-expanded={editable ? open : undefined}
                  aria-controls={editable ? "marcador-propio" : undefined}
                  onClick={() => {
                    if (editable) {
                      setOpenScoreId((prev) => (prev === player.id ? null : player.id));
                    } else if (!isMe) {
                      setSelectedRivalId(player.id);
                      setActiveTab("rivals");
                    }
                  }}
                  className={`flex min-h-[64px] min-w-0 flex-col justify-between gap-1 rounded border px-2.5 py-2 text-left ${
                    open
                      ? "border-[var(--text)] bg-[var(--surface-2)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: player.colorHex || "var(--accent)" }}
                    />
                    <span className="min-w-0 break-words font-sheet text-[15px] font-bold leading-tight text-[var(--text)]">
                      {player.displayName}
                      {isMe ? " (tú)" : ""}
                    </span>
                    {hasInitiative ? (
                      <Award
                        aria-label="Tiene la iniciativa"
                        className="h-4 w-4 shrink-0 text-[var(--amber)]"
                      />
                    ) : null}
                    {editable ? (
                      <ChevronDown
                        aria-hidden="true"
                        className={`ml-auto h-4 w-4 shrink-0 text-[var(--dim)] transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    ) : null}
                  </span>
                  <span className="flex flex-wrap items-end justify-between gap-x-2">
                    <span className="flex items-baseline gap-2.5 tabular-nums">
                      <span className={vpPop ? "animate-vp-pop inline-block" : undefined}>
                        <span className="font-sheet text-2xl font-bold leading-none text-[var(--amber)]">
                          {Math.min(MAX_VP_TOTAL, player.victoryPoints)}
                        </span>
                        <span className="ml-0.5 text-xs text-[var(--dim)]">PV</span>
                      </span>
                      <span>
                        <span className="font-sheet text-2xl font-bold leading-none text-[var(--text)]">
                          {player.commandPoints}
                        </span>
                        <span className="ml-0.5 text-xs text-[var(--dim)]">PM</span>
                      </span>
                    </span>
                    <span className="whitespace-nowrap text-xs leading-tight text-[var(--dim)] tabular-nums">
                      {standingCount}/{playerOps.length}
                      <span className="sr-only"> agentes</span> en pie
                    </span>
                  </span>
                  <span className="sr-only">
                    {faction?.name ?? player.factionId}.{" "}
                    {editable ? "Toca para cambiar tus puntos." : "Toca para ver su comando."}
                  </span>
                </button>
              );
            })}
          </div>

          {canEdit && currentPlayer && openScoreId === currentPlayer.id ? (
            <div
              id="marcador-propio"
              className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--surface)]"
            >
              <ScoreStepper
                label="Puntos de mando"
                decLabel="Gastar 1 PM"
                incLabel="Sumar 1 PM"
                decDisabled={busyAction || currentPlayer.commandPoints <= 0}
                incDisabled={busyAction}
                onDec={() => handleAdjustCp(currentPlayer, -1)}
                onInc={() => handleAdjustCp(currentPlayer, 1)}
              >
                {currentPlayer.commandPoints}
              </ScoreStepper>

              {room.vpMode === "simple" ? (
                <ScoreStepper
                  label={`Puntos de victoria (máx. ${MAX_VP_TOTAL})`}
                  decLabel="Restar 1 PV"
                  incLabel="Sumar 1 PV"
                  decDisabled={busyAction || currentPlayer.victoryPoints <= 0}
                  incDisabled={busyAction || currentPlayer.victoryPoints >= MAX_VP_TOTAL}
                  onDec={() => handleAdjustVp(currentPlayer, -1)}
                  onInc={() => handleAdjustVp(currentPlayer, 1)}
                >
                  <input
                    type="tel"
                    inputMode="numeric"
                    aria-label="Escribe tus PV"
                    value={vpDraftByPlayer[currentPlayer.id] ?? String(currentPlayer.victoryPoints)}
                    onChange={(e) =>
                      setVpDraftByPlayer((prev) => ({
                        ...prev,
                        [currentPlayer.id]: e.target.value.replace(/[^0-9]/g, ""),
                      }))
                    }
                    onBlur={() => {
                      const raw = vpDraftByPlayer[currentPlayer.id];
                      setVpDraftByPlayer(({ [currentPlayer.id]: _draft, ...rest }) => rest);
                      if (raw !== undefined) handleSetVpDirect(currentPlayer, raw);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                    }}
                    className="font-sheet min-h-[44px] w-14 rounded border border-[var(--border)] bg-[var(--bg)] text-center text-xl font-bold tabular-nums text-[var(--amber)]"
                  />
                </ScoreStepper>
              ) : (
                <>
                  <p className="flex items-baseline justify-between px-3 py-2 text-sm text-[var(--dim)]">
                    <span>Puntos de victoria</span>
                    <span className="tabular-nums">
                      <strong className="font-sheet text-xl text-[var(--amber)]">
                        {Math.min(MAX_VP_TOTAL, currentPlayer.victoryPoints)}
                      </strong>{" "}
                      de {MAX_VP_TOTAL}
                    </span>
                  </p>
                  {(
                    [
                      { key: "critOp", label: "Op. crítica", max: 6 },
                      { key: "tacOp", label: "Op. táctica", max: 6 },
                      { key: "killOp", label: "Op. de bajas", max: 6 },
                      { key: "primaryOp", label: "Principal", max: 3 },
                    ] as const
                  ).map((cat) => {
                    const val = currentPlayer.vpBreakdown[cat.key] ?? 0;
                    return (
                      <ScoreStepper
                        key={cat.key}
                        label={cat.label}
                        decLabel={`Restar 1 a ${cat.label}`}
                        incLabel={`Sumar 1 a ${cat.label}`}
                        decDisabled={busyAction || val <= 0}
                        incDisabled={
                          busyAction || val >= cat.max || currentPlayer.victoryPoints >= MAX_VP_TOTAL
                        }
                        onDec={() => handleAdjustVpCategory(currentPlayer, cat.key, -1)}
                        onInc={() => handleAdjustVpCategory(currentPlayer, cat.key, 1)}
                      >
                        {val}
                        <span className="text-sm font-semibold text-[var(--dim)]">/{cat.max}</span>
                      </ScoreStepper>
                    );
                  })}
                </>
              )}
            </div>
          ) : null}
        </section>

        {/* Tab 1: Mi Comando (or all commands in read-only for Spectator) */}
        {activeTab === "command" ? (
          <section role="tabpanel" id="panel-tablero" aria-labelledby="pestana-command" className="flex flex-col gap-3">
            {isSpectator ? (
              activePlayers.map((player) => {
                const faction = factionsById[player.factionId];
                const playerOps = operativesByPlayer[player.id] ?? [];
                const rivalOps = getRivalOperativesFor(player.id);

                return (
                  <div key={player.id} className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <FactionMiniBadge
                          faction={faction}
                          fallbackLabel={player.factionId}
                        />
                        <h3 className="font-sheet min-w-0 break-words text-lg font-bold text-[var(--text)]">
                          {player.displayName}
                          <span className="font-normal text-[var(--dim)]"> · {faction?.name ?? player.factionId}</span>
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLibrary(player.factionId)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                      >
                        <BookOpen aria-hidden="true" className="h-4 w-4" />
                        Reglas de su facción
                      </button>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2">
                      {playerOps.map((op) => {
                        const tpl = resolveTemplateForOperative(op, faction);
                        const fxForOp =
                          latestFxEvent?.targetOperativeId === op.id
                            ? latestFxEvent
                            : null;
                        return (
                          <CompactOperative
                            key={op.id}
                            operative={op}
                            portraitUrl={op.portraitUrl || tpl.portraitUrl || ""}
                          >
                          <OperativeCard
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
                          </CompactOperative>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : currentPlayer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-[var(--dim)] tabular-nums">
                    Ya jugaron{" "}
                    <strong className="font-sheet text-lg text-[var(--text)]">
                      {myActivatedCount} de {myStandingCount}
                    </strong>{" "}
                    en pie
                  </p>

                  {myFaction && myFaction.ploys.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={showOwnPloys}
                      onClick={() => setShowOwnPloys((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                    >
                      Ardides ({myFaction.ploys.length})
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-4 w-4 transition-transform ${showOwnPloys ? "rotate-180" : ""}`}
                      />
                    </button>
                  ) : null}
                </div>

                {showOwnPloys && myFaction ? (
                  <ul className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--surface)] md:grid-cols-2 md:divide-y-0">
                    {myFaction.ploys.map((ploy) => (
                      <li key={ploy.id} className="px-3 py-2.5">
                        <p className="flex items-baseline justify-between gap-2">
                          <span className="font-sheet text-base font-bold text-[var(--text)]">
                            {ploy.name}
                          </span>
                          <span className="shrink-0 text-xs text-[var(--dim)] tabular-nums">
                            {ploy.kind === "strategy" ? "Estrategia" : "Tiroteo"} ·{" "}
                            <strong className="text-[var(--text)]">{ploy.cpCost} PM</strong>
                          </span>
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {myOperatives.length === 0 ? (
                  <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
                    Tu comando no tiene agentes en esta sala. Los agentes se eligen al crear la sala o al unirte a ella.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2">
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
                        <CompactOperative
                          key={op.id}
                          operative={op}
                          portraitUrl={op.portraitUrl || tpl.portraitUrl || ""}
                          onToggleActivated={canEdit ? () => handleToggleActivated(op) : undefined}
                          onDamage={canEdit ? (delta) => handleOperativeDamage(op, delta) : undefined}
                        >
                        <OperativeCard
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
                        </CompactOperative>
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
          <section role="tabpanel" id="panel-tablero" aria-labelledby="pestana-rivals" className="flex flex-col gap-3">
            {rivals.length === 0 ? (
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
                Aún no hay rivales en la sala. Pásales el código{" "}
                <strong className="text-[var(--text)]">{room.code}</strong>: está en Más, Invitar.
              </div>
            ) : (
              <>
                {rivals.length > 1 ? (
                  <div
                    role="tablist"
                    aria-label="Elegir rival"
                    className="flex flex-wrap gap-2"
                  >
                    {rivals.map((rival) => {
                      const selected = rival.id === selectedRival?.id;
                      return (
                        <button
                          key={rival.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setSelectedRivalId(rival.id)}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-3 text-sm font-semibold ${
                            selected
                              ? "border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]"
                              : "border-[var(--border)] text-[var(--dim)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: rival.colorHex }}
                          />
                          <span className="break-words">{rival.displayName}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {selectedRival ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <FactionMiniBadge
                          faction={selectedRivalFaction}
                          fallbackLabel={selectedRival.factionId}
                        />
                        <div className="min-w-0">
                          <h3 className="font-sheet break-words text-lg font-bold leading-tight text-[var(--text)]">
                            {selectedRival.displayName}
                            <span className="font-normal text-[var(--dim)]">
                              {" "}· {selectedRivalFaction?.name ?? selectedRival.factionId}
                            </span>
                          </h3>
                          <p className="text-sm text-[var(--dim)] tabular-nums">
                            Ya jugaron{" "}
                            <strong className="text-[var(--text)]">
                              {
                                selectedRivalOps.filter(
                                  (o) => o.activated && !isIncapacitated(o.maxWounds, o.damage),
                                ).length
                              }{" "}
                              de{" "}
                              {
                                selectedRivalOps.filter(
                                  (o) => !isIncapacitated(o.maxWounds, o.damage),
                                ).length
                              }
                            </strong>{" "}
                            en pie
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenLibrary(selectedRival.factionId)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                      >
                        <BookOpen aria-hidden="true" className="h-4 w-4" />
                        Reglas de su facción
                      </button>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2">
                      {selectedRivalOps.map((op) => {
                        const tpl = resolveTemplateForOperative(
                          op,
                          selectedRivalFaction,
                        );
                        const rivalOpsOfRival = getRivalOperativesFor(selectedRival.id);
                        const fxForOp =
                          latestFxEvent?.targetOperativeId === op.id
                            ? latestFxEvent
                            : null;

                        return (
                          <CompactOperative
                            key={op.id}
                            operative={op}
                            portraitUrl={op.portraitUrl || tpl.portraitUrl || ""}
                          >
                          <OperativeCard
                            operative={op}
                            template={tpl}
                            factionName={
                              selectedRivalFaction?.name ?? selectedRival.factionId
                            }
                            factionColor={selectedRival.colorHex}
                            allegiance={selectedRivalFaction?.allegiance ?? "Imperium"}
                            mode={room.mode}
                            canEdit={false}
                            isActive={room.activeOperativeId === op.id}
                            canReact={canCounteract(
                              selectedRivalOps,
                              rivalOpsOfRival,
                              op,
                            )}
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
                          </CompactOperative>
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
          <section role="tabpanel" id="panel-tablero" aria-labelledby="pestana-logs" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="grid grid-cols-2 rounded border border-[var(--border)] p-1 lg:hidden">
              {(
                [
                  ["log", "Registro"],
                  ["rules", "Reglas KT24"],
                ] as const
              ).map(([view, label]) => (
                <button
                  key={view}
                  type="button"
                  aria-pressed={logView === view}
                  onClick={() => setLogView(view)}
                  className={`min-h-[44px] rounded px-3 text-sm font-semibold ${
                    logView === view
                      ? "bg-[var(--surface-2)] text-[var(--text)]"
                      : "text-[var(--dim)] hover:text-[var(--text)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Registro en tiempo real */}
            <div
              className={`flex-col gap-3 lg:flex ${
                logView === "log" ? "flex" : "hidden"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-sheet text-lg font-bold text-[var(--text)]">
                  Qué ha pasado{" "}
                  <span className="font-normal text-[var(--dim)] tabular-nums">({filteredLogs.length})</span>
                </h3>

                <select
                  aria-label="Filtrar registro"
                  value={logKindFilter}
                  onChange={(e) =>
                    setLogKindFilter(
                      e.target.value as "all" | ActionLogEntry["kind"],
                    )
                  }
                  className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm text-[var(--text)]"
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
                    placeholder="Apuntar jugada o ardid rápido..."
                    className="min-h-[44px] flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] focus:border-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={busyAction || !customLogText.trim()}
                    className="inline-flex min-h-[44px] items-center rounded border border-[var(--border)] px-4 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)] disabled:opacity-45"
                  >
                    Apuntar
                  </button>
                </form>
              ) : null}

              {filteredLogs.length === 0 ? (
                <p className="rounded border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-6 text-center text-sm text-[var(--dim)]">
                  {logKindFilter === "all"
                    ? "Todavía no ha pasado nada en esta partida. Cada daño, PV y combate aparecerá aquí."
                    : "Ningún evento de este tipo. Elige «Todos los eventos» para ver el resto."}
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--surface)] lg:max-h-[460px] lg:overflow-y-auto">
                  {filteredLogs.map((entry) => {
                    const meta = LOG_KIND_META[entry.kind] ?? LOG_KIND_META.system;
                    const actor = entry.playerId
                      ? playersById[entry.playerId]
                      : null;

                    return (
                      <li key={entry.id} className="px-3 py-2.5 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-semibold text-[var(--dim)] tabular-nums">
                              PI {entry.round}
                            </span>
                            <span className={`font-bold ${meta.colorClass}`}>
                              {meta.label}
                            </span>
                            {actor ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
                                <span
                                  aria-hidden="true"
                                  className="h-2 w-2 rounded-sm"
                                  style={{ backgroundColor: actor.colorHex }}
                                />
                                {actor.displayName}
                              </span>
                            ) : null}
                          </div>
                          <span className="tabular-nums text-[var(--dim)]">
                            {formatTimeShort(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-[var(--text)]">
                          {entry.summary}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Quick Rules Panel (100% transcribed in Spanish, zero PDF) */}
            <div className={`lg:block ${logView === "rules" ? "block" : "hidden"}`}>
              <QuickRulesPanel />
            </div>
          </section>
        ) : null}
      </main>

      {/* Barra inferior: lo que se usa en cada activación queda bajo el pulgar */}
      {moreOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-20 bg-[#070606]/60"
        />
      ) : null}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg)] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto w-full max-w-6xl px-3 py-2 sm:px-5">
          {room.status === "finished" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSummaryHidden(false)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--amber)] hover:border-[var(--text)]"
              >
                <Trophy aria-hidden="true" className="h-4 w-4" />
                Ver el resultado
              </button>
              {!isSpectator ? (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(false)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-[15px] font-semibold text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50 sm:flex-none"
                >
                  <RefreshCw aria-hidden="true" className="h-4 w-4" />
                  Jugar la revancha
                </button>
              ) : null}
            </div>
          ) : (
            <>
              {moreOpen ? (
                <div
                  id="tablero-mas"
                  className="mb-2 flex max-h-[min(62dvh,520px)] flex-col gap-3 overflow-y-auto rounded border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <p className="text-xs text-[var(--dim)]">
                    Sala <strong className="text-[var(--text)] tabular-nums">{room.code}</strong> ·{" "}
                    <span className={connectionBadge.textClass}>
                      {connectionState === "connected"
                        ? "En línea"
                        : connectionState === "reconnecting"
                          ? "Reconectando"
                          : "Sin conexión"}
                    </span>
                  </p>
                  {(
                    [
                      {
                        title: "Partida",
                        items: [
                          ...(canEdit
                            ? [
                                {
                                  label: room.phase === "strategy" ? "Pasar a tiroteo" : "Volver a estrategia",
                                  icon: Zap,
                                  run: handleTogglePhase,
                                },
                              ]
                            : []),
                          { label: "Tirar iniciativa", icon: Dices, run: () => setInitiativeModalOpen(true) },
                          ...(canEdit && !primaryIsEndTp
                            ? [
                                {
                                  label: `Terminar el PI ${room.round}`,
                                  icon: Flag,
                                  run: () => setConfirmKind("endTp"),
                                },
                              ]
                            : []),
                          {
                            label: timerEnabled ? "Apagar temporizador" : "Temporizador de turno",
                            icon: Timer,
                            pressed: timerEnabled,
                            run: () => {
                              if (timerEnabled) {
                                setTimerEnabled(false);
                                setTimerRunning(false);
                              } else {
                                setTimerDuration(DEFAULT_SOFT_TIMER_SECONDS);
                                setTimerRemaining(DEFAULT_SOFT_TIMER_SECONDS);
                                setTimerEnabled(true);
                                setTimerRunning(true);
                              }
                            },
                          },
                          ...(timerEnabled
                            ? [
                                {
                                  label: "Reiniciar temporizador",
                                  icon: RotateCcw,
                                  run: () => {
                                    setTimerRemaining(timerDuration);
                                    setTimerRunning(false);
                                  },
                                },
                              ]
                            : []),
                          ...(!isSpectator && (room.round >= 4 || isHost)
                            ? [
                                {
                                  label: "Finalizar la partida",
                                  icon: Trophy,
                                  run: () => setConfirmKind("finish"),
                                },
                              ]
                            : []),
                        ],
                      },
                      {
                        title: "Sala y consulta",
                        items: [
                          { label: "Invitar con código o QR", icon: QrCode, run: () => setQrModalOpen(true) },
                          {
                            label: "Biblioteca",
                            icon: BookOpen,
                            run: () => onOpenLibrary(currentPlayer?.factionId ?? null),
                          },
                          { label: "Historial", icon: History, run: () => onOpenHistory("history") },
                          { label: "Pantalla VS", icon: Swords, run: onOpenVs },
                          {
                            label: `Versión de reglas ${rulesVersion.version || room.rulesVersion}${
                              rulesVersion.pendingReviewCount > 0
                                ? ` (${rulesVersion.pendingReviewCount} por revisar)`
                                : ""
                            }`,
                            icon: ScrollText,
                            run: () => onOpenHistory("rules"),
                          },
                          {
                            label: turnSoundEnabled ? "Aviso sonoro: activado" : "Aviso sonoro: apagado",
                            icon: turnSoundEnabled ? Volume2 : VolumeX,
                            pressed: turnSoundEnabled,
                            run: () => setTurnSoundEnabled((prev) => !prev),
                          },
                          { label: "Salir de la sala", icon: LogOut, danger: true, run: () => setConfirmKind("leave") },
                        ],
                      },
                    ] as const
                  ).map((group) => (
                    <section key={group.title} aria-label={group.title}>
                      <h2 className="mb-1.5 text-xs font-semibold text-[var(--dim)]">{group.title}</h2>
                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                        {group.items.map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            aria-pressed={"pressed" in item ? item.pressed : undefined}
                            onClick={() => {
                              setMoreOpen(false);
                              void item.run();
                            }}
                            className={`inline-flex min-h-[48px] items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg)] px-3 text-left text-sm font-semibold leading-tight hover:border-[var(--border)] disabled:opacity-45 ${
                              "danger" in item ? "text-[var(--danger-text)]" : "text-[var(--text)]"
                            }`}
                          >
                            <item.icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--dim)]" />
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}

              {undoNotice ? (
                <p role="status" className="mb-1.5 text-center text-sm text-[var(--dim)]">
                  {undoNotice}
                </p>
              ) : null}

              <div className="flex items-stretch gap-1.5 sm:justify-end">
                {!isSpectator ? (
                  <button
                    type="button"
                    disabled={busyAction || !canUndo}
                    onClick={() => void handleUndo()}
                    aria-label={
                      canUndo && lastUndo
                        ? `Deshacer: ${lastUndo.label}`
                        : "Deshacer: no hay cambios tuyos recientes"
                    }
                    className="flex min-h-[52px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-2)] disabled:opacity-40 max-[359px]:w-14"
                  >
                    <Undo2 aria-hidden="true" className="h-5 w-5" />
                    Deshacer
                  </button>
                ) : null}

                {isSpectator ? (
                  <p className="flex min-h-[52px] flex-1 items-center justify-center text-center text-sm text-[var(--dim)]">
                    Punto de inflexión {room.round} en curso
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction || !canEdit}
                    onClick={
                      primaryAction === "phase"
                        ? handleTogglePhase
                        : primaryAction === "endTp"
                          ? () => setConfirmKind("endTp")
                          : handlePassTurn
                    }
                    className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center rounded px-2 text-center leading-tight disabled:opacity-50 sm:max-w-sm ${
                      primaryAction !== "pass" || isMyTurn
                        ? "bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-95"
                        : "border border-[var(--border)] text-[var(--text)] hover:border-[var(--text)]"
                    }`}
                  >
                    <span className="font-sheet text-lg font-bold">
                      {primaryAction === "phase"
                        ? "Pasar a tiroteo"
                        : primaryAction === "endTp"
                          ? `Terminar PI ${room.round}`
                          : takesTurn
                            ? "Tomar el turno"
                            : "Pasar turno"}
                    </span>
                    <span className="text-xs">
                      {primaryAction === "phase"
                        ? "Al acabar la estrategia"
                        : primaryAction === "endTp"
                          ? allStandingActivated
                            ? "Todos los agentes ya jugaron"
                            : "Cierra la ronda"
                          : takesTurn
                            ? `Si ${activePlayerObj?.displayName ?? "el rival"} ya terminó`
                            : nextTurnPlayer
                              ? `Le toca a ${nextTurnPlayer.displayName}`
                              : ""}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCombatAttackerId(
                      room.activeOperativeId ?? myOperatives[0]?.id ?? null,
                    );
                    setCombatWeaponId(null);
                    setCombatModalOpen(true);
                  }}
                  aria-label={hasPendingCombat ? "Combate en curso: abrir" : "Abrir combate"}
                  className={`flex min-h-[52px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded text-xs font-semibold max-[359px]:w-14 ${
                    hasPendingCombat
                      ? "border-2 border-[var(--amber)] text-[var(--amber)]"
                      : "text-[var(--text)] hover:bg-[var(--surface-2)]"
                  }`}
                >
                  <Crosshair aria-hidden="true" className="h-5 w-5" />
                  Combate
                </button>

                <button
                  ref={moreButtonRef}
                  type="button"
                  aria-expanded={moreOpen}
                  aria-controls="tablero-mas"
                  onClick={() => setMoreOpen((v) => !v)}
                  className={`flex min-h-[52px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded text-xs font-semibold text-[var(--text)] max-[359px]:w-14 ${
                    moreOpen ? "bg-[var(--surface-2)]" : "hover:bg-[var(--surface-2)]"
                  }`}
                >
                  {moreOpen ? (
                    <X aria-hidden="true" className="h-5 w-5" />
                  ) : (
                    <Menu aria-hidden="true" className="h-5 w-5" />
                  )}
                  Más
                </button>
              </div>
            </>
          )}
        </div>
      </footer>

      {/* QR Invite Modal */}
      {qrModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Código QR de sala ${room.code}`}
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
                    <span>Código</span>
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

      {/* Confirmación de acciones que no se pueden deshacer */}
      {confirmKind ? (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirmar-titulo"
          aria-describedby="confirmar-texto"
          onClick={closeConfirm}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#070606]/85 p-3 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <h2 id="confirmar-titulo" className="font-sheet text-xl font-bold text-[var(--text)]">
              {confirmKind === "endTp"
                ? `¿Terminar el punto de inflexión ${room.round}?`
                : confirmKind === "finish"
                  ? "¿Finalizar la partida?"
                  : "¿Salir de la sala?"}
            </h2>
            <p id="confirmar-texto" className="text-sm leading-relaxed text-[var(--dim)]">
              {confirmKind === "endTp"
                ? `Se quitan las marcas de «Ya jugué» y de reacción de todos los agentes, cada jugador recibe sus PM y empieza la estrategia del PI ${room.round + 1}. No se puede deshacer.`
                : confirmKind === "finish"
                  ? "Se muestra el marcador final y el resultado queda en el historial. Después podréis jugar la revancha."
                  : `Este teléfono dejará de seguir la partida ${room.code}.`}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                autoFocus
                onClick={closeConfirm}
                className="inline-flex min-h-[48px] items-center justify-center rounded border border-[var(--border)] px-4 text-[15px] font-semibold text-[var(--text)] hover:border-[var(--text)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => {
                  const kind = confirmKind;
                  setConfirmKind(null);
                  if (kind === "endTp") handleAdvanceRound();
                  else if (kind === "finish") handleFinishMatch();
                  else onLeaveRoom();
                }}
                className={`inline-flex min-h-[48px] items-center justify-center rounded px-4 text-[15px] font-semibold text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50 ${
                  confirmKind === "leave" ? "bg-[var(--danger)]" : "bg-[var(--accent)]"
                }`}
              >
                {confirmKind === "endTp"
                  ? `Terminar PI ${room.round}`
                  : confirmKind === "finish"
                    ? "Finalizar"
                    : "Salir"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Match Finished Summary Overlay */}
      {room.status === "finished" && !summaryHidden ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resultado-titulo"
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#070606]/88 p-3 sm:items-center sm:p-4"
        >
          <div className="flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-lg border border-[var(--amber)] bg-[var(--surface)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
            <div className="flex items-start gap-3">
              <Trophy aria-hidden="true" className="mt-1 h-7 w-7 shrink-0 text-[var(--amber)]" />
              <div className="min-w-0">
                <h2 id="resultado-titulo" className="font-sheet break-words text-3xl font-bold leading-tight text-[var(--text)]">
                  {finalHeadline}
                </h2>
                <p className="text-sm text-[var(--dim)] tabular-nums">
                  Partida terminada en el punto de inflexión {room.round}
                </p>
              </div>
            </div>

            <ol className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)]">
              {standingsSorted.map((p, index) => {
                const faction = factionsById[p.factionId];
                const pOps = operativesByPlayer[p.id] ?? [];
                const eliminated = pOps.filter((o) =>
                  isIncapacitated(o.maxWounds, o.damage),
                ).length;

                return (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-sheet w-5 shrink-0 text-lg font-bold text-[var(--dim)] tabular-nums">
                        {index + 1}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: p.colorHex }}
                      />
                      <div className="min-w-0">
                        <p className="break-words font-semibold text-[var(--text)]">
                          {p.displayName}
                          {p.id === currentPlayerId ? " (tú)" : ""}
                        </p>
                        <p className="text-sm text-[var(--dim)]">
                          {faction?.name ?? p.factionId} · {eliminated} de {pOps.length} agentes eliminados
                        </p>
                      </div>
                    </div>
                    <span className="font-sheet shrink-0 text-2xl font-bold text-[var(--amber)] tabular-nums">
                      {p.victoryPoints}
                      <span className="ml-0.5 text-sm text-[var(--dim)]">PV</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            {!isSpectator ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(false)}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded bg-[var(--accent)] px-4 text-[15px] font-semibold text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50"
                >
                  <RefreshCw aria-hidden="true" className="h-4 w-4" />
                  Jugar la revancha
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleRematch(true)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] px-4 text-[15px] font-semibold text-[var(--text)] hover:border-[var(--text)] disabled:opacity-50"
                >
                  Revancha sin pantalla VS
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSummaryHidden(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                >
                  Ver el tablero
                </button>
                <button
                  type="button"
                  onClick={() => onOpenHistory("history")}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                >
                  <History aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
                  Historial
                </button>
              </div>
              <button
                type="button"
                onClick={onLeaveRoom}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-sm font-semibold text-[var(--danger-text)] hover:underline"
              >
                <LogOut aria-hidden="true" className="h-4 w-4" />
                Salir de la sala
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
