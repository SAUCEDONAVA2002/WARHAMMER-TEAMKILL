import type { CoverTerrain, VantageDrop } from "../../../lib/vantage";
import { HudChip } from "../../hud";

const DROPS: ReadonlyArray<{ value: VantageDrop; label: string }> = [
  { value: 0, label: "No" },
  { value: 2, label: '2" o más' },
  { value: 4, label: '4" o más' },
];

export function VantagePicker({ value, onChange }: { value: VantageDrop; onChange: (drop: VantageDrop) => void }) {
  return (
    <fieldset className="hud-cut bg-[var(--surface)] px-4 pb-3 pt-2">
      <legend className="font-sheet float-left w-full text-xl font-bold uppercase leading-tight">Dispara desde Vantage</legend>
      <p className="clear-both text-sm leading-snug text-[var(--dim)]">¿Cuánto más abajo está el objetivo?</p>
      <div className="mt-2 flex gap-1.5">
        {DROPS.map((drop) => (
          <HudChip
            key={drop.value}
            selected={drop.value === value}
            onClick={() => onChange(drop.value)}
            className="flex-1 justify-center px-2!"
          >
            {drop.label}
          </HudChip>
        ))}
      </div>
    </fieldset>
  );
}

const TERRAINS: ReadonlyArray<{ value: CoverTerrain; label: string }> = [
  { value: "light", label: "Solo ligero" },
  { value: "heavy", label: "Pesado" },
];

export function CoverTerrainPicker({
  value,
  onChange,
}: {
  value: CoverTerrain | null;
  onChange: (terrain: CoverTerrain) => void;
}) {
  return (
    <fieldset className="hud-cut bg-[var(--surface)] px-4 pb-3 pt-2">
      <legend className="font-sheet float-left w-full text-xl font-bold uppercase leading-tight">¿Qué le da cobertura?</legend>
      <p className="clear-both text-sm leading-snug text-[var(--dim)]">
        Está Oculto. Desde Vantage solo el terreno ligero deja de ocultarlo.
      </p>
      <div className="mt-2 flex gap-1.5">
        {TERRAINS.map((terrain) => (
          <HudChip
            key={terrain.value}
            selected={terrain.value === value}
            onClick={() => onChange(terrain.value)}
            className="flex-1 justify-center px-2!"
          >
            {terrain.label}
          </HudChip>
        ))}
      </div>
    </fieldset>
  );
}
