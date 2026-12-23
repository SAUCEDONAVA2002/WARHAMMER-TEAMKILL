import type { CSSProperties } from "react";
import { Star } from "lucide-react";
import type { FactionData } from "../../types/game";
import { FactionEmblem, Figure } from "./Figure";
import { getLeadMiniature } from "./miniatures";
import { Highlight } from "./text";

interface FactionGridProps {
  factions: FactionData[];
  tokens: string[];
  favorites?: string[];
  onToggleFavorite?: (factionId: string) => void;
  onSelect: (factionId: string, from: DOMRect) => void;
}

export function FactionGrid({ factions, tokens, favorites = [], onToggleFavorite, onSelect }: FactionGridProps) {
  return (
    <ul className="lib-grid grid grid-cols-2 gap-2.5 @min-[36rem]:grid-cols-3 @min-[52rem]:grid-cols-4 @min-[66rem]:grid-cols-5">
      {factions.map((faction, index) => (
        <li key={faction.id} className="lib-cv fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
          <div className="lib-card hud-cut relative flex h-full flex-col bg-[var(--surface)]">
            <div className="relative aspect-[3/4]">
              <Figure src={getLeadMiniature(faction)} emblem={faction.iconSvg} />
            </div>
            <div className="flex flex-1 flex-col gap-1 border-t-2 border-[var(--border)] px-2.5 pb-2.5 pt-2">
              <p className="font-sheet text-[1.0625rem] font-bold uppercase leading-tight">
                <Highlight text={faction.name} tokens={tokens} />
              </p>
              <p className="mt-auto flex items-center gap-1.5 text-xs text-[var(--dim)]">
                <span className="text-[var(--accent-text)]">
                  <FactionEmblem svg={faction.iconSvg} className="block h-4 w-4" />
                </span>
                {faction.allegiance} · Escuadra de {faction.teamSize}
              </p>
              {faction.hasFullDatasheets ? null : (
                <p className="font-sheet text-xs font-bold uppercase text-[var(--amber)]">Ficha táctica</p>
              )}
            </div>
            {onToggleFavorite ? (
              <button type="button" aria-pressed={favorites.includes(faction.id)}
                aria-label={favorites.includes(faction.id) ? `Quitar ${faction.name} de favoritas` : `Marcar ${faction.name} como favorita`}
                onClick={() => onToggleFavorite(faction.id)}
                className="hud-press absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center text-[var(--amber)]">
                <Star aria-hidden="true" className="h-6 w-6" fill={favorites.includes(faction.id) ? "currentColor" : "none"} />
              </button>
            ) : null}
            <button
              type="button"
              className="lib-hit"
              aria-label={`Ver facción ${faction.name}, ${faction.allegiance}, escuadra de ${faction.teamSize}`}
              onClick={(event) => {
                const figure = event.currentTarget.parentElement?.querySelector(".lib-figure");
                onSelect(faction.id, (figure ?? event.currentTarget).getBoundingClientRect());
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
