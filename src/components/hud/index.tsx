import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import type { OperativeOrder } from "../../types/game";
import { StatIcon } from "../OperativeCard";

type Tone = "primary" | "secondary" | "danger" | "life";

const TONE_CLASS: Record<Tone, string> = {
  primary: "bg-[var(--accent)] text-[var(--on-accent)]",
  secondary: "bg-[var(--surface-2)] text-[var(--text)] shadow-[inset_0_0_0_1px_var(--border)]",
  danger: "bg-[var(--surface-2)] text-[var(--danger-text)] shadow-[inset_0_0_0_1px_var(--danger)]",
  life: "bg-[var(--life)] text-[var(--on-life)]",
};

export function HudPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`hud-panel min-w-0 p-4 ${className}`}>{children}</section>;
}

interface HudButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  size?: "md" | "lg";
  icon?: ReactNode;
}

export function HudButton({
  tone = "secondary",
  size = "md",
  icon,
  className = "",
  children,
  ...rest
}: HudButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`hud-cut-sm hud-press font-sheet inline-flex items-center justify-center gap-2 px-4 font-bold uppercase leading-tight tracking-wide disabled:opacity-45 ${
        size === "lg" ? "min-h-[56px] text-xl" : "min-h-[44px] text-base"
      } ${TONE_CLASS[tone]} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function IconButton({ label, className = "", children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      className={`hud-cut-sm hud-press inline-flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--text)] disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

interface HudChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
}

export function HudChip({ selected, className = "", children, ...rest }: HudChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...rest}
      className={`hud-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-bold ${
        selected
          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function SegmentedBar({
  value,
  max,
  label,
  className = "h-2.5",
}: {
  value: number;
  max: number;
  label: string;
  className?: string;
}) {
  const color = value * 2 <= max ? "var(--danger-text)" : "var(--life)";
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`flex w-full gap-[2px] ${className}`}
    >
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className="min-w-0 flex-1 -skew-x-12 transition-[opacity,background-color] duration-200"
          style={{
            backgroundColor: i < value ? color : "var(--border-subtle)",
            opacity: i < value ? 1 : 0.7,
          }}
        />
      ))}
    </div>
  );
}

export interface StatBlockProps {
  apl: number;
  mov: number;
  baseMov: number;
  save: number;
  wounds: number;
  maxWounds: number;
  size?: "card" | "sheet";
}

export function StatBlock({ apl, mov, baseMov, save, wounds, maxWounds, size = "card" }: StatBlockProps) {
  const number = size === "sheet" ? "text-4xl" : "text-2xl";
  const cell = `flex min-w-0 flex-col items-center justify-center bg-[var(--bg)] ${
    size === "sheet" ? "py-3" : "py-1.5"
  }`;
  const caption = "flex items-center gap-1 text-xs font-bold tracking-wide text-[var(--dim)]";
  const slowed = mov < baseMov;
  return (
    <dl className="grid grid-cols-2 gap-px bg-[var(--border-subtle)]">
      <div className={cell}>
        <dt className={caption}><StatIcon kind="lpa" />LPA</dt>
        <dd className={`font-sheet font-bold leading-none tabular-nums ${number}`}><Pop value={apl} /></dd>
      </div>
      <div className={cell}>
        <dt className={caption}><StatIcon kind="mov" />MOV</dt>
        <dd className={`font-sheet font-bold leading-none tabular-nums ${number}`}>
          {slowed ? (
            <>
              <s className="mr-1 text-base text-[var(--dim)]">{baseMov}&quot;</s>
              <span className="text-[var(--danger-text)]">{mov}&quot;</span>
            </>
          ) : (
            <>{mov}&quot;</>
          )}
        </dd>
      </div>
      <div className={cell}>
        <dt className={caption}><StatIcon kind="salv" />SALV</dt>
        <dd className={`font-sheet font-bold leading-none tabular-nums ${number}`}>{save}+</dd>
      </div>
      <div className={cell}>
        <dt className={caption}><StatIcon kind="heridas" />HERIDAS</dt>
        <dd className={`font-sheet font-bold leading-none tabular-nums ${number}`}>
          <Pop value={wounds} />
          <span className="text-base text-[var(--dim)]">/{maxWounds}</span>
        </dd>
      </div>
    </dl>
  );
}

export const ORDER_LABEL: Record<OperativeOrder, string> = {
  engage: "En guardia",
  conceal: "Oculto",
};

export function OrderIcon({ order, className = "h-5 w-5" }: { order: OperativeOrder; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className={`shrink-0 ${className}`}
    >
      <path d="M2.5 12Q12 4.5 21.5 12Q12 19.5 2.5 12Z" />
      {order === "engage" ? (
        <>
          <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
          <path d="M12 1.8V4.6M12 19.4V22.2M1.8 12H4.2M19.8 12H22.2" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="3.4" />
          <path d="M4 20.5L20 3.5" strokeWidth="2.4" />
        </>
      )}
    </svg>
  );
}

/** Repite la animación cada vez que cambia el valor. */
export function Pop({ value, className = "" }: { value: number | string; className?: string }) {
  const initial = useRef(value);
  const changed = useRef(false);
  if (value !== initial.current) changed.current = true;
  return (
    <span key={value} className={`${changed.current ? "fx-pop" : ""} ${className}`}>
      {value}
    </span>
  );
}

const DISMISS_DISTANCE_PX = 90;

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function BottomSheet({ open, onClose, title, children, footer, className = "" }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const dragStart = useRef<number | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  const offset = (event: PointerEvent) =>
    dragStart.current === null ? 0 : Math.max(0, event.clientY - dragStart.current);

  const settle = (style: Partial<CSSProperties>) => {
    if (ref.current) Object.assign(ref.current.style, style);
  };

  const endDrag = (event: PointerEvent) => {
    const distance = offset(event);
    dragStart.current = null;
    if (distance > DISMISS_DISTANCE_PX) onClose();
    else settle({ transition: "transform var(--t-ui) var(--ease-out)", transform: "" });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`hud-sheet fx-sheet fixed inset-x-0 bottom-0 top-auto m-0 mx-auto w-full max-w-2xl border-0 bg-transparent p-0 text-[var(--text)] ${className}`}
      style={{ maxHeight: "92dvh" }}
    >
      <div className="flex max-h-[92dvh] flex-col border-t-2 border-[var(--accent)] bg-[var(--surface)]">
        <header
          className="flex touch-none items-center gap-3 px-4 pb-2 pt-3"
          onPointerDown={(event) => {
            if ((event.target as Element).closest("button")) return;
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
            settle({ transition: "none" });
          }}
          onPointerMove={(event) => {
            if (dragStart.current !== null) settle({ transform: `translateY(${offset(event)}px)` });
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-[var(--border)]" />
          <h2 id={titleId} className="min-w-0 flex-1 text-2xl font-bold uppercase leading-tight">
            {title}
          </h2>
          <IconButton label="Cerrar" onClick={onClose}>
            <X aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
        {footer ? <div className="border-t border-[var(--border-subtle)] p-3">{footer}</div> : null}
        <div className="pb-safe" />
      </div>
    </dialog>
  );
}
