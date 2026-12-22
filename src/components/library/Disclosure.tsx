import { useId, useRef, type ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { prefersReducedMotion } from "./motion";

interface DisclosureProps {
  open: boolean;
  onToggle: () => void;
  header: ReactNode;
  children: ReactNode;
  sign?: "plus" | "chevron";
  className?: string;
}

/** Fila de acordeón. El contenido se monta la primera vez que se abre. */
export function Disclosure({ open, onToggle, header, children, sign = "plus", className = "" }: DisclosureProps) {
  const bodyId = useId();
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(open);
  if (open) seen.current = true;
  const Sign = sign === "plus" ? Plus : ChevronDown;

  return (
    <div
      ref={root}
      data-open={open}
      className={`lib-acc hud-cut-sm min-w-0 bg-[var(--surface)] shadow-[inset_0_0_0_1px_var(--border-subtle)] data-[open=true]:shadow-[inset_0_0_0_1px_var(--accent)] ${className}`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onToggle}
        className="hud-cut-sm flex min-h-[52px] w-full touch-manipulation items-center gap-3 px-3 py-2 text-left active:bg-[var(--surface-2)]"
      >
        {header}
        <Sign
          aria-hidden="true"
          className={`lib-sign ${sign === "plus" ? "lib-sign-plus" : "lib-sign-chevron"} h-5 w-5 shrink-0 text-[var(--accent-text)]`}
        />
      </button>
      <div
        id={bodyId}
        className="lib-acc-body"
        inert={!open}
        onTransitionEnd={(event) => {
          if (!open || event.target !== event.currentTarget || event.propertyName !== "grid-template-rows") return;
          root.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }}
      >
        <div className="lib-acc-inner">
          <div>{seen.current ? children : null}</div>
        </div>
      </div>
    </div>
  );
}
