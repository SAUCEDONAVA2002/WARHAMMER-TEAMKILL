import { useState } from "react";
import { Check, ChevronDown, Search, UserRound } from "lucide-react";
import type { OperativeSeedInput } from "../lib/backend";
import type { FactionData } from "../types/game";

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function Figure({ src, className }: { src: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-[#121519] ${className}`}>
      {src && !failed ? (
        <img src={src} alt="" onError={() => setFailed(true)} className="h-full w-full object-contain" />
      ) : (
        <UserRound aria-hidden="true" className="h-1/2 w-1/2 text-[var(--dim)]" />
      )}
    </span>
  );
}

interface SquadPickerProps {
  factions: FactionData[];
  factionId: string;
  onFactionChange: (factionId: string) => void;
  roster: OperativeSeedInput[];
  excluded: ReadonlySet<number>;
  onToggleOperative: (index: number) => void;
}

export function SquadPicker({
  factions,
  factionId,
  onFactionChange,
  roster,
  excluded,
  onToggleOperative,
}: SquadPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = factions.find((f) => f.id === factionId) ?? factions[0];
  const needle = normalize(query.trim());
  const matches = factions.filter((f) => normalize(`${f.name} ${f.allegiance}`).includes(needle));
  const leadFigure = (f: FactionData) => f.operatives[0]?.portraitUrl || f.heroImages[0] || "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
          Comando / Facción
        </span>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-[64px] items-center gap-3 rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-left focus:border-[var(--accent)]"
        >
          {selected ? <Figure key={selected.id} src={leadFigure(selected)} className="h-14 w-14 rounded" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-black uppercase leading-tight text-[var(--text)]">
              {selected?.name}
            </span>
            <span className="block text-xs text-[var(--dim)]">
              {selected?.allegiance} · Cambiar facción
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-[var(--dim)] ${open ? "rotate-180" : ""}`} />
        </button>

        {open ? (
          <div className="flex flex-col gap-2 rounded border border-[var(--border)] bg-[var(--surface)] p-2">
            <label className="flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-3 focus-within:border-[var(--accent)]">
              <Search aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (matches[0]) {
                    onFactionChange(matches[0].id);
                    setOpen(false);
                    setQuery("");
                  }
                }}
                aria-label="Escribe para buscar tu facción"
                placeholder="Escribe la facción..."
                className="min-h-[42px] min-w-0 flex-1 bg-transparent text-sm text-[var(--text)] outline-none"
              />
            </label>
            {matches.length === 0 ? (
              <p className="py-3 text-center text-sm text-[var(--dim)]">Ninguna facción coincide.</p>
            ) : (
              <ul className="grid max-h-[360px] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {matches.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      aria-pressed={f.id === factionId}
                      onClick={() => {
                        onFactionChange(f.id);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex h-full w-full flex-col overflow-hidden rounded border text-center ${
                        f.id === factionId ? "border-[var(--accent)]" : "border-[var(--border)]"
                      }`}
                    >
                      <Figure src={leadFigure(f)} className="h-24 w-full" />
                      <span className="flex min-h-[44px] flex-1 items-center justify-center px-1 py-1 text-[11px] font-bold uppercase leading-tight text-[var(--text)]">
                        {f.name}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
          Agentes que llevas ({roster.length - excluded.size} de {roster.length})
        </span>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {roster.map((op, index) => {
            const included = !excluded.has(index);
            return (
              <li key={`${factionId}-${index}`}>
                <button
                  type="button"
                  aria-pressed={included}
                  disabled={included && roster.length - excluded.size === 1}
                  onClick={() => onToggleOperative(index)}
                  className={`relative flex h-full w-full flex-col overflow-hidden rounded border text-center ${
                    included ? "border-[var(--life)]" : "border-[var(--border)]"
                  }`}
                >
                  <Figure src={op.portraitUrl} className={`h-28 w-full ${included ? "" : "opacity-40 grayscale"}`} />
                  <span className="flex min-h-[44px] flex-1 items-center justify-center px-1 py-1 text-[11px] font-bold leading-tight text-[var(--text)]">
                    {op.customName}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded border ${
                      included
                        ? "border-[var(--life)] bg-[var(--heal)] text-[var(--on-accent)]"
                        : "border-[var(--border)] bg-[var(--bg)]"
                    }`}
                  >
                    {included ? <Check className="h-4 w-4" /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
