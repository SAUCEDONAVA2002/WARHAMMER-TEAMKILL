import { useId, useState } from "react";
import { Crosshair, Plus, Swords } from "lucide-react";
import { lookupWeaponRule } from "../../data/glossary";
import type { WeaponProfile } from "../../types/game";

export function WeaponCard({ weapon }: { weapon: WeaponProfile }) {
  const [open, setOpen] = useState(false);
  const [rule, setRule] = useState<string | null>(null);
  const panelId = useId();
  const match = rule ? lookupWeaponRule(rule) : null;
  const Icon = weapon.kind === "ranged" ? Crosshair : Swords;

  const stats = [
    { label: "ATAQ", value: String(weapon.atk), tone: "" },
    { label: "IMP", value: `${weapon.hit}+`, tone: "" },
    { label: "DAÑO", value: `${weapon.dmgNormal}/${weapon.dmgCrit}`, tone: "text-[var(--accent-text)]" },
  ];

  return (
    <article className="hud-panel min-w-0 p-3">
      <header className="flex items-center gap-2.5">
        <span className="hud-octagon flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--accent-text)]">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h4 className="text-lg font-bold uppercase leading-tight">{weapon.name}</h4>
          <p className="text-xs text-[var(--dim)]">{weapon.kind === "ranged" ? "A distancia" : "Cuerpo a cuerpo"}</p>
        </div>
      </header>

      <dl className="mt-2.5 grid grid-cols-3 gap-px bg-[var(--border-subtle)]">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center bg-[var(--bg)] py-1.5">
            <dt className="text-xs font-bold tracking-wide text-[var(--dim)]">{stat.label}</dt>
            <dd className={`font-sheet text-3xl font-bold leading-none tabular-nums ${stat.tone}`}>{stat.value}</dd>
          </div>
        ))}
      </dl>

      {weapon.rules.length > 0 ? (
        <>
          <ul aria-label="Reglas del arma" className="mt-2.5 flex flex-wrap gap-1.5">
            {weapon.rules.map((label) => {
              const active = open && rule === label;
              return (
                <li key={label}>
                  {lookupWeaponRule(label) ? (
                    <button
                      type="button"
                      aria-expanded={active}
                      aria-controls={panelId}
                      onClick={() => {
                        setRule(label);
                        setOpen(!active);
                      }}
                      className={`hud-cut-sm hud-press flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-bold ${
                        active
                          ? "bg-[var(--accent)] text-[var(--on-accent)]"
                          : "bg-[var(--surface-2)] text-[var(--text)]"
                      }`}
                    >
                      {label}
                      <Plus aria-hidden="true" className={`lib-sign h-4 w-4 shrink-0 ${active ? "rotate-45" : ""}`} />
                    </button>
                  ) : (
                    <span className="flex min-h-[44px] items-center px-2 text-sm font-bold text-[var(--dim)]">{label}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div id={panelId} data-open={open} inert={!open} className="lib-acc-body">
            <div className="lib-acc-inner">
              <div>
                {match ? (
                  <div className="mt-2 border-l-2 border-[var(--accent)] bg-[var(--bg)] px-3 py-2 text-sm leading-relaxed">
                    <p className="font-bold text-[var(--amber)]">{match.entry.shortSummary}</p>
                    <p className="mt-1 text-[var(--dim)]">{match.entry.officialRule}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </article>
  );
}
