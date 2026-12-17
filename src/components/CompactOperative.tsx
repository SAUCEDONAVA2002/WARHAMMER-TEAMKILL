import { useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Minus, Plus, UserRound, X } from "lucide-react";
import { isIncapacitated, isWounded } from "../lib/kt24Rules";
import type { OperativeState } from "../types/game";

interface CompactOperativeProps {
  operative: OperativeState;
  portraitUrl: string;
  onToggleActivated?: () => void;
  onDamage?: (delta: number) => void;
  children: ReactNode;
}

export function CompactOperative({
  operative,
  portraitUrl,
  onToggleActivated,
  onDamage,
  children,
}: CompactOperativeProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const remaining = Math.max(0, operative.maxWounds - operative.damage);
  const down = isIncapacitated(operative.maxWounds, operative.damage);
  const wounded = isWounded(operative.maxWounds, operative.damage);
  const zoomRef = useRef<HTMLDialogElement>(null);
  const tone = down || wounded ? "var(--danger-text)" : "var(--life)";

  return (
    <div className="min-w-0">
      <div
        className={`rounded border bg-[var(--surface)] p-1.5 ${
          down || wounded ? "border-[var(--danger-text)]" : "border-[var(--border)]"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label={`Ampliar figura de ${operative.customName}`}
            disabled={!portraitUrl || failed}
            onClick={() => zoomRef.current?.showModal()}
            className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-[#121519]"
          >
            {portraitUrl && !failed ? (
              <img
                src={portraitUrl}
                alt=""
                onError={() => setFailed(true)}
                className={`h-full w-full object-contain ${down ? "opacity-60 grayscale" : ""}`}
              />
            ) : (
              <UserRound aria-hidden="true" className="h-7 w-7 text-[var(--dim)]" />
            )}
          </button>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block break-words font-sheet text-base font-black uppercase leading-tight text-[var(--text)]">
                {operative.customName}
              </span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded bg-[var(--surface-2)]">
                <span
                  className="block h-full"
                  style={{ width: `${(remaining / operative.maxWounds) * 100}%`, backgroundColor: tone }}
                />
              </span>
              <span className="mt-0.5 block text-xs font-bold tabular-nums" style={{ color: tone }}>
                {down ? "Incapacitado" : `${wounded ? "Herido · " : ""}${remaining}/${operative.maxWounds} heridas`}
              </span>
            </span>
            <ChevronDown className={`h-5 w-5 shrink-0 text-[var(--dim)] ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
        {onDamage || onToggleActivated ? (
          <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[11px] font-bold uppercase">
            {onDamage ? (
              <>
                <button
                  type="button"
                  aria-label={`1 de daño a ${operative.customName}`}
                  disabled={down}
                  onClick={() => onDamage(1)}
                  className="flex items-center justify-center gap-1 rounded border border-[var(--danger-text)] bg-[var(--bg)] text-[var(--danger-text)] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                  Daño
                </button>
                <button
                  type="button"
                  aria-label={`Curar 1 a ${operative.customName}`}
                  disabled={operative.damage <= 0}
                  onClick={() => onDamage(-1)}
                  className="flex items-center justify-center gap-1 rounded border border-[var(--life)] bg-[var(--bg)] text-[var(--life)] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  Curar
                </button>
              </>
            ) : null}
            {onToggleActivated ? (
              <button
                type="button"
                aria-pressed={operative.activated}
                onClick={onToggleActivated}
                className={`flex items-center justify-center gap-1 rounded border uppercase ${
                  operative.activated
                    ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--amber)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                }`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-sm border border-current">
                  {operative.activated ? <Check className="h-3 w-3" /> : null}
                </span>
                Ya jugué
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <dialog
        ref={zoomRef}
        aria-label={operative.customName}
        onClick={() => zoomRef.current?.close()}
        className="m-auto w-[min(92vw,480px)] rounded border border-[var(--border)] bg-[#121519] p-3 text-[var(--text)] backdrop:bg-black/80"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-black uppercase">{operative.customName}</h3>
          <button type="button" aria-label="Cerrar" className="flex min-w-[44px] items-center justify-center">
            <X className="h-5 w-5" />
          </button>
        </div>
        <img src={portraitUrl} alt={operative.customName} className="mt-2 max-h-[70dvh] w-full object-contain" />
      </dialog>
      {open ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}
