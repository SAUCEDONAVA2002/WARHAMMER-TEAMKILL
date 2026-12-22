import { useId, type KeyboardEvent, type ReactNode } from "react";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
  badge?: number;
}

interface TabsProps<T extends string> {
  label: string;
  options: TabOption<T>[];
  value: T;
  onChange: (id: T) => void;
  panelId: string;
}

/** Control segmentado con indicador que se desliza hasta la pestaña elegida. */
export function Tabs<T extends string>({ label, options, value, onChange, panelId }: TabsProps<T>) {
  const prefix = useId();
  const selected = Math.max(0, options.findIndex((option) => option.id === value));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = (selected + (event.key === "ArrowRight" ? 1 : -1) + options.length) % options.length;
    onChange(options[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="relative grid auto-cols-fr grid-flow-col bg-[var(--surface-2)]"
    >
      <span
        aria-hidden="true"
        className="lib-tab-indicator absolute inset-y-0 left-0 border-b-[3px] border-[var(--accent)] bg-[var(--bg)]"
        style={{ width: `${100 / options.length}%`, transform: `translateX(${selected * 100}%)` }}
      />
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          id={`${prefix}-${option.id}`}
          aria-selected={option.id === value}
          aria-controls={panelId}
          tabIndex={option.id === value ? 0 : -1}
          onClick={() => onChange(option.id)}
          className={`font-sheet relative flex min-h-[48px] min-w-0 touch-manipulation items-center justify-center gap-1.5 px-1 text-[15px] font-bold uppercase leading-none ${
            option.id === value ? "text-[var(--accent-text)]" : "text-[var(--dim)]"
          }`}
        >
          <span className="min-w-0 text-center">{option.label}</span>
          {option.count !== undefined ? <span className="tabular-nums text-[var(--dim)]">{option.count}</span> : null}
          {option.badge ? (
            <span className="bg-[var(--amber)] px-1.5 py-0.5 text-xs tabular-nums text-[var(--on-accent)]">
              {option.badge}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} role="tabpanel" className="min-w-0">
      {children}
    </div>
  );
}
