import { useState } from "react";
import { Backpack, ChevronRight } from "lucide-react";
import type { LoadoutOption } from "../../data/loadouts";
import { describeLoadout, type Loadout } from "../../lib/loadout";
import type { PlayerRecord } from "../../types/game";
import { BottomSheet } from "../hud";

export function loadoutNames(factionId: string, loadout: Loadout): string {
  const { choices, equipment } = describeLoadout(factionId, loadout);
  return [...choices, ...equipment].map(({ option }) => option.name).join(", ") || "Sin equipo";
}

function Item({ option, tag }: { option: LoadoutOption; tag: string }) {
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-xl font-bold uppercase leading-tight">
          {option.name}
          <span className="block text-sm font-semibold normal-case text-[var(--dim)]">{option.englishName}</span>
        </h3>
        <span className="shrink-0 text-sm font-bold text-[var(--accent-text)]">{tag}</span>
      </div>
      <p className="mt-1 text-[15px] leading-snug text-[var(--dim)]">{option.text}</p>
    </li>
  );
}

export function LoadoutDetails({ factionId, loadout }: { factionId: string; loadout: Loadout }) {
  const { choices, equipment } = describeLoadout(factionId, loadout);
  return (
    <ul className="divide-y divide-[var(--border-subtle)]">
      {choices.map(({ title, option }) => (
        <Item key={option.id} option={option} tag={title} />
      ))}
      {equipment.map(({ option, isUniversal }) => (
        <Item key={option.id} option={option} tag={isUniversal ? "Universal" : "De facción"} />
      ))}
      {equipment.length === 0 ? <li className="py-3 text-[15px] text-[var(--dim)]">No lleva equipo.</li> : null}
    </ul>
  );
}

interface LoadoutStripProps {
  owner: PlayerRecord;
  loadout: Loadout;
}

/** Tácticas y equipo del comando, a la vista en la partida; al tocar se leen las reglas. */
export function LoadoutStrip({ owner, loadout }: LoadoutStripProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="hud-cut-sm hud-press flex min-h-11 w-full items-center gap-2.5 bg-[var(--surface)] px-3 py-1.5 text-left"
      >
        <Backpack aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--accent-text)]" />
        <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">
          <span className="sr-only">Equipo: </span>
          {loadoutNames(owner.factionId, loadout)}
        </span>
        <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--dim)]" />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={`Equipo de ${owner.displayName}`}>
        <LoadoutDetails factionId={owner.factionId} loadout={loadout} />
      </BottomSheet>
    </>
  );
}
