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
  const included = roster.length - excluded.size;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-[var(--text)]">Facción</span>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-[64px] items-center gap-3 rounded border border-[var(--border)] bg-[var(--bg)] p-1.5 pr-3 text-left hover:border-[var(--text)]"
        >
          {selected ? <Figure key={selected.id} src={leadFigure(selected)} className="h-14 w-14 rounded-sm" /> : null}
          <span className="min-w-0 flex-1">
            <span className="block break-words font-sheet text-lg font-bold uppercase leading-tight text-[var(--text)]">
              {selected?.name}
            </span>
            <span className="block text-sm text-[var(--dim)]">
              {selected?.allegiance} · Cambiar facción
            </span>
          </span>
          <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-[var(--dim)] ${open ? "rotate-180" : ""}`} />
        </button>

        {open ? (
          <div className="flex flex-col gap-2 rounded border border-[var(--border-subtle)] bg-[var(--surface)] p-2">
            <label className="flex min-h-[48px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-3 focus-within:border-[var(--text)]">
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
                placeholder="Busca por nombre o bando"
                className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base text-[var(--text)] outline-none"
              />
            </label>
            {matches.length === 0 ? (
              <p className="py-3 text-center text-sm text-[var(--dim)]">
                Ninguna facción coincide con «{query.trim()}». Prueba con otra palabra.
              </p>
            ) : (
              <ul className="grid max-h-[380px] grid-cols-3 gap-1.5 overflow-y-auto sm:grid-cols-4">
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
                      className={`flex h-full w-full flex-col overflow-hidden rounded border-2 text-center ${
                        f.id === factionId ? "border-[var(--text)]" : "border-transparent hover:border-[var(--border)]"
                      }`}
                    >
                      <Figure src={leadFigure(f)} className="h-20 w-full" />
                      <span className="flex min-h-[44px] flex-1 items-center justify-center px-1 py-1 text-xs font-semibold leading-tight text-[var(--text)]">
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
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
          <span className="font-semibold text-[var(--text)]">Agentes que llevas</span>
          <span className="text-[var(--dim)] tabular-nums">
            {included} de {roster.length} · toca para quitar o poner
          </span>
        </p>
        <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
          {roster.map((op, index) => {
            const isIn = !excluded.has(index);
            return (
              <li key={`${factionId}-${index}`}>
                <button
                  type="button"
                  aria-pressed={isIn}
                  disabled={isIn && included === 1}
                  onClick={() => onToggleOperative(index)}
                  className={`relative flex h-full w-full flex-col overflow-hidden rounded border-2 text-center ${
                    isIn ? "border-[var(--life)]" : "border-[var(--border-subtle)]"
                  }`}
                >
                  <Figure src={op.portraitUrl} className={`h-20 w-full ${isIn ? "" : "opacity-35 grayscale"}`} />
                  <span
                    className={`flex min-h-[40px] flex-1 items-center justify-center px-1 py-1 text-xs font-semibold leading-tight ${
                      isIn ? "text-[var(--text)]" : "text-[var(--dim)] line-through"
                    }`}
                  >
                    {op.customName}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-sm ${
                      isIn ? "bg-[var(--life)] text-black" : "border border-[var(--border)] bg-[var(--bg)]"
                    }`}
                  >
                    {isIn ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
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
