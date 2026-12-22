import type { CSSProperties } from "react";
import { Droplet } from "lucide-react";
import type { FactionData } from "../../types/game";
import { SegmentedBar, StatBlock } from "../hud";
import { Figure } from "./Figure";
import { isCleanMiniatureUrl } from "./miniatures";

interface OperativeGridProps {
  faction: FactionData;
  onOpen: (index: number, from: DOMRect) => void;
}

export function OperativeGrid({ faction, onOpen }: OperativeGridProps) {
  return (
    <ul className="lib-grid grid grid-cols-2 gap-2.5 @min-[36rem]:grid-cols-3 @min-[52rem]:grid-cols-4">
      {faction.operatives.map((operative, index) => (
        <li key={operative.id} className="fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
          <div className="lib-card hud-cut relative flex h-full flex-col bg-[var(--surface)]">
            <div className="relative aspect-[3/4]">
              <Figure
                src={isCleanMiniatureUrl(operative.portraitUrl) ? operative.portraitUrl : null}
                emblem={faction.iconSvg}
              />
            </div>
            <div className="flex flex-1 flex-col gap-1 border-t-2 border-[var(--border)] px-2 pb-2 pt-1.5">
              <p className="font-sheet text-base font-bold uppercase leading-tight">
                <span className="mr-1.5 tabular-nums text-[var(--accent-text)]">{String(index + 1).padStart(2, "0")}</span>
                {operative.name}
              </p>
              {operative.codename ? (
                <p className="font-sheet text-sm font-semibold leading-tight text-[var(--accent-text)]">«{operative.codename}»</p>
              ) : null}
              <div className="lib-fill mt-auto flex items-center gap-1.5 pt-1">
                <Droplet aria-hidden="true" className="h-3.5 w-3.5 shrink-0 fill-current text-[var(--accent-text)]" />
                <SegmentedBar value={operative.wounds} max={operative.wounds} label={`Heridas de ${operative.name}`} />
                <span className="font-sheet shrink-0 text-lg font-bold leading-none tabular-nums">{operative.wounds}</span>
              </div>
            </div>
            <StatBlock
              apl={operative.apl}
              mov={operative.mov}
              baseMov={operative.mov}
              save={operative.save}
              wounds={operative.wounds}
              maxWounds={operative.wounds}
            />
            <button
              type="button"
              className="lib-hit"
              aria-label={`Ver ficha de ${operative.name}: LPA ${operative.apl}, movimiento ${operative.mov}, salvación ${operative.save}+, heridas ${operative.wounds}`}
              onClick={(event) => {
                const figure = event.currentTarget.parentElement?.querySelector(".lib-figure");
                onOpen(index, (figure ?? event.currentTarget).getBoundingClientRect());
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
