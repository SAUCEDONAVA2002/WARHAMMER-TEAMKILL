import type { CSSProperties } from "react";
import type { DiceDieResult } from "../../../types/game";

type DieState = "crit" | "success" | "blocked" | "fail";

function dieState(die: DiceDieResult): DieState {
  if (die.cancelledBy) return "blocked";
  if (die.isCrit) return "crit";
  return die.isSuccess ? "success" : "fail";
}

const TILE: Record<DieState, string> = {
  crit: "bg-[var(--amber)] text-[var(--on-accent)]",
  success: "bg-[var(--life-deep)] text-[var(--life)] shadow-[inset_0_0_0_2px_var(--life)]",
  blocked: "bg-[var(--danger-deep)] text-[var(--danger-text)]",
  fail: "bg-[var(--surface-2)] text-[var(--dim)]",
};
const WORD: Record<DieState, string> = {
  crit: "crítico",
  success: "éxito",
  blocked: "bloqueado",
  fail: "fallo",
};

export function DiceRow({
  title,
  dice,
  revealed,
  offset = 0,
}: {
  title: string;
  dice: DiceDieResult[];
  revealed: boolean;
  offset?: number;
}) {
  const kept = dice.filter((d) => dieState(d) === "success" || dieState(d) === "crit").length;
  return (
    <div className="flex min-h-[58px] items-center gap-2">
      <p className="font-sheet w-[74px] shrink-0 text-base font-bold uppercase leading-tight">
        {title}
        <span className="block text-[13px] text-[var(--dim)]">
          {!revealed ? `${dice.length} dados` : kept === 1 ? "1 queda" : `${kept} quedan`}
        </span>
      </p>
      <ul className="flex flex-wrap gap-1">
        {dice.map((die, index) => {
          const state = dieState(die);
          return (
            <li
              key={die.id}
              className={`font-sheet flex w-[46px] flex-col items-center py-1 leading-none ${
                revealed ? `fx-die ${TILE[state]}` : "bg-[var(--surface-2)] text-[var(--surface-2)]"
              }`}
              style={{ "--i": index + offset } as CSSProperties}
            >
              <span aria-hidden={!revealed} className={`text-2xl font-bold tabular-nums ${revealed && state === "blocked" ? "line-through decoration-[3px]" : ""}`}>{revealed ? die.value : "0"}</span>
              <span aria-hidden={!revealed} className="mt-0.5 inline-block text-xs font-bold">
                {die.autoRetained && state !== "blocked" ? "cobert." : state === "blocked" ? "bloq." : WORD[state]}
              </span>
            </li>
          );
        })}
        {revealed && dice.length === 0 ? <li className="text-sm text-[var(--dim)]">Sin dados</li> : null}
      </ul>
    </div>
  );
}
