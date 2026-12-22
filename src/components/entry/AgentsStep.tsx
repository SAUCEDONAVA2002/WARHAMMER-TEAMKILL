import { Check } from "lucide-react";
import type { OperativeSeedInput } from "../../lib/backend";
import type { FactionData } from "../../types/game";
import { Pop } from "../hud";
import { StatIcon } from "../OperativeCard";
import { FitText, Portrait, StepTitle } from "./pieces";

interface AgentsStepProps {
  faction?: FactionData;
  roster: OperativeSeedInput[];
  excluded: ReadonlySet<number>;
  onToggle: (index: number) => void;
  onIncludeAll: () => void;
}

export function AgentsStep({ faction, roster, excluded, onToggle, onIncludeAll }: AgentsStepProps) {
  const included = roster.length - excluded.size;
  const templates = new Map(faction?.operatives.map((op) => [op.id, op]));

  return (
    <div className="flex flex-col gap-3">
      <StepTitle
        title="Tus agentes"
        hint={included === 1 ? "Queda uno: el comando necesita al menos un agente." : "Toca una miniatura para dejarla fuera o volver a llevarla."}
      />

      <div className="en-filterbar">
        <div className="flex items-center gap-3">
          <p className="font-sheet shrink-0 text-3xl font-extrabold leading-none tabular-nums" aria-live="polite">
            <Pop value={included} />
            <span className="text-xl text-[var(--dim)]">/{roster.length}</span>
            <span className="sr-only"> agentes en el comando</span>
          </p>
          <div aria-hidden="true" className="flex min-w-0 flex-1 gap-[3px]">
            {roster.map((op, index) => {
              const isIn = !excluded.has(index);
              return (
                <span key={index} className="relative h-10 min-w-0 max-w-10 flex-1 overflow-hidden bg-[var(--surface-2)]">
                  <Portrait
                    src={op.portraitUrl}
                    faction={faction}
                    className={`h-full w-full transition-[opacity,transform] duration-200 ${isIn ? "" : "scale-50 opacity-0"}`}
                  />
                </span>
              );
            })}
          </div>
          {excluded.size > 0 ? (
            <button
              type="button"
              onClick={onIncludeAll}
              className="hud-press fx-fade shrink-0 px-1 text-sm font-bold text-[var(--accent-text)] underline underline-offset-4"
            >
              Llevar todos
            </button>
          ) : null}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {roster.map((op, index) => {
          const isIn = !excluded.has(index);
          const isLast = isIn && included === 1;
          const template = templates.get(op.templateId);
          return (
            <li key={index} className="en-enter" style={{ ["--i" as string]: index + 1 }}>
              <button
                type="button"
                aria-pressed={isIn}
                aria-disabled={isLast}
                onClick={() => {
                  if (!isLast) onToggle(index);
                }}
                className="en-card hud-press hud-cut-sm h-full"
              >
                <Portrait
                  eager
                  src={op.portraitUrl}
                  faction={faction}
                  className={`en-art h-[clamp(120px,36vw,170px)] w-full ${isIn ? "" : "opacity-40 grayscale"}`}
                />
                <span className="flex w-full flex-1 flex-col justify-between gap-2 px-2.5 py-2">
                  <span className="flex items-center gap-2">
                    <FitText max="1.125rem" className={isIn ? "" : "text-[var(--dim)]"}>{op.customName}</FitText>
                    <span
                      key={isIn ? "in" : "out"}
                      className={`fx-pop inline-flex! h-6 min-w-6 shrink-0 items-center justify-center text-[13px] font-bold leading-none ${
                        isIn ? "bg-[var(--accent)] text-[var(--on-accent)]" : "px-1.5 text-[var(--text)] shadow-[inset_0_0_0_1.5px_var(--border)]"
                      }`}
                    >
                      {isIn ? <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3.5} /> : "Fuera"}
                    </span>
                  </span>
                  {template ? (
                    <span className="flex justify-between gap-1 text-sm max-[359px]:grid max-[359px]:grid-cols-2 font-bold tabular-nums text-[var(--dim)]">
                      <span className="flex items-center gap-1"><StatIcon kind="lpa" /><span className="sr-only">LPA </span>{template.apl}</span>
                      <span className="flex items-center gap-1"><StatIcon kind="mov" /><span className="sr-only">Movimiento </span>{template.mov}&quot;</span>
                      <span className="flex items-center gap-1"><StatIcon kind="salv" /><span className="sr-only">Salvación </span>{template.save}+</span>
                      <span className="flex items-center gap-1"><StatIcon kind="heridas" /><span className="sr-only">Heridas </span>{template.wounds}</span>
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
