import { BookOpen, Menu, Shield, Users } from "lucide-react";
import { TAB_ORDER, type BoardTab } from "./boardUtils";
import { DieIcon } from "./icons";

interface BoardNavProps {
  tab: BoardTab;
  commandLabel: string;
  rivalLabel: string;
  combatPending: boolean;
  onChange: (tab: BoardTab) => void;
}

const ICONS = { command: Users, rivals: Shield, rules: BookOpen, more: Menu } as const;

export function BoardNav({ tab, commandLabel, rivalLabel, combatPending, onChange }: BoardNavProps) {
  const labels: Record<BoardTab, string> = {
    command: commandLabel,
    rivals: rivalLabel,
    combat: "Combate",
    rules: "Reglas",
    more: "Más",
  };
  const index = TAB_ORDER.indexOf(tab);

  return (
    <nav
      aria-label="Secciones de la partida"
      className="pb-safe relative z-30 shrink-0 border-t border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="relative mx-auto grid h-[var(--nav-h)] w-full max-w-2xl grid-cols-5">
        <span
          aria-hidden="true"
          className="nav-marker"
          style={{ transform: `translateX(${index * 100}%)`, opacity: tab === "combat" ? 0 : 1 }}
        />
        {TAB_ORDER.map((id) => {
          const selected = tab === id;
          if (id === "combat") {
            return (
              <button
                key={id}
                type="button"
                aria-current={selected ? "page" : undefined}
                aria-label={combatPending ? "Combate, hay una tirada en curso" : "Combate"}
                onClick={() => onChange(id)}
                className="group relative flex min-w-0 flex-col items-center justify-end pb-1.5 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-2 [@media(max-height:500px)]:pb-0"
              >
                <span className="absolute left-1/2 top-[-20px] h-[58px] w-[58px] -translate-x-1/2 [@media(max-height:500px)]:static [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:translate-x-0">
                  {combatPending ? (
                    <span aria-hidden="true" className="nav-ring hud-octagon absolute inset-0 bg-[var(--amber)]" />
                  ) : null}
                  <span
                    className={`hud-octagon hud-press absolute inset-0 flex items-center justify-center text-[var(--on-accent)] [@media(max-height:500px)]:relative [@media(max-height:500px)]:h-full ${
                      combatPending ? "bg-[var(--amber)]" : "bg-[var(--accent)]"
                    }`}
                  >
                    <DieIcon className="h-8 w-8 transition-transform duration-300 group-active:rotate-90 motion-reduce:transition-none [@media(max-height:500px)]:h-6 [@media(max-height:500px)]:w-6" />
                  </span>
                </span>
                <span
                  className={`font-sheet text-[13px] font-bold uppercase leading-none ${
                    selected ? "text-[var(--accent-text)]" : "text-[var(--text)]"
                  }`}
                >
                  {labels[id]}
                </span>
              </button>
            );
          }
          const Icon = ICONS[id];
          return (
            <button
              key={id}
              type="button"
              aria-current={selected ? "page" : undefined}
              onClick={() => onChange(id)}
              className={`nav-tab flex min-w-0 flex-col items-center justify-end gap-1.5 pb-1.5 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:pb-0 ${
                selected ? "text-[var(--accent-text)]" : "text-[var(--dim)]"
              }`}
            >
              <Icon aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={selected ? 2.4 : 2} />
              <span className="font-sheet whitespace-nowrap text-[13px] font-bold uppercase leading-none">
                {labels[id]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
