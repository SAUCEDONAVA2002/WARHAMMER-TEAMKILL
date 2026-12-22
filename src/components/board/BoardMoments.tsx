import type { CSSProperties, ReactNode } from "react";
import { X } from "lucide-react";
import { FitText } from "./FitText";
import type { Moment } from "./useBoardMoments";

function TurnFlash({ color }: { color: string | null }) {
  return color ? (
    <span className="turn-flash absolute inset-0" style={{ "--turn": color } as CSSProperties} />
  ) : null;
}

/** Las hojas y la tirada son diálogos modales: solo otra capa superior se ve por encima. */
function raise(node: HTMLDivElement | null) {
  if (node && "showPopover" in node) node.showPopover();
}

const LAYER =
  "pointer-events-none fixed inset-0 z-40 m-0 flex h-full max-h-none w-full max-w-none items-center overflow-hidden border-0 bg-transparent p-0";

export function MomentLayer({ moment }: { moment: Moment | null }) {
  if (!moment) return null;
  if (moment.kind === "turn") {
    return (
      <div key={moment.key} ref={raise} popover="manual" aria-hidden="true" className={`${LAYER} justify-center`}>
        <TurnFlash color={moment.color} />
        <div className="fx-label w-full px-6 text-center font-sheet font-black uppercase italic leading-none text-[var(--text)] [text-shadow:0_4px_0_var(--bg),0_0_40px_var(--bg)]">
          <span className={moment.detail ? "block text-[clamp(28px,8vw,60px)]" : "block text-[clamp(60px,20vw,150px)]"}>
            {moment.title}
          </span>
          {moment.detail ? <FitText text={moment.detail} max={96} lines={1} className="font-sheet text-center font-black" /> : null}
        </div>
      </div>
    );
  }
  return (
    <div key={moment.key} ref={raise} popover="manual" aria-hidden="true" className={LAYER}>
      <TurnFlash color={moment.color} />
      <div className="fx-sweep relative w-full border-y-4 border-[var(--accent)] bg-[var(--bg)] py-5 text-center">
        <span className="hud-stripes absolute inset-x-0 top-0 h-1.5 opacity-60" />
        <p className="font-sheet px-4 text-[clamp(60px,20vw,150px)] font-black uppercase italic leading-[0.9] text-[var(--text)]">
          {moment.title}
        </p>
        {moment.detail ? (
          <div className="mx-auto max-w-lg px-6 pt-1">
            <FitText text={moment.detail} max={26} lines={1} className="font-sheet text-center font-bold uppercase text-[var(--accent-text)]" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

type ToastTone = "error" | "info" | "combat";

const TOAST_TONE: Record<ToastTone, string> = {
  error: "bg-[var(--danger-deep)] text-[var(--text)]",
  info: "bg-[var(--surface-2)] text-[var(--text)]",
  combat: "bg-[var(--amber)] text-[var(--on-accent)]",
};

export function Toast({
  tone,
  children,
  action,
  onClose,
}: {
  tone: ToastTone;
  children: ReactNode;
  action?: { label: string; run: () => void };
  onClose?: () => void;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`fx-toast hud-cut-sm pointer-events-auto flex min-h-12 items-center gap-2 py-1 pl-4 pr-1 ${TOAST_TONE[tone]}`}
    >
      <p className="min-w-0 flex-1 py-1 text-[15px] font-semibold leading-snug">{children}</p>
      {action ? (
        <button type="button" onClick={action.run} className="hud-press font-sheet min-h-11 shrink-0 px-3 text-lg font-bold uppercase underline underline-offset-4">
          {action.label}
        </button>
      ) : null}
      {onClose ? (
        <button type="button" aria-label="Cerrar aviso" onClick={onClose} className="hud-press flex h-11 w-11 shrink-0 items-center justify-center">
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      ) : null}
    </div>
  );
}
