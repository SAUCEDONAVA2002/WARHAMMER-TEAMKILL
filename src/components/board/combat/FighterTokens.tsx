import { useState } from "react";
import { CircleDot } from "lucide-react";
import { combatTokens } from "../../../lib/combatTokens";
import { tokensOn, type TokenChange } from "../../../lib/tokens";
import type { CombatRollState, OperativeState } from "../../../types/game";
import { HudButton } from "../../hud";
import { splitAgentName } from "../boardUtils";
import { TokenSheet, tokensText } from "../Tokens";
import type { BoardState } from "../useBoardState";
import type { CombatOutcome } from "./useCombatFlow";

/** Fichas de los dos antes de tirar: de ellas salen las reglas de abajo. */
export function FighterTokens({ board, fighters }: { board: BoardState; fighters: readonly OperativeState[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = fighters.filter((op) => (op.tokens?.length ?? 0) > 0 || (board.canEdit && board.tokensFor(op).length > 0));
  if (shown.length === 0) return null;
  return (
    <section className="bg-[var(--surface)] px-3 py-2.5">
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight">Fichas</h3>
      <ul className="mt-1 flex flex-col gap-1.5">
        {shown.map((op) => {
          const { name } = splitAgentName(op.customName);
          return (
            <li key={op.id} className="flex items-center gap-3">
              <span className="min-w-0 flex-1 text-[15px] leading-snug">
                <span className="font-bold text-[var(--accent-text)]">{name}</span>
                <span className="block text-[var(--dim)]">{tokensText(op) || "Sin fichas"}</span>
              </span>
              <HudButton aria-label={`Fichas de ${name}`} onClick={() => setOpenId(op.id)} className="shrink-0">
                Cambiar
              </HudButton>
            </li>
          );
        })}
      </ul>
      <TokenSheet op={fighters.find((op) => op.id === openId) ?? null} board={board} onClose={() => setOpenId(null)} />
    </section>
  );
}

const changeText = ({ carrier, def, by }: TokenChange): string => {
  const what = Math.abs(by) > 1 ? `${Math.abs(by)} fichas` : "una ficha";
  return `${splitAgentName(carrier.customName).name} ${by > 0 ? "gana" : "pierde"} ${what} de ${def.name}.`;
};

const changeKey = ({ def, carrier, by }: TokenChange): string => `${def.id}:${carrier.id}:${Math.sign(by)}`;

/** Fichas que pondrá o gastará la tirada en cuanto se aplique. */
export function comingTokens(combat: CombatRollState, board: BoardState): string[] {
  if (combat.status !== "defense_ready") return [];
  return combatTokens(combat, board).changes.map(changeText);
}

/** Lo que cambió la tirada, y lo que su dueño tiene que confirmar porque la app no lo vio. */
export function TokenOutcome({ board, outcome }: { board: BoardState; outcome: CombatOutcome }) {
  const [answered, setAnswered] = useState<readonly string[]>([]);
  const { operatives, current } = board;
  const { changes, unsure } = outcome.tokens;
  const opOf = (id: string) => operatives.find((op) => op.id === id);
  const applies = ({ def, carrier, ownerId, by }: TokenChange): boolean => {
    const count = tokensOn(opOf(carrier.id) ?? {}, def.id, ownerId);
    return by < 0 ? count > 0 : count < (def.max ?? 1);
  };
  const asked = unsure.filter(
    (change) => board.canEdit && change.ownerId === current?.id && !answered.includes(changeKey(change)) && applies(change),
  );
  const answer = (change: TokenChange) => setAnswered((prev) => [...prev, changeKey(change)]);
  if (changes.length === 0 && asked.length === 0) return null;
  return (
    <section aria-label="Fichas" className="w-full max-w-xl bg-[var(--surface)] px-3 py-2.5">
      {changes.map((change) => (
        <p key={changeKey(change)} className="font-sheet flex items-center gap-2 text-lg font-bold leading-tight">
          <CircleDot aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--accent-text)]" />
          {changeText(change)}
        </p>
      ))}
      {asked.map((change) => (
        <div key={changeKey(change)} className="mt-1.5 flex flex-wrap items-center gap-2">
          <p className="min-w-40 flex-1 text-[15px] leading-snug">{change.ask}</p>
          <span className="flex gap-1.5">
            <HudButton onClick={() => answer(change)}>No</HudButton>
            <HudButton
              tone="primary"
              disabled={board.busy}
              onClick={() => {
                const op = opOf(change.carrier.id);
                if (!op) return;
                answer(change);
                void board.changeToken(op, change.def, change.ownerId, change.by);
              }}
            >
              Sí
            </HudButton>
          </span>
        </div>
      ))}
    </section>
  );
}
