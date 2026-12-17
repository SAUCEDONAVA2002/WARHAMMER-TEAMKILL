import { useState, type ReactNode } from "react";
import { Check, ChevronDown, UserRound } from "lucide-react";
import { isIncapacitated, isWounded } from "../lib/kt24Rules";
import type { OperativeState } from "../types/game";

interface CompactOperativeProps {
  operative: OperativeState;
  portraitUrl: string;
  onToggleActivated?: () => void;
  children: ReactNode;
}

export function CompactOperative({
  operative,
  portraitUrl,
  onToggleActivated,
  children,
}: CompactOperativeProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const remaining = Math.max(0, operative.maxWounds - operative.damage);
  const down = isIncapacitated(operative.maxWounds, operative.damage);
  const wounded = isWounded(operative.maxWounds, operative.damage);
  const tone = down || wounded ? "var(--danger-text)" : "var(--life)";

  return (
    <div className="min-w-0">
      <div
        className={`flex items-stretch gap-2 rounded border bg-[var(--surface)] p-1.5 ${
          down || wounded ? "border-[var(--danger-text)]" : "border-[var(--border)]"
        }`}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-[#121519]">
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
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-[12px] font-black uppercase leading-tight text-[var(--text)] min-[360px]:text-sm">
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
        {onToggleActivated ? (
          <button
            type="button"
            aria-pressed={operative.activated}
            onClick={onToggleActivated}
            className={`flex w-14 shrink-0 flex-col min-[360px]:w-16 items-center justify-center gap-1 rounded border text-[10px] font-bold uppercase leading-tight ${
              operative.activated
                ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--amber)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-sm border border-current">
              {operative.activated ? <Check className="h-4 w-4" /> : null}
            </span>
            Ya jugué
          </button>
        ) : null}
      </div>
      {open ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}
