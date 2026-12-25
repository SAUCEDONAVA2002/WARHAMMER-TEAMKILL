import type { CSSProperties } from "react";
import type { DiceDieResult } from "../../../types/game";

type DieState = "crit" | "success" | "blocked" | "used" | "fail";

function dieState(die: DiceDieResult, used?: ReadonlyMap<string, string>): DieState {
  if (die.cancelledBy) return "blocked";
  if (used?.has(die.id)) return "used";
  if (die.isCrit) return "crit";
  return die.isSuccess ? "success" : "fail";
}

const TILE: Record<DieState, string> = {
  crit: "bg-[var(--amber)] text-[var(--on-accent)]",
  success: "bg-[var(--life-deep)] text-[var(--life)] shadow-[inset_0_0_0_2px_var(--life)]",
  blocked: "bg-[var(--danger-deep)] text-[var(--danger-text)]",
  used: "bg-[var(--surface-2)] text-[var(--dim)] shadow-[inset_0_0_0_1px_var(--border)]",
  fail: "bg-[var(--surface-2)] text-[var(--dim)]",
};
const WORD: Record<DieState, string> = {
  crit: "crítico",
  success: "éxito",
  blocked: "bloq.",
  used: "usado",
  fail: "fallo",
};

function dieWord(die: DiceDieResult, state: DieState, keptWord: string): string {
  if (die.cancelledBy === "obscured" || (die.settled && !die.isSuccess)) return "desc.";
  if (die.cancelledBy === "ignored") return "ignor.";
  if (die.autoRetained && state === "success") return keptWord;
  return WORD[state];
}

export interface DicePick {
  /** Qué hace tocar un dado, para quien usa lector de pantalla. */
  verb: string;
  selected: ReadonlySet<string>;
  canPick: (die: DiceDieResult) => boolean;
  onToggle: (die: DiceDieResult) => void;
}

export function DiceRow({
  title,
  dice,
  revealed,
  offset = 0,
  keptWord = "cobert.",
  pick,
  used,
}: {
  title: string;
  dice: DiceDieResult[];
  /** Todos, ninguno, o los que ya cayeron. */
  revealed: boolean | ((die: DiceDieResult) => boolean);
  offset?: number;
  /** Cómo se llama un éxito guardado sin tirar. */
  keptWord?: string;
  /** Si está, los dados se tocan para elegir. */
  pick?: DicePick;
  /** Dados ya gastados en cuerpo a cuerpo y qué hicieron. */
  used?: ReadonlyMap<string, string>;
}) {
  const isShown = typeof revealed === "function" ? revealed : () => revealed;
  const allShown = dice.every(isShown);
  const kept = dice.filter((d) => ["success", "crit"].includes(dieState(d, used))).length;
  return (
    <div className="flex min-h-[58px] items-center gap-2">
      <p className="font-sheet w-[74px] shrink-0 text-base font-bold uppercase leading-tight">
        {title}
        <span className="block text-[13px] text-[var(--dim)]">
          {!allShown ? `${dice.length} ${dice.length === 1 ? "dado" : "dados"}` : kept === 1 ? "1 queda" : `${kept} quedan`}
        </span>
      </p>
      <ul className="flex flex-wrap gap-1">
        {dice.map((die, index) => {
          const shown = isShown(die);
          const state = dieState(die, used);
          const again = die.rerolledFrom !== undefined;
          const word = used?.get(die.id) ?? dieWord(die, state, keptWord);
          const face = (
            <>
              <span className="flex items-baseline gap-1">
                {again ? (
                  <span aria-hidden="true" className={`text-base font-semibold line-through decoration-2 ${shown ? "" : "text-[var(--dim)]"}`}>
                    {die.rerolledFrom}
                  </span>
                ) : null}
                <span aria-hidden={!shown} className={`text-2xl font-bold tabular-nums ${shown && state === "blocked" ? "line-through decoration-[3px]" : ""}`}>
                  {shown ? die.value : "0"}
                </span>
              </span>
              <span aria-hidden={!shown} className="mt-0.5 inline-block text-xs font-bold">
                {word}
              </span>
              {again && shown ? <span className="sr-only">, repetido, antes {die.rerolledFrom}</span> : null}
            </>
          );
          const tile = `font-sheet flex w-[46px] flex-col items-center py-1 leading-none ${
            shown ? TILE[state] : "bg-[var(--surface-2)] text-[var(--surface-2)]"
          }`;
          const on = pick?.selected.has(die.id) ?? false;
          return (
            <li
              key={`${die.id}:${die.rerolledFrom ?? ""}`}
              className={shown ? "fx-die" : ""}
              style={{ "--i": pick ? 0 : index + offset } as CSSProperties}
            >
              {pick && shown && pick.canPick(die) ? (
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${pick.verb} el ${die.value}, ${word}`}
                  onClick={() => pick.onToggle(die)}
                  className={`${tile} hud-press min-h-[52px] ${on ? "outline-3 outline-offset-2 outline-[var(--accent)]" : ""}`}
                >
                  {face}
                </button>
              ) : (
                <div className={`${tile} ${pick ? "min-h-[52px] opacity-60" : ""}`}>{face}</div>
              )}
            </li>
          );
        })}
        {allShown && dice.length === 0 ? <li className="text-sm text-[var(--dim)]">Sin dados</li> : null}
      </ul>
    </div>
  );
}
