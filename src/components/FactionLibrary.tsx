import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { FACTIONS } from "../data/factions";
import type { FactionData } from "../types/game";
import { HudButton, HudChip, IconButton } from "./hud";
import { ChipStrip } from "./library/ChipStrip";
import { FactionDetail, type DetailTab } from "./library/FactionDetail";
import { FactionGrid } from "./library/FactionGrid";
import { scrollParent } from "./library/motion";
import { SearchHeader } from "./library/SearchHeader";
import { matchesAll, queryTokens } from "./library/text";
import { favoritesFirst, loadFavorites, toggleFavorite } from "../lib/favoriteFactions";
import "../styles/library.css";

export interface FactionLibraryProps {
  factions?: FactionData[];
  initialFactionId?: string | null;
  title?: string;
  onClose?: () => void;
  onSelectFaction?: (factionId: string) => void;
}

type AllegianceFilter = "Todas" | "Favoritas" | "Imperium" | "Caos" | "Xenos";

const ALLEGIANCES: AllegianceFilter[] = ["Todas", "Favoritas", "Imperium", "Caos", "Xenos"];

export function FactionLibrary({
  factions = FACTIONS,
  initialFactionId = null,
  title = "Biblioteca de Facciones",
  onClose,
  onSelectFaction,
}: FactionLibraryProps) {
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [allegiance, setAllegiance] = useState<AllegianceFilter>("Todas");
  const [onlyFull, setOnlyFull] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);

  const [selectedFactionId, setSelectedFactionId] = useState<string | null>(initialFactionId);
  const [detailTab, setDetailTab] = useState<DetailTab>("operatives");
  const [sheet, setSheet] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const [returned, setReturned] = useState(false);

  const root = useRef<HTMLElement>(null);
  const gridScroll = useRef(0);
  const shownId = useRef<string | null>(null);

  const selectedFaction = factions.find((f) => f.id === selectedFactionId) ?? null;

  const openFaction = (factionId: string, from: DOMRect | null) => {
    if (root.current) gridScroll.current = scrollParent(root.current).scrollTop;
    setOrigin(from);
    setSheet(null);
    setDetailTab("operatives");
    setSelectedFactionId(factionId);
  };

  const backToList = () => {
    setSheet(null);
    setReturned(true);
    setSelectedFactionId(null);
  };

  useEffect(() => {
    if (!initialFactionId) return;
    setSelectedFactionId(initialFactionId);
    setDetailTab("operatives");
    setSheet(null);
  }, [initialFactionId]);

  // La ficha empieza arriba y al volver la lista queda donde estaba.
  useLayoutEffect(() => {
    if (shownId.current === selectedFactionId || !root.current) return;
    shownId.current = selectedFactionId;
    scrollParent(root.current).scrollTop = selectedFactionId ? 0 : gridScroll.current;
  }, [selectedFactionId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      if (selectedFactionId) backToList();
      else onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, selectedFactionId]);

  const tokens = useMemo(() => queryTokens(search), [search]);
  const searched = useMemo(
    () =>
      factions.filter(
        (f) =>
          (!onlyFull || f.hasFullDatasheets) &&
          (tokens.length === 0 || matchesAll(`${f.name} ${f.englishName} ${f.summary} ${f.allegiance}`, tokens)),
      ),
    [factions, tokens, onlyFull],
  );
  const filtered = favoritesFirst(allegiance === "Todas" ? searched : allegiance === "Favoritas" ? searched.filter((f) => favorites.includes(f.id)) : searched.filter((f) => f.allegiance === allegiance), favorites);
  const chips = useMemo(
    () =>
      ALLEGIANCES.map((id) => ({
        id,
        label: id,
        count: id === "Todas" ? searched.length : id === "Favoritas" ? searched.filter((f) => favorites.includes(f.id)).length : searched.filter((f) => f.allegiance === id).length,
      })),
    [searched],
  );
  const hasPartial = factions.some((f) => !f.hasFullDatasheets);

  const clearFilters = () => {
    setSearch("");
    setSearchOpen(false);
    setAllegiance("Todas");
    setOnlyFull(false);
  };

  return (
    <section ref={root} className="@container mx-auto w-full max-w-6xl overflow-x-clip">
      {selectedFaction ? (
        <FactionDetail
          key={selectedFaction.id}
          faction={selectedFaction}
          tab={detailTab}
          onTab={setDetailTab}
          origin={origin}
          sheet={sheet}
          onSheet={setSheet}
          onBack={backToList}
          onClose={onClose}
          onSelectFaction={onSelectFaction}
        />
      ) : null}

      <div hidden={selectedFaction !== null} className={returned ? "lib-returned" : ""}>
        <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg)] px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <SearchHeader
            open={searchOpen}
            query={search}
            onOpen={() => setSearchOpen(true)}
            onClose={() => {
              setSearchOpen(false);
              setSearch("");
            }}
            onQuery={setSearch}
            label="Buscar facción"
            placeholder="kasrkin, vigías, necrones"
            trailing={
              onClose ? (
                <IconButton label="Cerrar biblioteca" onClick={onClose}>
                  <X aria-hidden="true" className="h-5 w-5" />
                </IconButton>
              ) : null
            }
          >
            <h1 className="text-lg font-extrabold uppercase leading-[1.1] @min-[36rem]:text-2xl">{title}</h1>
          </SearchHeader>
          <div className="mt-1">
            <ChipStrip label="Filtrar por bando" options={chips} value={allegiance} onChange={setAllegiance} fit />
            {hasPartial ? (
              <div className="px-1 pt-1">
                <HudChip selected={onlyFull} onClick={() => setOnlyFull((value) => !value)}>
                  Con hojas completas
                </HudChip>
              </div>
            ) : null}
          </div>
        </header>

        <div className="p-3">
          <p role="status" className="sr-only">
            {filtered.length} de {factions.length} facciones
          </p>
          {filtered.length === 0 ? (
            <div className="hud-panel fx-fade p-5 text-center">
              <p className="font-sheet text-xl font-bold uppercase">
                {search.trim() ? `Sin facciones para «${search.trim()}»` : "Sin facciones con este filtro"}
              </p>
              <p className="mt-1 text-sm text-[var(--dim)]">
                {allegiance === "Todas" ? "Revisa la palabra buscada." : `Estás filtrando por ${allegiance}.`}
              </p>
              <HudButton className="mt-3" onClick={clearFilters}>
                Quitar filtros
              </HudButton>
            </div>
          ) : (
            <div key={allegiance} className={returned ? "lib-from-left" : ""}>
              <FactionGrid factions={filtered} tokens={tokens} favorites={favorites} onToggleFavorite={(id) => setFavorites(toggleFavorite(id, favorites))} onSelect={openFaction} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
