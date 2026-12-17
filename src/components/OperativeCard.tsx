import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Box, Eye, EyeOff, Pencil, X } from "lucide-react";
import { CORE_ACTIONS, lookupWeaponRule, type WeaponRuleGlossaryItem } from "../data/glossary";
import { getEffectiveHit, getEffectiveStats, isIncapacitated, isWounded } from "../lib/kt24Rules";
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

interface StatusBannerState {
  kind: "hurt" | "recover";
  label: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizePortraitUrl(
  operativeUrl: string | undefined,
  templateUrl: string | undefined,
): string | null {
  const raw = operativeUrl?.trim() ?? "";
  const chosen =
    !raw || raw.includes("/factions/") || raw.includes("reglas-breves")
      ? (templateUrl?.trim() ?? "")
      : raw;
  if (!chosen || chosen.includes("reglas-breves")) return null;
  return chosen;
}

export function StatIcon({ kind }: { kind: "lpa" | "mov" | "salv" | "heridas" }) {
  const paths: Record<typeof kind, string> = {
    lpa: "M12 3 L22 20 L2 20 Z",
    mov: "M3 9 L13 9 L13 4 L22 12 L13 20 L13 15 L3 15 Z",
    salv: "M12 2 L21 5 V12 C21 17 17 20.5 12 22 C7 20.5 3 17 3 12 V5 Z",
    heridas: "M12 2 C12 2 5 10.5 5 15 A7 7 0 0 0 19 15 C19 10.5 12 2 12 2 Z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
      aria-hidden="true"
    >
      <path d={paths[kind]} fill="currentColor" />
    </svg>
  );
}

function WeaponIcon({ kind }: { kind: WeaponProfile["kind"] }) {
  if (kind === "ranged") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]"
        aria-label="Arma de disparo"
        role="img"
      >
        <path
          d="M5 3 L7 3 L7.6 7 L6.4 7 Z M6.4 8.5 L7.6 8.5 L7.6 20 L6.4 20 Z M11 3 L13 3 L13.6 7 L12.4 7 Z M12.4 8.5 L13.6 8.5 L13.6 20 L12.4 20 Z M17 3 L19 3 L19.6 7 L18.4 7 Z M18.4 8.5 L19.6 8.5 L19.6 20 L18.4 20 Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]"
      aria-label="Arma de combate"
      role="img"
    >
      <path
        d="M3 11.2 L14.5 9.6 L21 4 L20.2 8.6 L15 12.4 L15.6 15 L13.4 15.6 L12.6 12.8 L5 13.6 L4.4 16 L2.4 15.4 L3 12.8 Z"
        fill="currentColor"
      />
    </svg>
  );
}

function DamageIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M12 1 L14.6 6.1 L20.2 3.4 L18.6 9 L23 11.2 L18.1 13.6 L21.2 19.2 L15.6 17.6 L13.1 23 L10.4 18.1 L4.9 21.2 L6.4 15.6 L1 14 L5.4 10.4 L2.4 4.9 L8 7 Z"
        fill="currentColor"
      />
      <path
        d="M12 8.4 C12 8.4 9.1 11.7 9.1 14 A2.9 2.9 0 0 0 14.9 14 C14.9 11.7 12 8.4 12 8.4 Z"
        fill="var(--danger)"
      />
    </svg>
  );
}

function HealIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M10 5.5 H14 V10 H18.5 V14 H14 V18.5 H10 V14 H5.5 V10 H10 Z"
        fill="currentColor"
      />
    </svg>
  );
}

function NumericInput({
  value,
  max,
  ariaLabel,
  onCommit,
  className,
}: {
  value: number;
  max: number;
  ariaLabel: string;
  onCommit: (value: number) => void;
  className: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="tel"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      aria-label={ariaLabel}
      value={draft ?? String(value)}
      onFocus={(event) => {
        setDraft(String(value));
        event.target.select();
      }}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
        setDraft(digits);
        if (digits !== "") {
          onCommit(clamp(Number(digits), 0, max));
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          (event.target as HTMLInputElement).blur();
        }
      }}
      onBlur={() => {
        if (draft === "") onCommit(0);
        setDraft(null);
      }}
      className={`bg-transparent text-center tabular-nums ${className}`}
    />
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
  const [show3DModal, setShow3DModal] = useState(false);

  const [shakeClass, setShakeClass] = useState<
    "" | "animate-battle-shake" | "animate-battle-shake-strong"
  >("");
  const [hasEntered, setHasEntered] = useState(false);
  const [flashKind, setFlashKind] = useState<"" | "red" | "green">("");
  const [floatBadge, setFloatBadge] = useState<FloatingBadgeState | null>(null);
  const [statusBanner, setStatusBanner] = useState<StatusBannerState | null>(null);
  const [downSlam, setDownSlam] = useState(false);
  const [lastCheck, setLastCheck] = useState<"" | "played" | "reaction">("");

  const prevDamageRef = useRef(operative.damage);
  const prevActivatedRef = useRef(operative.activated);
  const prevReactedRef = useRef(operative.reacted);
  const lastFxTimestampRef = useRef<number>(0);

  const displayName = operative.customName.trim() || template.name;
  const portraitSrc = useMemo(
    () => sanitizePortraitUrl(operative.portraitUrl, template.portraitUrl),
    [operative.portraitUrl, template.portraitUrl],
  );

  const damage = clamp(operative.damage, 0, stats.maxWounds);
  const remaining = stats.remainingWounds;
  const down = stats.incapacitated;
  const gravely = stats.wounded;
  const played = operative.activated;
  const reacted = operative.reacted;
  const apRemaining = Math.max(0, stats.apl - operative.apSpent);

  const barColor = down
    ? "var(--danger)"
    : remaining * 4 <= stats.maxWounds
      ? "var(--danger)"
      : gravely
        ? "var(--amber)"
        : "var(--life)";

  // Al jugar se oscurece el resto de la tarjeta; el retrato nunca se oscurece.
  const dimClass =
    played && gravely
      ? "opacity-55 saturate-[0.7] transition-opacity duration-300"
      : played
        ? "opacity-75 saturate-[0.35] transition-opacity duration-300"
        : "transition-opacity duration-300";

  useEffect(() => {
    setDraftName(operative.customName);
  }, [operative.customName]);

  useEffect(() => {
    setImgError(false);
  }, [portraitSrc]);

  useEffect(() => {
    const t = window.setTimeout(() => setHasEntered(true), 400);
    return () => window.clearTimeout(t);
  }, []);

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
    if (!statusBanner) return;
    const timer = window.setTimeout(() => {
      setStatusBanner(null);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [statusBanner]);

  useEffect(() => {
    if (!downSlam) return;
    const timer = window.setTimeout(() => setDownSlam(false), 1200);
    return () => window.clearTimeout(timer);
  }, [downSlam]);

  useEffect(() => {
    const prev = prevDamageRef.current;
    if (operative.damage !== prev) {
      const delta = operative.damage - prev;
      const wasDown = isIncapacitated(stats.maxWounds, prev);
      const wasWounded = isWounded(stats.maxWounds, prev);
      const nowDown = isIncapacitated(stats.maxWounds, operative.damage);
      const nowWounded = isWounded(stats.maxWounds, operative.damage);
      prevDamageRef.current = operative.damage;

      if (delta > 0) {
        triggerDamageFx(delta, delta >= 4 || nowDown);
        if (nowDown && !wasDown) {
          setDownSlam(true);
        } else if (nowWounded && !wasWounded) {
          setStatusBanner({ kind: "hurt", label: "¡Herido!" });
        }
      } else {
        triggerHealFx(Math.abs(delta));
        if (wasDown && !nowDown) {
          setStatusBanner({ kind: "recover", label: "¡De pie!" });
        } else if (wasWounded && !nowWounded) {
          setStatusBanner({ kind: "recover", label: "¡Recuperado!" });
        }
      }
    }
  }, [operative.damage, stats.maxWounds]);

  useEffect(() => {
    if (operative.activated !== prevActivatedRef.current) {
      prevActivatedRef.current = operative.activated;
      if (operative.activated) setLastCheck("played");
    }
  }, [operative.activated]);

  useEffect(() => {
    if (operative.reacted !== prevReactedRef.current) {
      prevReactedRef.current = operative.reacted;
      if (operative.reacted) setLastCheck("reaction");
    }
  }, [operative.reacted]);

  useEffect(() => {
    if (!fxEvent || fxEvent.targetOperativeId !== operative.id) return;
    if (fxEvent.timestamp <= lastFxTimestampRef.current) return;
    lastFxTimestampRef.current = fxEvent.timestamp;

    if (
      fxEvent.type === "damage" ||
      fxEvent.type === "wounded" ||
      fxEvent.type === "incapacitated"
    ) {
      const amount = Math.max(1, fxEvent.amount ?? 1);
      triggerDamageFx(amount, fxEvent.type === "incapacitated" || amount >= 4);
      if (fxEvent.type === "incapacitated") {
        setDownSlam(true);
      } else if (fxEvent.type === "wounded") {
        setStatusBanner({ kind: "hurt", label: "¡Herido!" });
      }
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

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== operative.customName) {
      onRename(trimmed);
    } else {
      setDraftName(operative.customName);
    }
    setEditingName(false);
  };

  const containerFrameClass =
    gravely || down
      ? "border-2 border-[var(--danger-text)] shadow-[inset_0_0_32px_rgba(185,44,50,0.45)]"
      : isActive
        ? "border-2 border-[var(--amber)]"
        : "border border-[var(--border)]";

  const canAttackWithWeapon = canEdit && !down;
  const reactionEligible = canReact && !down;

  return (
    <>
      <article
        aria-label={`${displayName}, ${template.role}`}
        className={`clip-corner relative flex h-full min-w-0 flex-col bg-[var(--surface)] ${
          shakeClass || (!hasEntered ? "animate-card-in" : "")
        } ${containerFrameClass}`}
        style={
          gravely || down
            ? {
                backgroundImage:
                  "linear-gradient(rgba(185,44,50,0.18), rgba(185,44,50,0.08))",
              }
            : undefined
        }
      >
        {flashKind === "red" && (
          <span
            aria-hidden="true"
            className="animate-flash-red pointer-events-none absolute inset-0 z-20 bg-[var(--danger)]"
          />
        )}
        {flashKind === "green" && (
          <span
            aria-hidden="true"
            className="animate-flash-green pointer-events-none absolute inset-0 z-20 bg-[var(--life)]"
          />
        )}

        {/* Cabecera naranja aprobada */}
        <header className="bg-[var(--accent)] px-3 py-2 text-[var(--on-accent)]">
          <div className="flex items-start justify-between gap-2">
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
                  className="min-h-[44px] min-w-0 flex-1 border border-white/60 bg-black/35 px-2.5 text-base font-bold text-white"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={commitRename}
                  className="min-h-[44px] min-w-[44px] bg-white px-3 text-xs font-black uppercase text-[var(--accent)]"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(operative.customName);
                    setEditingName(false);
                  }}
                  aria-label="Cancelar edición de nombre"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-black/30 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <h3 className="font-sheet break-words text-2xl font-bold uppercase leading-tight">
                    {displayName}
                  </h3>
                  <p className="font-sheet text-sm font-bold uppercase tracking-wider text-white">
                    {template.role} · {factionName}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {canEdit && !down ? (
                    <button
                      type="button"
                      onClick={onSetActive}
                      aria-pressed={isActive}
                      aria-label={
                        isActive
                          ? `Quitar turno activo a ${displayName}`
                          : `Marcar a ${displayName} en turno activo`
                      }
                      className={`min-h-[44px] px-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
                        isActive
                          ? "bg-[var(--amber)] text-black"
                          : "bg-black/25 text-white hover:bg-black/40"
                      }`}
                    >
                      {isActive ? "En turno" : "Turno"}
                    </button>
                  ) : isActive && !down ? (
                    <span className="bg-[var(--amber)] px-2 py-1 text-xs font-black uppercase tracking-wider text-black">
                      En turno
                    </span>
                  ) : null}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      aria-label={`Renombrar ${displayName}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-black/20 text-white transition-colors hover:bg-black/35"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {canEdit ? (
              <button
                type="button"
                aria-pressed={played}
                disabled={down}
                aria-label={
                  played
                    ? `Desmarcar a ${displayName}, todavía no ha jugado`
                    : `Marcar a ${displayName} como ya jugado`
                }
                onClick={onToggleActivated}
                className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold transition-transform active:scale-95 disabled:opacity-60 ${
                  played ? "bg-white text-[var(--accent)]" : "bg-black/25 text-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                    played && lastCheck === "played" ? "animate-check-pop" : ""
                  } ${
                    played
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-white bg-transparent text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span>Ya jugué</span>
              </button>
            ) : (
              <div
                role="status"
                aria-label={`${displayName}: ${played ? "Ya jugué" : "Sin jugar"}`}
                className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold ${
                  played ? "bg-white text-[var(--accent)]" : "bg-black/25 text-white"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                    played
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-white bg-transparent text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span>Ya jugué</span>
              </div>
            )}

            {canEdit ? (
              <button
                type="button"
                aria-pressed={reacted}
                disabled={down || (!reactionEligible && !reacted)}
                aria-label={
                  reacted
                    ? `Desmarcar la reacción de ${displayName}, todavía no ha reaccionado`
                    : reactionEligible
                      ? `Marcar a ${displayName} como ya reaccionó`
                      : `Reacción de ${displayName} aún no disponible`
                }
                onClick={onToggleReaction}
                className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold transition-transform active:scale-95 ${
                  reacted
                    ? "bg-[var(--amber)] text-black"
                    : reactionEligible
                      ? "bg-black/25 text-white"
                      : "bg-black/20 text-white/75"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                    reacted && lastCheck === "reaction" ? "animate-check-pop" : ""
                  } ${
                    reacted
                      ? "border-black bg-black text-[var(--amber)]"
                      : reactionEligible
                        ? "border-white bg-transparent text-transparent"
                        : "border-white/70 bg-transparent text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span>Reacción</span>
              </button>
            ) : (
              <div
                role="status"
                aria-label={`${displayName}: ${reacted ? "Reacción usada" : "Sin reacción"}`}
                className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold ${
                  reacted
                    ? "bg-[var(--amber)] text-black"
                    : reactionEligible
                      ? "bg-black/25 text-white"
                      : "bg-black/20 text-white/75"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                    reacted
                      ? "border-black bg-black text-[var(--amber)]"
                      : "border-white/80 bg-transparent text-transparent"
                  }`}
                >
                  ✓
                </span>
                <span>Reacción</span>
              </div>
            )}
          </div>
        </header>

        {/* Cuerpo superior: retrato llenando su marco + stats 2x2 y orden */}
        <div>
          <div className="grid grid-cols-[44%_1fr] items-start sm:grid-cols-[220px_1fr]">
            <div className="flex flex-col">
              <div className="relative aspect-square overflow-hidden bg-[#121519] sm:aspect-[11/12]">
                {portraitSrc && !imgError ? (
                  <img
                    src={portraitSrc}
                    alt={displayName}
                    onError={() => setImgError(true)}
                    className={`absolute inset-0 h-full w-full object-contain transition-[filter,transform,opacity] duration-700 ${
                      down
                        ? "translate-y-1 rotate-[-1.5deg] scale-[1.05] opacity-70 grayscale contrast-[1.05]"
                        : ""
                    }`}
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={`Silueta de ${displayName}`}
                    className={`absolute inset-0 flex items-center justify-center p-5 ${
                      down ? "opacity-60 grayscale" : ""
                    }`}
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${factionColor}33 0%, #090807 78%)`,
                    }}
                  >
                    <svg
                      viewBox="0 0 64 80"
                      className="h-full max-h-28 w-full max-w-24 text-[var(--dim)] opacity-80"
                      aria-hidden="true"
                    >
                      <path
                        d="M32 6 C24 6 19 11 19 18 C19 23 22 27 26 29 L16 34 C12 36 10 40 10 46 L12 68 L24 68 L26 52 L38 52 L40 68 L52 68 L54 46 C54 40 52 36 48 34 L38 29 C42 27 45 23 45 18 C45 11 40 6 32 6 Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                )}

                {down && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse at center, rgba(185,44,50,0.08) 55%, rgba(120,10,16,0.42) 100%)",
                    }}
                  />
                )}

                {down && (
                  <span
                    aria-hidden="true"
                    className={`font-sheet pointer-events-none absolute inset-0 z-10 flex items-center justify-center ${
                      downSlam ? "animate-stamp-slam" : "stamp-down"
                    }`}
                  >
                    <span className="border-4 border-[var(--danger-text)] bg-black/65 px-2 py-0.5 text-[clamp(15px,4.5vw,26px)] font-bold uppercase tracking-wider text-[var(--danger-text)]">
                      Eliminado
                    </span>
                  </span>
                )}

                {statusBanner && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                  >
                    <span
                      className={`font-sheet animate-battle-label border-[3px] px-2 py-0.5 text-[clamp(18px,5.5vw,30px)] font-bold uppercase tracking-wider text-white ${
                        statusBanner.kind === "hurt"
                          ? "border-[var(--danger-text)] bg-[rgba(120,10,16,0.75)]"
                          : "border-[var(--life)] bg-[rgba(20,60,20,0.75)]"
                      }`}
                    >
                      {statusBanner.label}
                    </span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShow3DModal(true)}
                aria-label={`Ver miniatura 3D de ${displayName}`}
                className="group flex min-h-[44px] w-full items-center justify-center gap-1.5 border-t border-[var(--border)] bg-[var(--surface-2)] px-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
              >
                <Box
                  className="h-4 w-4 text-[var(--accent-text)] group-hover:text-[var(--on-accent)]"
                  aria-hidden="true"
                />
                <span>3D</span>
              </button>
            </div>

            <div className={`min-w-0 px-3 py-3 ${dimClass}`}>
              <dl className="grid grid-cols-2 gap-1.5 text-center">
                {(
                  [
                    ["lpa", "LPA", String(stats.apl), false],
                    ["mov", "MOV.", `${stats.mov}"`, gravely],
                    ["salv", "SALV.", `${stats.save}+`, false],
                    ["heridas", "HERIDAS", String(stats.maxWounds), false],
                  ] as const
                ).map(([icon, label, value, reduced]) => (
                  <div
                    key={label}
                    className={`px-1 py-2 ${
                      reduced
                        ? "border border-[var(--amber)] bg-[var(--surface-2)]"
                        : "bg-[var(--surface-2)]"
                    }`}
                  >
                    <dt className="font-sheet flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">
                      <StatIcon kind={icon} />
                      <span>{label}</span>
                    </dt>
                    <dd
                      className={`font-sheet text-2xl font-bold tabular-nums leading-tight ${
                        reduced ? "text-[var(--amber)]" : ""
                      }`}
                    >
                      {value}
                      {reduced && (
                        <span className="ml-1 align-middle text-sm font-bold text-[var(--dim)] line-through">
                          {template.mov}&quot;
                        </span>
                      )}
                      {icon === "lpa" && operative.aplModifier !== 0 && (
                        <span className="ml-1 align-middle text-xs font-bold text-[var(--amber)]">
                          ({operative.aplModifier > 0 ? `+${operative.aplModifier}` : operative.aplModifier})
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              {gravely && (
                <p
                  role="status"
                  className="mt-1.5 border border-[var(--danger-text)] bg-[rgba(185,44,50,0.18)] px-2 py-1.5 text-[12px] font-bold leading-snug text-[var(--amber)]"
                >
                  Herido: MOV {template.mov}&quot; → {stats.mov}&quot; e Impacto empeora 1
                  (ej. 3+ → 4+). Ya ajustado en la tabla.
                </p>
              )}

              {/* Selector compacto de orden Trabarse / Ocultarse */}
              {canEdit ? (
                <button
                  type="button"
                  disabled={down}
                  onClick={onToggleOrder}
                  aria-label={`Orden de ${displayName}: ${
                    operative.orderState === "engage" ? "Trabarse" : "Ocultarse"
                  }. Toca para cambiar.`}
                  className={`mt-2 flex min-h-[44px] w-full items-center justify-between gap-1.5 border px-2.5 py-1.5 text-left transition-colors disabled:opacity-45 ${
                    operative.orderState === "engage"
                      ? "border-[var(--accent-text)] bg-[var(--accent)]/20 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {operative.orderState === "engage" ? (
                      <Eye
                        className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <EyeOff
                        className="h-4 w-4 shrink-0 text-[var(--amber)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-sheet text-sm font-bold uppercase tracking-wide">
                      {operative.orderState === "engage" ? "Trabarse" : "Ocultarse"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] font-bold uppercase text-[var(--dim)]">
                    Orden
                  </span>
                </button>
              ) : (
                <div
                  role="status"
                  aria-label={`Orden actual: ${
                    operative.orderState === "engage" ? "Trabarse" : "Ocultarse"
                  }`}
                  className={`mt-2 flex min-h-[44px] w-full items-center justify-between gap-1.5 border px-2.5 py-1.5 ${
                    operative.orderState === "engage"
                      ? "border-[var(--accent-text)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {operative.orderState === "engage" ? (
                      <Eye
                        className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <EyeOff
                        className="h-4 w-4 shrink-0 text-[var(--amber)]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-sheet text-sm font-bold uppercase tracking-wide">
                      {operative.orderState === "engage" ? "Trabarse" : "Ocultarse"}
                    </span>
                  </span>
                  <span className="shrink-0 text-[10px] font-bold uppercase text-[var(--dim)]">
                    Orden
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Acciones rápidas LPA (solo en modo completo) */}
          {mode === "complete" && (
            <div className={`mx-3 mb-2 border border-[var(--border)] bg-[var(--bg)] p-2.5 ${dimClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--dim)] tabular-nums">
                  PA disponibles:{" "}
                  <strong className="font-sheet text-base text-[var(--amber)]">
                    {apRemaining} / {stats.apl}
                  </strong>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={down || operative.aplModifier <= -1}
                      onClick={() => onAdjustApl(-1)}
                      aria-label={`Reducir LPA de ${displayName}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--border)] bg-[var(--surface-2)] px-2 text-xs font-black text-[var(--text)] hover:border-[var(--accent-text)] disabled:opacity-40"
                    >
                      -1
                    </button>
                    <span className="font-sheet min-w-[2.5rem] text-center text-base font-bold tabular-nums text-[var(--text)]">
                      {stats.apl} LPA
                    </span>
                    <button
                      type="button"
                      disabled={down || operative.aplModifier >= 1}
                      onClick={() => onAdjustApl(1)}
                      aria-label={`Aumentar LPA de ${displayName}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--border)] bg-[var(--surface-2)] px-2 text-xs font-black text-[var(--text)] hover:border-[var(--accent-text)] disabled:opacity-40"
                    >
                      +1
                    </button>
                  </div>
                )}
              </div>

              {canEdit && (
                <details className="group mt-2 border-t border-[var(--border)]/60">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)] [&::-webkit-details-marker]:hidden">
                    <span>Acciones rápidas (gasto PA)</span>
                    <span className="text-[var(--accent-text)] group-open:hidden">Ver</span>
                    <span className="hidden text-[var(--accent-text)] group-open:inline">Ocultar</span>
                  </summary>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {CORE_ACTIONS.map((action) => {
                      const cantAfford = action.apCost > 0 && apRemaining < action.apCost;
                      return (
                        <button
                          key={action.id}
                          type="button"
                          disabled={down || cantAfford}
                          onClick={() => onSpendAction(action.name, action.apCost)}
                          title={action.summary}
                          className="flex min-h-[48px] items-center justify-between gap-1.5 last:odd:col-span-2 sm:last:odd:col-span-1 border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-left text-xs font-bold leading-tight text-[var(--text)] whitespace-normal hover:border-[var(--accent-text)] disabled:opacity-40"
                        >
                          <span className="min-w-0 break-words whitespace-normal leading-tight">
                            {action.name}
                          </span>
                          <span className="shrink-0 bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-black tabular-nums text-[var(--amber)]">
                            {action.apCost} PA
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </details>
              )}
            </div>
          )}

          {/* Daño recibido a todo el ancho */}
          <div className={`relative mt-auto px-3 pb-3 pt-1 ${dimClass}`}>
            {floatBadge && (
              <span
                key={floatBadge.key}
                aria-live="polite"
                className={`font-sheet animate-float-damage pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 text-3xl font-bold ${
                  floatBadge.kind === "damage"
                    ? "text-[var(--danger-text)]"
                    : "text-[var(--life)]"
                }`}
                style={{ textShadow: "0 2px 6px rgba(0,0,0,0.9)" }}
              >
                {floatBadge.text}
              </span>
            )}

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                  Daño recibido
                </span>
                <span
                  role="status"
                  className={`text-xs font-bold uppercase tracking-wider ${
                    down
                      ? "animate-pulse-danger text-[var(--danger-text)]"
                      : gravely
                        ? "animate-pulse-danger text-[var(--amber)]"
                        : "text-[var(--dim)]"
                  }`}
                >
                  {down
                    ? "Incapacitado"
                    : gravely
                      ? `Herido grave · quedan ${remaining}`
                      : `Quedan ${remaining} heridas`}
                </span>
              </div>

              <div
                className="mt-1 flex gap-[2px]"
                role="group"
                aria-label={`Heridas de ${displayName}: ${damage} de daño recibido, quedan ${remaining} de ${stats.maxWounds}.`}
              >
                {Array.from({ length: stats.maxWounds }, (_, i) => {
                  const marked = i < damage;
                  const target = i + 1 === damage ? i : i + 1;
                  const segmentSpan = (
                    <span
                      aria-hidden="true"
                      className="block h-4 w-full transition-[background-color] duration-300"
                      style={{
                        background: marked ? "var(--danger)" : barColor,
                        opacity: marked ? 1 : down ? 0.35 : 0.85,
                        boxShadow: marked
                          ? "inset 0 0 0 1px rgba(0,0,0,0.45)"
                          : undefined,
                      }}
                    />
                  );

                  if (!canEdit) {
                    return (
                      <div key={i} className="flex h-6 min-w-0 flex-1 items-center">
                        {segmentSpan}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={marked}
                      aria-label={`Fijar el daño de ${displayName} en ${target} de ${stats.maxWounds}`}
                      onClick={() => onSetDamage(target)}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center p-0 transition-transform active:scale-90"
                    >
                      {segmentSpan}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                <span className="text-[var(--danger-text)]">Rojo = daño recibido</span>
                <span className="text-[var(--dim)]">
                  {canEdit
                    ? "Toca la barra para fijarlo"
                    : `${damage} / ${stats.maxWounds} daño`}
                </span>
              </div>

              {canEdit && (
                <div className="mt-2 flex items-stretch gap-2">
                  <button
                    type="button"
                    aria-label={`Curar 1 de daño a ${displayName}`}
                    disabled={damage <= 0}
                    onClick={() => onDamage(-1)}
                    className="flex h-16 flex-1 items-center justify-center gap-2 bg-[var(--heal)] px-2 text-white transition-transform active:scale-95 active:brightness-125 disabled:opacity-30"
                  >
                    <HealIcon />
                    <span className="text-left leading-tight">
                      <span className="font-sheet block text-xl font-bold uppercase">
                        Curar
                      </span>
                      <span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">
                        Quita 1
                      </span>
                    </span>
                  </button>

                  <div className="flex w-24 shrink-0 items-center justify-center">
                    <NumericInput
                      value={damage}
                      max={stats.maxWounds}
                      ariaLabel={`Daño recibido por ${displayName}, toca para escribir el número`}
                      onCommit={(value) => onSetDamage(value)}
                      className={`font-sheet h-16 w-12 border-b-2 border-dashed border-[var(--border)] text-4xl font-bold leading-none focus:border-[var(--danger-text)] ${
                        down
                          ? "text-[var(--danger-text)]"
                          : gravely
                            ? "text-[var(--amber)]"
                            : "text-[var(--text)]"
                      }`}
                    />
                    <span className="font-sheet text-lg font-bold text-[var(--dim)]">
                      /{stats.maxWounds}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label={`Hacer 1 de daño a ${displayName}`}
                    disabled={down}
                    onClick={() => onDamage(1)}
                    className="flex h-16 flex-[1.15] items-center justify-center gap-2 bg-[var(--danger)] px-2 text-white shadow-[inset_0_0_18px_rgba(0,0,0,0.35)] transition-transform active:scale-95 active:brightness-125 disabled:opacity-30"
                  >
                    <DamageIcon />
                    <span className="text-left leading-tight">
                      <span className="font-sheet block text-xl font-bold uppercase">
                        Daño
                      </span>
                      <span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">
                        Recibe 1
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Tabla de armas */}
          {template.weapons.length > 0 && (
            <div className={`px-3 pb-1 pt-2 ${dimClass}`}>
              <table className="w-full border-collapse text-[13px] leading-snug">
                <thead>
                  <tr className="border-b-2 border-[var(--accent-text)] text-left text-[11px] uppercase tracking-wide text-[var(--dim)]">
                    <th scope="col" className="py-1 pr-2 font-bold">
                      Nombre
                    </th>
                    <th scope="col" className="w-1 whitespace-nowrap px-1.5 py-1 text-center font-bold">
                      Ataq.
                    </th>
                    <th scope="col" className="w-1 whitespace-nowrap px-1.5 py-1 text-center font-bold">
                      Imp.
                    </th>
                    <th scope="col" className="w-1 whitespace-nowrap px-1.5 py-1 text-center font-bold">
                      Daño
                    </th>
                    {canAttackWithWeapon && (
                      <th scope="col" className="w-1 whitespace-nowrap px-1 py-1 text-center font-bold">
                        3D
                      </th>
                    )}
                    <th scope="col" className="hidden py-1 pl-2 font-bold sm:table-cell">
                      Reglas de armas
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {template.weapons.map((weapon, i) => {
                    const effectiveHit = getEffectiveHit(weapon.hit, gravely);
                    const rowBg = i % 2 === 1 ? "bg-[var(--surface-2)]" : "";
                    const rulesText =
                      weapon.rules.length > 0 ? weapon.rules.join(", ") : "-";
                    const hasRules = weapon.rules.length > 0;

                    return (
                      <Fragment key={weapon.id}>
                        <tr
                          className={`${rowBg} ${
                            !hasRules ? "border-b border-[var(--border)]/40" : "sm:border-b sm:border-[var(--border)]/40"
                          }`}
                        >
                          <th
                            scope="row"
                            className="py-1.5 pr-2 text-left align-top font-semibold text-[var(--text)]"
                          >
                            <span className="flex items-start gap-1.5">
                              <WeaponIcon kind={weapon.kind} />
                              <span className="min-w-0 break-words">{weapon.name}</span>
                            </span>
                          </th>
                          <td className="w-1 whitespace-nowrap px-1.5 py-1.5 text-center align-top tabular-nums">
                            {weapon.atk}
                          </td>
                          <td
                            className={`w-1 whitespace-nowrap px-1.5 py-1.5 text-center align-top tabular-nums ${
                              gravely ? "font-bold text-[var(--amber)]" : ""
                            }`}
                            title={
                              gravely
                                ? `Impacto empeorado en 1 por herido (antes ${weapon.hit}+)`
                                : undefined
                            }
                          >
                            {gravely ? (
                              <>
                                <span className="font-normal text-[var(--dim)] line-through">
                                  {weapon.hit}+
                                </span>{" "}
                                → {effectiveHit}+
                              </>
                            ) : (
                              `${weapon.hit}+`
                            )}
                          </td>
                          <td className="w-1 whitespace-nowrap px-1.5 py-1.5 text-center align-top font-bold tabular-nums">
                            {weapon.dmgNormal}/{weapon.dmgCrit}
                          </td>
                          {canAttackWithWeapon && (
                            <td className="w-1 whitespace-nowrap px-1 py-1 text-center align-middle">
                              <button
                                type="button"
                                onClick={() => onAttackWithWeapon(weapon)}
                                aria-label={`Lanzar ataque 3D con ${weapon.name}`}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[var(--accent)] bg-[var(--accent)]/20 px-2 text-xs font-black uppercase text-[var(--text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                              >
                                3D
                              </button>
                            </td>
                          )}
                          <td className="hidden py-1.5 pl-2 align-top text-[var(--dim)] sm:table-cell">
                            {rulesText}
                          </td>
                        </tr>
                        {hasRules && (
                          <tr className={`${rowBg} border-b border-[var(--border)]/40 sm:hidden`}>
                            <td
                              colSpan={canAttackWithWeapon ? 5 : 4}
                              className="pb-2 pl-6 pr-2 pt-0 text-xs leading-snug text-[var(--dim)]"
                            >
                              <span className="font-bold uppercase tracking-wide text-[var(--accent-text)]">
                                Reglas de armas:{" "}
                              </span>
                              <span>{rulesText}</span>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Glosario desplegable cerrado por defecto */}
          {weaponGlossaryItems.length > 0 && (
            <details
              aria-label={`Qué significan las reglas de armas de ${displayName}`}
              className={`group mx-3 mt-1 border-t border-dashed border-[var(--border)] ${dimClass}`}
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
                <span className="font-sheet flex-1 text-sm font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  Qué significan sus reglas de armas
                </span>
                <span className="text-xs font-semibold text-[var(--dim)] group-open:hidden">
                  Ver
                </span>
                <span className="hidden text-xs font-semibold text-[var(--dim)] group-open:inline">
                  Ocultar
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-5 w-5 shrink-0 text-[var(--accent-text)] transition-transform duration-200 group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <dl className="space-y-1.5 pb-2.5 text-[13px] leading-snug">
                {weaponGlossaryItems.map(({ label, entry }) => (
                  <div key={entry.key} className="flex flex-wrap gap-x-2">
                    <dt className="shrink-0 font-bold text-[var(--text)]">{label}:</dt>
                    <dd className="min-w-0 flex-1 text-[var(--dim)]">
                      {entry.shortSummary}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          )}

          {/* Reglas especiales en español */}
          {template.rules.length > 0 && (
            <div className={`space-y-2 px-3 py-2 text-sm leading-relaxed ${dimClass}`}>
              {template.rules.map((rule) => (
                <div key={rule.name}>
                  <p>
                    <strong className="text-[var(--accent-text)]">{rule.name}:</strong>{" "}
                    {rule.apCost !== undefined && (
                      <span className="mr-1.5 inline-block bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-bold uppercase text-[var(--amber)]">
                        {rule.apCost} PA
                      </span>
                    )}
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Footer negro con palabras clave y peana */}
          <footer
            className={`mt-1 flex items-center justify-between gap-3 bg-black px-3 py-2 ${dimClass}`}
          >
            <p className="font-sheet text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">
              {template.keywords.join(", ")}
            </p>
            <span
              aria-label={`Peana de ${template.baseMm} milímetros`}
              className="font-sheet flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--dim)] text-sm font-bold tabular-nums text-[var(--text)]"
            >
              {template.baseMm}
            </span>
          </footer>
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
              <div className="min-w-0">
                <h3 className="font-sheet break-words text-lg font-black uppercase tracking-wide text-[var(--text)]">
                  {displayName}
                </h3>
                <p className="text-xs text-[var(--dim)]">
                  {template.role} / {factionName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShow3DModal(false)}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent-text)]"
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
              portraitUrl={portraitSrc ?? undefined}
              wounded={gravely}
              incapacitated={down}
            />
          </div>
        </div>
      )}
    </>
  );
}
