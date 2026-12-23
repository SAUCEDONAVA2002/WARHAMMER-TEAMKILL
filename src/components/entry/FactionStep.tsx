import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, Star, X } from "lucide-react";
import { favoritesFirst, loadFavorites, toggleFavorite } from "../../lib/favoriteFactions";
import type { FactionData } from "../../types/game";
import { HudChip, IconButton } from "../hud";
import { leadPortrait, normalizeSearch } from "./entryData";
import { FactionEmblem, FitText, Portrait, StepTitle } from "./pieces";

type Allegiance = FactionData["allegiance"] | "all" | "favorites";

const STAGGERED_CARDS = 8;

const FactionCard = memo(function FactionCard({
  faction,
  selected,
  index,
  favorite,
  onToggleFavorite,
  onSelect,
}: {
  faction: FactionData;
  selected: boolean;
  index: number;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <li
      className={`relative ${index < STAGGERED_CARDS ? "en-enter" : "en-lazy"}`}
      style={{ ["--i" as string]: index + 1 }}
    >
      <button
        type="button"
        aria-label={favorite ? `Quitar ${faction.name} de favoritas` : `Marcar ${faction.name} como favorita`}
        aria-pressed={favorite}
        onClick={() => onToggleFavorite(faction.id)}
        className="hud-press absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center text-[var(--amber)]"
      >
        <Star aria-hidden="true" className="h-6 w-6" fill={favorite ? "currentColor" : "none"} />
      </button>
      <button
        type="button"
        data-faction={faction.id}
        aria-pressed={selected}
        onClick={() => onSelect(faction.id)}
        className="en-card hud-press hud-cut-sm h-full"
      >
        <Portrait
          eager={index < STAGGERED_CARDS}
          src={leadPortrait(faction)}
          faction={faction}
          className="en-art h-[clamp(112px,32vw,148px)] w-full"
        />
        {selected ? <span className="en-flash" /> : null}
        <span className={`flex min-h-[58px] w-full flex-1 items-center gap-2 px-2.5 py-1.5 ${selected ? "bg-[var(--surface-2)]" : ""}`}>
          {selected ? (
            <span className="fx-pop inline-flex! h-6 w-6 shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--on-accent)]">
              <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3.5} />
            </span>
          ) : (
            <FactionEmblem faction={faction} className="h-6 w-6" />
          )}
          <FitText max="1.0625rem" className="flex-1">{faction.name}</FitText>
        </span>
      </button>
    </li>
  );
});

interface FactionStepProps {
  factions: FactionData[];
  factionId: string;
  onSelect: (factionId: string) => void;
}

export function FactionStep({ factions, factionId, onSelect }: FactionStepProps) {
  const [allegiance, setAllegiance] = useState<Allegiance>("all");
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);
  const gridRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const allegiances = useMemo(() => {
    const counts = new Map<FactionData["allegiance"], number>();
    for (const f of factions) counts.set(f.allegiance, (counts.get(f.allegiance) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [factions]);

  const needle = normalizeSearch(query.trim());
  const matches = favoritesFirst(factions, favorites).filter(
    (f) =>
      (allegiance === "all" || (allegiance === "favorites" ? favorites.includes(f.id) : f.allegiance === allegiance)) &&
      normalizeSearch(`${f.name} ${f.englishName} ${f.allegiance}`).includes(needle),
  );

  useEffect(() => {
    if (searching) searchRef.current?.focus();
  }, [searching]);

  useEffect(() => {
    const selected = gridRef.current?.querySelector('[aria-pressed="true"]');
    if (selected && selected.getBoundingClientRect().top > window.innerHeight * 0.7) {
      selected.scrollIntoView({ block: "center" });
    }
  }, []);

  const closeSearch = () => {
    setSearching(false);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-3">
      <StepTitle title="Tu comando" />

      <div className="en-filterbar">
        {searching ? (
          <div className="fx-fade flex items-center gap-2" role="search">
            <input
              ref={searchRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") closeSearch();
              }}
              aria-label="Buscar facción"
              placeholder="Kasrkin, orkos, necrones"
              className="min-w-0 flex-1 border border-[var(--border)] bg-[var(--surface)] px-3 text-base"
            />
            <IconButton label="Cerrar la búsqueda" onClick={closeSearch}>
              <X aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="scroll-strip -ml-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-0.5 pl-4">
              <HudChip selected={allegiance === "all"} onClick={() => setAllegiance("all")}>
                Todas <span className="tabular-nums">{factions.length}</span>
              </HudChip>
              <HudChip selected={allegiance === "favorites"} onClick={() => setAllegiance("favorites")}>
                ★ Favoritas <span className="tabular-nums">{favorites.length}</span>
              </HudChip>
              {allegiances.map(([name, count]) => (
                <HudChip key={name} selected={allegiance === name} onClick={() => setAllegiance(name)}>
                  {name} <span className="tabular-nums">{count}</span>
                </HudChip>
              ))}
            </div>
            <IconButton label="Buscar facción" onClick={() => setSearching(true)}>
              <Search aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </div>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="fx-rise flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="text-[15px] text-[var(--dim)]">
            Ninguna facción coincide con «{query.trim()}»{allegiance === "all" ? "" : ` en ${allegiance}`}.
          </p>
          <HudChip
            selected={false}
            onClick={() => {
              setQuery("");
              setAllegiance("all");
            }}
          >
            Ver las {factions.length} facciones
          </HudChip>
        </div>
      ) : (
        <ul ref={gridRef} className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {matches.map((f, index) => (
            <FactionCard key={f.id} faction={f} index={index} selected={f.id === factionId} favorite={favorites.includes(f.id)} onToggleFavorite={(id) => setFavorites(toggleFavorite(id, favorites))} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </div>
  );
}
