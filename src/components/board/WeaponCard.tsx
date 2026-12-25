import { ChevronRight } from "lucide-react";
import { getEffectiveHit } from "../../lib/kt24Rules";
import type { WeaponProfile } from "../../types/game";
import { WeaponIcon } from "./icons";

interface WeaponCardProps {
  weapon: WeaponProfile;
  hurt: boolean;
  /** Usos que quedan, en las granadas. */
  note?: string;
  onAttack?: () => void;
}

export function WeaponCard({ weapon, hurt, note, onAttack }: WeaponCardProps) {
  const hit = getEffectiveHit(weapon.hit, hurt);
  const content = (
    <>
      <span className="hud-cut-sm flex h-12 w-12 shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--accent-text)]">
        <WeaponIcon kind={weapon.kind} className="h-7 w-7" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="font-sheet block text-xl font-bold uppercase leading-tight">{weapon.name}</span>
        <span className="font-sheet mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-2xl font-bold leading-none tabular-nums">
          <span>
            <span className="mr-1 text-[13px] text-[var(--dim)]">ATQ</span>
            {weapon.atk}
          </span>
          <span className={hurt ? "text-[var(--danger-text)]" : ""}>
            <span className="mr-1 text-[13px] text-[var(--dim)]">IMP</span>
            {hurt ? <s className="mr-1 text-base text-[var(--dim)]">{weapon.hit}+</s> : null}
            {hit}+
          </span>
          <span>
            <span className="mr-1 text-[13px] text-[var(--dim)]">DAÑO</span>
            {weapon.dmgNormal}/{weapon.dmgCrit}
          </span>
        </span>
        {weapon.rules.length > 0 ? (
          <span className="mt-1.5 block text-sm leading-snug text-[var(--dim)]">{weapon.rules.join(", ")}</span>
        ) : null}
        {note ? <span className="mt-1 block text-sm font-bold text-[var(--accent-text)]">{note}</span> : null}
      </span>
      {onAttack ? <ChevronRight aria-hidden="true" className="h-6 w-6 shrink-0 self-center text-[var(--accent-text)]" /> : null}
    </>
  );
  const shell = "hud-cut flex w-full items-start gap-3 bg-[var(--surface)] p-3 text-left";
  return onAttack ? (
    <button type="button" onClick={onAttack} aria-label={`Atacar con ${weapon.name}`} className={`hud-press ${shell}`}>
      {content}
    </button>
  ) : (
    <div className={shell}>{content}</div>
  );
}
