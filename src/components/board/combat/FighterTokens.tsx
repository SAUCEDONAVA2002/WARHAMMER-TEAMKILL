import { useState } from "react";
import { CircleDot } from "lucide-react";
import { TOKEN_BY_ID } from "../../../data/tokens";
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

const nameOf = ({ carrier }: TokenChange): string => splitAgentName(carrier.customName).name;

/** Fichas que pondrá la tirada en cuanto se aplique. */
export function comingTokens(combat: CombatRollState, board: BoardState): string[] {
  if (combat.status !== "defense_ready") return [];
  return combatTokens(combat, board).changes.map((change) => `${nameOf(change)} gana una ficha de ${change.def.name}.`);
}

/** Lo que dejó la tirada, y lo que falta por confirmar cuando los dados se tiraron en la mesa. */
export function TokenOutcome({ board, outcome }: { board: BoardState; outcome: CombatOutcome }) {
  const [answered, setAnswered] = useState<readonly string[]>([]);
  const { combat, operatives, current } = board;
  const gained = operatives.flatMap((op) =>
    (op.tokens ?? [])
      .filter((token) => token.combatId === outcome.combatId)
      .map((token) => `${splitAgentName(op.customName).name}: ${TOKEN_BY_ID.get(token.id)?.name}`),
  );
  const before = new Map([
    [outcome.attackerId, outcome.attackerBefore],
    [outcome.defenderId, outcome.defenderBefore],
  ]);
  const opOf = (id: string) => operatives.find((op) => op.id === id);
  const asked =
    combat?.id === outcome.combatId && board.canEdit
      ? combatTokens(combat, {
          ...board,
          operatives: operatives.map((op) => ({ ...op, damage: op.maxWounds - (before.get(op.id) ?? op.maxWounds - op.damage) })),
        }).unsure.filter(
          ({ def, carrier, ownerId }) =>
            ownerId === current?.id &&
            !answered.includes(def.id) &&
            tokensOn(opOf(carrier.id) ?? {}, def.id, ownerId) < (def.max ?? 1),
        )
      : [];
  if (gained.length === 0 && asked.length === 0) return null;
  return (
    <section aria-label="Fichas" className="w-full max-w-xl bg-[var(--surface)] px-3 py-2.5">
      {gained.map((line) => (
        <p key={line} className="font-sheet flex items-center gap-2 text-lg font-bold leading-tight">
          <CircleDot aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--accent-text)]" />
          {line}
        </p>
      ))}
      {asked.map((change) => (
        <div key={change.def.id} className="mt-1.5 flex flex-wrap items-center gap-2">
          <p className="min-w-40 flex-1 text-[15px] leading-snug">
            {change.def.gain?.on === "crit" ? "¿Algún crítico le hizo daño" : "¿Retuviste algún crítico al atacar"} a {nameOf(change)}? Entonces gana {change.def.name}.
          </p>
          <span className="flex gap-1.5">
            <HudButton onClick={() => setAnswered((prev) => [...prev, change.def.id])}>No</HudButton>
            <HudButton
              tone="primary"
              disabled={board.busy}
              onClick={() => {
                const op = opOf(change.carrier.id);
                if (op) void board.changeToken(op, change.def, change.ownerId, 1);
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
