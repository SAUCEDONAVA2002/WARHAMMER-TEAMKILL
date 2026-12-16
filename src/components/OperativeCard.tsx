import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  HeartPulse,
  Pencil,
  Shield,
  Skull,
  Swords,
  X,
  Zap,
} from "lucide-react";
import { CORE_ACTIONS, lookupWeaponRule, type WeaponRuleGlossaryItem } from "../data/glossary";
import { getEffectiveHit, getEffectiveStats } from "../lib/kt24Rules";
import type {
  BroadcastFxEvent,
  OperativeState,
  OperativeTemplate,
  RoomMode,
  WeaponProfile,
} from "../types/game";
import { MiniatureViewer3D } from "./MiniatureViewer3D";

export interface OperativeCardProps {
  operative: OperativeState;
  template: OperativeTemplate;
  factionName: string;
  factionColor: string;
  allegiance: "Imperium" | "Caos" | "Xenos";
  mode: RoomMode;
  canEdit: boolean;
  isActive: boolean;
  canReact: boolean;
  fxEvent?: BroadcastFxEvent | null;
  onDamage: (delta: number) => void;
  onSetDamage: (damage: number) => void;
  onToggleActivated: () => void;
  onToggleReaction: () => void;
  onToggleOrder: () => void;
  onAdjustApl: (delta: number) => void;
  onSpendAction: (actionName: string, apCost: number) => void;
  onRename: (newName: string) => void;
  onSetActive: () => void;
  onAttackWithWeapon: (weapon: WeaponProfile) => void;
}

interface FloatingBadgeState {
  key: number;
  text: string;
  kind: "damage" | "heal";
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "KT"
  );
}

export function OperativeCard({
  operative,
  template,
  factionName,
  factionColor,
  allegiance,
  mode,
  canEdit,
  isActive,
  canReact,
  fxEvent,
  onDamage,
  onSetDamage,
  onToggleActivated,
  onToggleReaction,
  onToggleOrder,
  onAdjustApl,
  onSpendAction,
  onRename,
  onSetActive,
  onAttackWithWeapon,
}: OperativeCardProps) {
  const stats = useMemo(
    () => getEffectiveStats(template, operative),
    [template, operative],
  );

  const [imgError, setImgError] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(operative.customName);
  const [showGlossary, setShowGlossary] = useState(false);
  const [show3DModal, setShow3DModal] = useState(false);

  const [shakeClass, setShakeClass] = useState<"" | "animate-battle-shake" | "animate-battle-shake-strong">("");
  const [flashKind, setFlashKind] = useState<"" | "red" | "green">("");
  const [floatBadge, setFloatBadge] = useState<FloatingBadgeState | null>(null);
  const [checkPopKey, setCheckPopKey] = useState(0);

  const prevDamageRef = useRef(operative.damage);
  const prevActivatedRef = useRef(operative.activated);
  const prevReactedRef = useRef(operative.reacted);
  const lastFxTimestampRef = useRef<number>(0);

  const displayName = operative.customName.trim() || template.name;
  const portraitSrc = operative.portraitUrl || template.portraitUrl;
  const apRemaining = Math.max(0, stats.apl - operative.apSpent);

  useEffect(() => {
    setDraftName(operative.customName);
  }, [operative.customName]);

  useEffect(() => {
    setImgError(false);
  }, [portraitSrc]);

  const triggerDamageFx = (amount: number, strong: boolean) => {
    const now = Date.now();
    setShakeClass(strong ? "animate-battle-shake-strong" : "animate-battle-shake");
    setFlashKind("red");
    setFloatBadge({ key: now, text: `-${Math.abs(amount)}`, kind: "damage" });
  };

  const triggerHealFx = (amount: number) => {
    const now = Date.now();
    setFlashKind("green");
    setFloatBadge({ key: now, text: `+${Math.abs(amount)}`, kind: "heal" });
  };

  useEffect(() => {
    if (!shakeClass && !flashKind) return;
    const timer = window.setTimeout(() => {
      setShakeClass("");
      setFlashKind("");
    }, 620);
    return () => window.clearTimeout(timer);
  }, [shakeClass, flashKind]);

  useEffect(() => {
    if (!floatBadge) return;
    const timer = window.setTimeout(() => {
      setFloatBadge(null);
    }, 860);
    return () => window.clearTimeout(timer);
  }, [floatBadge]);

  useEffect(() => {
    const prev = prevDamageRef.current;
    if (operative.damage !== prev) {
      const delta = operative.damage - prev;
      prevDamageRef.current = operative.damage;
      if (delta > 0) {
        triggerDamageFx(delta, delta >= 4 || stats.incapacitated);
      } else {
        triggerHealFx(Math.abs(delta));
      }
    }
  }, [operative.damage, stats.incapacitated]);

  useEffect(() => {
    if (operative.activated !== prevActivatedRef.current) {
      prevActivatedRef.current = operative.activated;
      setCheckPopKey((k) => k + 1);
    }
  }, [operative.activated]);

  useEffect(() => {
    if (operative.reacted !== prevReactedRef.current) {
      prevReactedRef.current = operative.reacted;
      setCheckPopKey((k) => k + 1);
    }
  }, [operative.reacted]);

  useEffect(() => {
    if (!fxEvent || fxEvent.targetOperativeId !== operative.id) return;
    if (fxEvent.timestamp <= lastFxTimestampRef.current) return;
    lastFxTimestampRef.current = fxEvent.timestamp;

    if (fxEvent.type === "damage" || fxEvent.type === "wounded" || fxEvent.type === "incapacitated") {
      const amount = Math.max(1, fxEvent.amount ?? 1);
      triggerDamageFx(amount, fxEvent.type === "incapacitated" || amount >= 4);
    } else if (fxEvent.type === "heal") {
      triggerHealFx(Math.max(1, fxEvent.amount ?? 1));
    }
  }, [fxEvent, operative.id]);

  useEffect(() => {
    if (!show3DModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShow3DModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show3DModal]);

  const weaponGlossaryItems = useMemo(() => {
    const seen = new Map<string, { label: string; entry: WeaponRuleGlossaryItem }>();
    for (const weapon of template.weapons) {
      for (const rawRule of weapon.rules) {
        const match = lookupWeaponRule(rawRule);
        if (match && !seen.has(match.entry.key)) {
          seen.set(match.entry.key, match);
        }
      }
    }
    return Array.from(seen.values());
  }, [template.weapons]);

  const handleSegmentClick = (woundIndex: number) => {
    if (!canEdit) return;
    const targetRemaining =
      woundIndex === stats.remainingWounds ? woundIndex - 1 : woundIndex;
    const clampedRemaining = Math.max(0, Math.min(stats.maxWounds, targetRemaining));
    onSetDamage(stats.maxWounds - clampedRemaining);
  };

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== operative.customName) {
      onRename(trimmed);
    } else {
      setDraftName(operative.customName);
    }
    setEditingName(false);
  };

  const cardBorderClass = stats.incapacitated
    ? "border-[var(--danger)]/70 opacity-85"
    : isActive
      ? "border-[var(--accent-text)] shadow-[0_0_0_1px_var(--accent),0_10px_28px_rgba(201,58,8,0.22)]"
      : stats.wounded
        ? "border-[var(--danger)] shadow-[0_0_0_1px_rgba(185,44,50,0.45)]"
        : "border-[var(--border)]";

  const showReactionControl = canReact || operative.reacted;

  return (
    <>
      <article
        className={`relative overflow-hidden rounded-[var(--radius)] border bg-[var(--surface)] transition-colors ${cardBorderClass} ${shakeClass}`}
        aria-label={`Agente ${displayName}`}
      >
        {flashKind === "red" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[var(--danger)] animate-flash-red"
          />
        )}
        {flashKind === "green" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[var(--heal)] animate-flash-green"
          />
        )}

        {floatBadge && (
          <div
            key={floatBadge.key}
            aria-live="polite"
            className={`pointer-events-none absolute right-4 top-3 z-30 rounded px-2.5 py-1 text-lg font-black tabular-nums shadow-lg animate-float-damage ${
              floatBadge.kind === "damage"
                ? "bg-[var(--danger)] text-[var(--text)]"
                : "bg-[var(--heal)] text-[var(--text)]"
            }`}
          >
            {floatBadge.text}
          </div>
        )}

        <div
          className="h-1 w-full"
          style={{
            background: stats.incapacitated
              ? "var(--danger)"
              : isActive
                ? "var(--accent)"
                : factionColor,
          }}
        />

        <div className="p-3 sm:p-4">
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <div
                className={`relative h-20 w-20 overflow-hidden rounded-[var(--radius)] border-2 bg-[var(--surface-2)] sm:h-24 sm:w-24 ${
                  stats.wounded || stats.incapacitated
                    ? "border-[var(--danger)] ring-2 ring-[var(--danger)]/50"
                    : isActive
                      ? "border-[var(--accent-text)]"
                      : "border-[var(--border)]"
                }`}
              >
                {!imgError && portraitSrc ? (
                  <img
                    src={portraitSrc}
                    alt={displayName}
                    onError={() => setImgError(true)}
                    className={`h-full w-full object-cover transition-all ${
                      stats.incapacitated ? "grayscale brightness-50 contrast-125" : ""
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-full w-full items-center justify-center text-xl font-black text-[var(--text)] ${
                      stats.incapacitated ? "grayscale brightness-50" : ""
                    }`}
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${factionColor}55, #141110 80%)`,
                    }}
                  >
                    {getInitials(displayName)}
                  </div>
                )}

                {stats.incapacitated && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
                    <span className="rounded border-2 border-[var(--danger-text)] bg-[var(--danger)]/90 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[var(--text)] shadow animate-stamp-slam">
                      ELIMINADO
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShow3DModal(true)}
                className="mt-1.5 flex w-full items-center justify-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 text-xs font-bold uppercase tracking-wider text-[var(--dim)] hover:border-[var(--accent-text)] hover:text-[var(--text)]"
                aria-label={`Ver miniatura 3D de ${displayName}`}
              >
                <Box className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                3D
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {isActive && !stats.incapacitated && (
                  <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--on-accent)]">
                    EN TURNO
                  </span>
                )}
                {stats.wounded && !stats.incapacitated && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--danger)] bg-[var(--danger)]/20 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--danger-text)]">
                    <AlertTriangle className="h-3 w-3" />
                    HERIDO (MOV -2&quot;, IMP +1)
                  </span>
                )}
                {stats.incapacitated && (
                  <span className="inline-flex items-center gap-1 rounded border border-[var(--danger)] bg-[var(--danger)]/25 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--danger-text)]">
                    <Skull className="h-3 w-3" />
                    INCAPACITADO
                  </span>
                )}
              </div>

              <div className="mt-1 flex items-center gap-1.5">
                {editingName ? (
                  <div className="flex w-full flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename();
                        if (e.key === "Escape") {
                          setDraftName(operative.customName);
                          setEditingName(false);
                        }
                      }}
                      maxLength={36}
                      aria-label="Nombre del agente"
                      className="min-w-0 flex-1 rounded border border-[var(--accent-text)] bg-[var(--bg)] px-2.5 text-sm font-bold text-[var(--text)] focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={commitRename}
                      className="rounded bg-[var(--accent)] px-3 text-xs font-bold uppercase text-[var(--on-accent)]"
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(operative.customName);
                        setEditingName(false);
                      }}
                      className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-xs font-bold text-[var(--dim)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <h3 className="font-sheet break-words text-lg font-black uppercase tracking-wide text-[var(--text)] sm:text-xl">
                      {displayName}
                    </h3>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingName(true)}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-transparent text-[var(--dim)] hover:border-[var(--border)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                        aria-label={`Renombrar ${displayName}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--dim)]">
                <span className="font-semibold text-[var(--amber)]">{template.role}</span>
                <span aria-hidden="true">/</span>
                <span>{factionName}</span>
                {canEdit && !isActive && !stats.incapacitated && (
                  <button
                    type="button"
                    onClick={onSetActive}
                    className="ml-auto rounded border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)] hover:border-[var(--accent-text)] hover:text-[var(--text)]"
                  >
                    Activar turno
                  </button>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
                <div className="rounded border border-[var(--border)]/70 bg-[var(--bg)] px-1.5 py-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                    LPA
                  </div>
                  <div className="text-base font-black tabular-nums text-[var(--text)]">
                    {stats.apl}
                  </div>
                </div>
                <div
                  className={`rounded border px-1.5 py-1 ${
                    stats.wounded
                      ? "border-[var(--danger)] bg-[var(--danger)]/15"
                      : "border-[var(--border)]/70 bg-[var(--bg)]"
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                    MOV
                  </div>
                  <div
                    className={`text-base font-black tabular-nums ${
                      stats.wounded ? "text-[var(--danger-text)]" : "text-[var(--text)]"
                    }`}
                  >
                    {stats.mov}&quot;
                  </div>
                </div>
                <div className="rounded border border-[var(--border)]/70 bg-[var(--bg)] px-1.5 py-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                    SAL
                  </div>
                  <div className="text-base font-black tabular-nums text-[var(--text)]">
                    {stats.save}+
                  </div>
                </div>
                <div
                  className={`rounded border px-1.5 py-1 ${
                    stats.incapacitated
                      ? "border-[var(--danger)] bg-[var(--danger)]/20"
                      : stats.wounded
                        ? "border-[var(--amber)]/70 bg-[var(--amber)]/10"
                        : "border-[var(--border)]/70 bg-[var(--bg)]"
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                    HER
                  </div>
                  <div
                    className={`text-base font-black tabular-nums ${
                      stats.incapacitated
                        ? "text-[var(--danger-text)]"
                        : stats.wounded
                          ? "text-[var(--amber)]"
                          : "text-[var(--life)]"
                    }`}
                  >
                    {stats.remainingWounds}/{stats.maxWounds}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded border border-[var(--border)]/70 bg-[var(--bg)] p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[var(--dim)]">
                Heridas
              </span>
              <span className="font-black tabular-nums text-[var(--text)]">
                {stats.remainingWounds} / {stats.maxWounds}
              </span>
            </div>

            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${Math.min(stats.maxWounds, 18)}, minmax(0, 1fr))`,
              }}
              role="group"
              aria-label={`Barra de heridas de ${displayName}`}
            >
              {Array.from({ length: stats.maxWounds }, (_, index) => {
                const woundNumber = index + 1;
                const filled = woundNumber <= stats.remainingWounds;
                const fillColor = stats.wounded
                  ? "bg-[var(--danger)] border-[var(--danger-text)]/60"
                  : "bg-[var(--life)] border-[var(--life)]";
                return (
                  <button
                    key={woundNumber}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleSegmentClick(woundNumber)}
                    aria-label={`Fijar ${woundNumber} heridas restantes`}
                    className={`h-7 min-h-[28px] rounded-[3px] border transition-colors ${
                      filled
                        ? fillColor
                        : "border-[var(--border)]/60 bg-[var(--surface-2)]"
                    } ${canEdit ? "cursor-pointer hover:brightness-110" : "cursor-default"}`}
                  />
                );
              })}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canEdit || stats.incapacitated}
                onClick={() => onDamage(1)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--danger)]/20 px-3 text-sm font-black uppercase tracking-wider text-[var(--text)] hover:bg-[var(--danger)]/35 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Swords className="h-4 w-4 text-[var(--danger-text)]" />
                Daño
              </button>
              <button
                type="button"
                disabled={!canEdit || operative.damage <= 0}
                onClick={() => onDamage(-1)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius)] border border-[var(--heal)] bg-[var(--heal)]/25 px-3 text-sm font-black uppercase tracking-wider text-[var(--text)] hover:bg-[var(--heal)]/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <HeartPulse className="h-4 w-4 text-[var(--life)]" />
                Curar
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={!canEdit || stats.incapacitated}
              onClick={onToggleOrder}
              className={`flex items-center justify-between rounded-[var(--radius)] border px-3 text-xs font-black uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                operative.orderState === "engage"
                  ? "border-[var(--accent)] bg-[var(--accent)]/20 text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {operative.orderState === "engage" ? (
                  <Eye className="h-4 w-4 text-[var(--accent-text)]" />
                ) : (
                  <EyeOff className="h-4 w-4 text-[var(--amber)]" />
                )}
                Orden: {operative.orderState === "engage" ? "Trabarse" : "Ocultarse"}
              </span>
              <span className="text-[10px] font-bold text-[var(--dim)]">Cambiar</span>
            </button>

            <button
              type="button"
              disabled={!canEdit || stats.incapacitated}
              onClick={onToggleActivated}
              className={`flex items-center justify-between rounded-[var(--radius)] border px-3 text-xs font-black uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                operative.activated
                  ? "border-[var(--heal)] bg-[var(--heal)]/25 text-[var(--life)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent-text)]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Check
                  key={`act-${checkPopKey}`}
                  className={`h-4 w-4 ${operative.activated ? "animate-check-pop text-[var(--life)]" : "text-[var(--dim)]"}`}
                />
                {operative.activated ? "Usado (Ya jugué)" : "Ya jugué"}
              </span>
              <span className="text-[10px] font-bold uppercase text-[var(--dim)]">
                {operative.activated ? "Listo" : "Apostado"}
              </span>
            </button>
          </div>

          {showReactionControl && (
            <div className="mt-2">
              <button
                type="button"
                disabled={!canEdit || stats.incapacitated}
                onClick={onToggleReaction}
                className={`flex w-full items-center justify-between rounded-[var(--radius)] border px-3 text-xs font-black uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  operative.reacted
                    ? "border-[var(--amber)]/60 bg-[var(--amber)]/15 text-[var(--amber)]"
                    : "border-[var(--amber)] bg-[var(--amber)]/25 text-[var(--text)] hover:bg-[var(--amber)]/35"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Zap
                    key={`react-${checkPopKey}`}
                    className={`h-4 w-4 text-[var(--amber)] ${operative.reacted ? "animate-check-pop" : ""}`}
                  />
                  {operative.reacted
                    ? "Reacción (Contraacción) usada"
                    : "Reacción (Contraacción)"}
                </span>
                <span className="text-[10px] font-bold uppercase">
                  {operative.reacted ? "Marcada" : "Disponible"}
                </span>
              </button>
            </div>
          )}

          <div className="mt-3 rounded border border-[var(--border)]/70 bg-[var(--bg)] p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                  Control LPA
                  {operative.aplModifier !== 0 && (
                    <span className="ml-1.5 text-[var(--amber)]">
                      ({operative.aplModifier > 0 ? `+${operative.aplModifier}` : operative.aplModifier})
                    </span>
                  )}
                </div>
                {mode === "complete" && (
                  <div className="text-xs text-[var(--dim)] tabular-nums">
                    PA disponibles:{" "}
                    <strong className="text-[var(--amber)]">
                      {apRemaining} / {stats.apl}
                    </strong>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canEdit || stats.incapacitated || operative.aplModifier <= -1}
                  onClick={() => onAdjustApl(-1)}
                  className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-black text-[var(--text)] hover:border-[var(--accent-text)] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Reducir LPA de ${displayName}`}
                >
                  -1
                </button>
                <span className="min-w-[2rem] text-center text-sm font-black tabular-nums text-[var(--text)]">
                  {stats.apl}
                </span>
                <button
                  type="button"
                  disabled={!canEdit || stats.incapacitated || operative.aplModifier >= 1}
                  onClick={() => onAdjustApl(1)}
                  className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-black text-[var(--text)] hover:border-[var(--accent-text)] disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={`Aumentar LPA de ${displayName}`}
                >
                  +1
                </button>
              </div>
            </div>

            {mode === "complete" && (
              <div className="mt-2.5 border-t border-[var(--border)]/50 pt-2.5">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
                  Acciones rápidas (gasto PA)
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {CORE_ACTIONS.map((action) => {
                    const cantAfford = action.apCost > 0 && apRemaining < action.apCost;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        disabled={!canEdit || stats.incapacitated || cantAfford}
                        onClick={() => onSpendAction(action.name, action.apCost)}
                        title={action.summary}
                        className="flex min-h-[48px] items-center justify-between gap-1 rounded border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-left text-xs font-bold leading-tight text-[var(--text)] hover:border-[var(--accent-text)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span>{action.name}</span>
                        <span className="shrink-0 rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-black tabular-nums text-[var(--amber)]">
                          {action.apCost} PA
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                Armamento
              </h4>
              {stats.wounded && (
                <span className="text-[11px] font-bold text-[var(--danger-text)]">
                  Impacto ajustado +1 por Herido
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {template.weapons.map((weapon) => {
                const effectiveHit = getEffectiveHit(weapon.hit, stats.wounded);
                const hitWorsened = effectiveHit !== weapon.hit;
                return (
                  <div
                    key={weapon.id}
                    className="rounded border border-[var(--border)]/70 bg-[var(--bg)] p-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {weapon.kind === "ranged" ? (
                            <Crosshair className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
                          ) : (
                            <Swords className="h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                          )}
                          <span className="text-sm font-bold text-[var(--text)]">
                            {weapon.name}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums text-[var(--dim)]">
                          <span>
                            ATQ <strong className="text-[var(--text)]">{weapon.atk}</strong>
                          </span>
                          <span>
                            IMP{" "}
                            <strong
                              className={
                                hitWorsened ? "text-[var(--danger-text)]" : "text-[var(--text)]"
                              }
                            >
                              {effectiveHit}+
                            </strong>
                            {hitWorsened && (
                              <span className="ml-1 text-[10px] text-[var(--dim)] line-through">
                                {weapon.hit}+
                              </span>
                            )}
                          </span>
                          <span>
                            DAÑ{" "}
                            <strong className="text-[var(--text)]">
                              {weapon.dmgNormal}/{weapon.dmgCrit}
                            </strong>
                          </span>
                        </div>
                        {weapon.rules.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {weapon.rules.map((rule) => (
                              <span
                                key={`${weapon.id}-${rule}`}
                                className="rounded border border-[var(--border)]/70 bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--dim)]"
                              >
                                {rule}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={stats.incapacitated}
                        onClick={() => onAttackWithWeapon(weapon)}
                        className="shrink-0 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent)]/20 px-3 text-xs font-black uppercase tracking-wider text-[var(--text)] hover:bg-[var(--accent)]/35 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Lanzar ataque 3D con ${weapon.name}`}
                      >
                        Atacar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {(weaponGlossaryItems.length > 0 || template.rules.length > 0) && (
            <div className="mt-3 border-t border-[var(--border)]/60 pt-2">
              <button
                type="button"
                onClick={() => setShowGlossary((prev) => !prev)}
                aria-expanded={showGlossary}
                className="flex w-full items-center justify-between rounded border border-[var(--border)]/70 bg-[var(--surface-2)] px-3 text-xs font-bold uppercase tracking-wider text-[var(--dim)] hover:text-[var(--text)]"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[var(--amber)]" />
                  Reglas y glosario ({weaponGlossaryItems.length + template.rules.length})
                </span>
                {showGlossary ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>

              {showGlossary && (
                <div className="mt-2 space-y-2 rounded border border-[var(--border)]/70 bg-[var(--bg)] p-2.5 text-xs">
                  {template.rules.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--accent-text)]">
                        <Shield className="h-3.5 w-3.5" />
                        Habilidades del agente
                      </div>
                      {template.rules.map((rule) => (
                        <div
                          key={rule.name}
                          className="rounded border border-[var(--border)]/50 bg-[var(--surface)] p-2"
                        >
                          <div className="flex items-center justify-between gap-2 font-bold text-[var(--text)]">
                            <span>{rule.name}</span>
                            {rule.apCost !== undefined && (
                              <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-black text-[var(--amber)]">
                                {rule.apCost} PA
                              </span>
                            )}
                          </div>
                          <p className="mt-1 leading-relaxed text-[var(--dim)]">
                            {rule.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {weaponGlossaryItems.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-black uppercase tracking-wider text-[var(--amber)]">
                        Reglas de armas
                      </div>
                      {weaponGlossaryItems.map(({ entry }) => (
                        <div
                          key={entry.key}
                          className="rounded border border-[var(--border)]/50 bg-[var(--surface)] p-2"
                        >
                          <div className="font-bold text-[var(--text)]">
                            {entry.name}{" "}
                            <span className="font-normal text-[var(--dim)]">
                              ({entry.patternHint})
                            </span>
                          </div>
                          <p className="mt-0.5 font-semibold text-[var(--amber)]">
                            {entry.shortSummary}
                          </p>
                          <p className="mt-0.5 leading-relaxed text-[var(--dim)]">
                            {entry.officialRule}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </article>

      {show3DModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Visor 3D de ${displayName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShow3DModal(false);
          }}
        >
          <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border)]/70 pb-2.5">
              <div>
                <h3 className="font-sheet text-lg font-black uppercase tracking-wide text-[var(--text)]">
                  {displayName}
                </h3>
                <p className="text-xs text-[var(--dim)]">
                  {template.role} / {factionName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShow3DModal(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent-text)]"
                aria-label="Cerrar visor 3D"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <MiniatureViewer3D
              operative={template}
              factionName={factionName}
              factionColor={factionColor}
              allegiance={allegiance}
              portraitUrl={portraitSrc}
              wounded={stats.wounded}
              incapacitated={stats.incapacitated}
            />
          </div>
        </div>
      )}
    </>
  );
}
