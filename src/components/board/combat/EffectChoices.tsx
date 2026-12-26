import { Check } from "lucide-react";
import type { EffectChoice } from "../../../lib/autoEffects";
import { combatSetup } from "../../../lib/combatStages";
import type { CombatSide } from "../../../lib/fight";
import { usedPowers } from "../../../lib/powers";
import type { CombatRollState } from "../../../types/game";
import { HudChip } from "../../hud";

const ORDER: Record<EffectChoice["kind"], number> = { fact: 0, use: 1, auto: 2 };

const useLabel = ({ kind, cost }: EffectChoice): string | null =>
  cost > 0 ? `${cost} PM` : kind === "use" ? "Gasta un uso" : null;

interface EffectChoicesProps {
  choices: readonly EffectChoice[];
  names: Record<CombatSide, string>;
  onPick: (key: string, value: boolean | string) => void;
}

/** Reglas que la app aplica en este ataque: las que ya valen, las que dependen de la mesa y las que gastan algo. */
export function EffectChoices({ choices, names, onPick }: EffectChoicesProps) {
  if (choices.length === 0) return null;
  return (
    <section className="bg-[var(--surface)] px-3 py-2.5">
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight">Reglas que aplica la app</h3>
      {(["attacker", "defender"] as const).map((side) => {
        const own = choices.filter((choice) => choice.side === side).sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
        if (own.length === 0) return null;
        return (
          <div key={side} className="mt-1.5">
            <h4 className="text-[15px] font-bold leading-snug text-[var(--accent-text)]">{names[side]}</h4>
            <ul className="mt-1 flex flex-col gap-1.5">
              {own.map((choice) => (
                <li key={choice.key}>
                  {choice.options.length > 0 ? (
                    <OptionRow choice={choice} onPick={onPick} />
                  ) : (
                    <SwitchRow choice={choice} onPick={onPick} />
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function ChoiceText({ choice }: { choice: EffectChoice }) {
  const label = useLabel(choice);
  return (
    <>
      <span className="font-sheet block text-lg font-bold leading-tight">
        {choice.title}
        {label ? <span className="ml-2 text-sm text-[var(--amber)]">{label}</span> : null}
      </span>
      {choice.texts.map((text) => (
        <span key={text} className="block text-sm leading-snug text-[var(--dim)]">
          {text}
        </span>
      ))}
    </>
  );
}

type RowProps = Pick<EffectChoicesProps, "onPick"> & { choice: EffectChoice };

function SwitchRow({ choice, onPick }: RowProps) {
  return (
    <button
      type="button"
      aria-pressed={choice.on}
      onClick={() => onPick(choice.key, !choice.on)}
      className={`hud-press flex min-h-12 w-full items-center gap-3 px-3 py-1.5 text-left ${choice.on ? "bg-[var(--accent-deep)]" : "bg-[var(--surface-2)]"}`}
    >
      <span className="min-w-0 flex-1">
        <ChoiceText choice={choice} />
      </span>
      <span
        aria-hidden="true"
        className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 ${
          choice.on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"
        }`}
      >
        {choice.on ? <Check className="h-4 w-4" strokeWidth={4} /> : null}
      </span>
    </button>
  );
}

function OptionRow({ choice, onPick }: RowProps) {
  return (
    <div
      role="group"
      aria-label={choice.title}
      className={`px-3 py-1.5 ${choice.on ? "bg-[var(--accent-deep)]" : "bg-[var(--surface-2)]"}`}
    >
      <ChoiceText choice={choice} />
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {choice.options.map(({ id, label }) => {
          const selected = choice.on && choice.picked === id;
          return (
            <HudChip key={id} selected={selected} onClick={() => onPick(choice.key, selected ? false : id)}>
              {label}
            </HudChip>
          );
        })}
      </div>
    </div>
  );
}

/** Lo que ya se sumó a esta tirada, al lanzarla o después, para que los dos jugadores lo vean. */
export function AppliedRules({ combat, names }: { combat: CombatRollState; names: Record<CombatSide, string> }) {
  const { effects } = combatSetup(combat);
  const groups = (["attacker", "defender"] as const).flatMap((side) => {
    const lines = [
      ...(effects?.[side]?.lines ?? []),
      ...usedPowers(combat, side).map(({ name, text }) => `${name}: ${text}`),
    ];
    return lines.length > 0 ? [{ side, lines }] : [];
  });
  if (groups.length === 0) return null;
  return (
    <section className="bg-[var(--surface)] px-3 py-2.5">
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight">Ya aplicado en esta tirada</h3>
      {groups.map(({ side, lines }) => (
        <div key={side} className="mt-1.5">
          <h4 className="text-[15px] font-bold leading-snug text-[var(--accent-text)]">{names[side]}</h4>
          <ul className="mt-0.5 flex flex-col gap-1 text-[15px] leading-snug">
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
