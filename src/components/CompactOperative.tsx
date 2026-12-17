import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, UserRound, X } from "lucide-react";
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
  const played = operative.activated && !down;
  const zoomRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const tone = down || wounded ? "var(--danger-text)" : "var(--life)";

  // Al abrir la ficha, su cabecera queda justo bajo la barra fija en vez de fuera de pantalla.
  useEffect(() => {
    if (!open) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootRef.current?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }, [open]);

  return (
    <div ref={rootRef} className="min-w-0 scroll-mt-[108px]">
      <div
        className={`overflow-hidden rounded border bg-[var(--surface)] ${
          wounded && !down ? "border-[var(--danger)]" : "border-[var(--border-subtle)]"
        }`}
      >
        <div className="flex items-stretch">
          <button
            type="button"
            aria-label={`Ampliar figura de ${operative.customName}`}
            disabled={!portraitUrl || failed}
            onClick={() => zoomRef.current?.showModal()}
            className="flex w-[68px] shrink-0 items-center justify-center overflow-hidden bg-[#121519]"
          >
            {portraitUrl && !failed ? (
              <img
                src={portraitUrl}
                alt=""
                onError={() => setFailed(true)}
                className={`h-[72px] w-full object-contain ${
                  down ? "opacity-50 grayscale" : played ? "opacity-45 saturate-50" : ""
                }`}
              />
            ) : (
              <UserRound aria-hidden="true" className="h-7 w-7 text-[var(--dim)]" />
            )}
          </button>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="flex min-h-[72px] min-w-0 flex-1 items-center gap-2 py-2 pl-3 pr-2 text-left"
          >
            <span className="min-w-0 flex-1">
              <span
                className={`block break-words font-sheet text-[17px] font-bold uppercase leading-tight ${
                  down || played ? "text-[var(--dim)]" : "text-[var(--text)]"
                }`}
              >
                {operative.customName}
              </span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-sm bg-[var(--surface-2)]">
                <span
                  className="block h-full"
                  style={{ width: `${(remaining / operative.maxWounds) * 100}%`, backgroundColor: tone }}
                />
              </span>
              <span className="mt-1 flex flex-wrap justify-between gap-x-2 text-xs font-semibold tabular-nums">
                <span style={{ color: tone }}>
                  {down ? "Incapacitado" : `${wounded ? "Herido · " : ""}${remaining}/${operative.maxWounds} heridas`}
                </span>
                {played ? <span className="text-[var(--amber)]">Ya jugó</span> : null}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`h-5 w-5 shrink-0 text-[var(--dim)] transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        </div>
        {/* Con la ficha abierta, sus propios controles sustituyen a los de la fila */}
        {(onDamage || onToggleActivated) && !open ? (
          <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-sm font-semibold">
            {onDamage ? (
              <>
                <button
                  type="button"
                  aria-label={`1 de daño a ${operative.customName}`}
                  disabled={down}
                  onClick={() => onDamage(1)}
                  className="min-h-[48px] text-[var(--danger-text)] hover:bg-[var(--surface-2)] active:bg-[var(--surface-2)] disabled:opacity-35"
                >
                  Daño
                </button>
                <button
                  type="button"
                  aria-label={`Curar 1 a ${operative.customName}`}
                  disabled={operative.damage <= 0}
                  onClick={() => onDamage(-1)}
                  className="min-h-[48px] text-[var(--life)] hover:bg-[var(--surface-2)] active:bg-[var(--surface-2)] disabled:opacity-35"
                >
                  Curar
                </button>
              </>
            ) : null}
            {onToggleActivated ? (
              <button
                type="button"
                aria-pressed={operative.activated}
                aria-label={`Ya jugué: ${operative.customName}`}
                disabled={down}
                onClick={onToggleActivated}
                className={`flex min-h-[48px] items-center justify-center gap-1.5 hover:bg-[var(--surface-2)] disabled:opacity-35 ${
                  operative.activated ? "bg-[var(--surface-2)] text-[var(--amber)]" : "text-[var(--text)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 items-center justify-center rounded-sm border-2 ${
                    operative.activated ? "border-[var(--amber)] bg-[var(--amber)] text-black" : "border-[var(--dim)]"
                  }`}
                >
                  {operative.activated ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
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
          <h3 className="font-sheet text-lg font-bold uppercase">{operative.customName}</h3>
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
