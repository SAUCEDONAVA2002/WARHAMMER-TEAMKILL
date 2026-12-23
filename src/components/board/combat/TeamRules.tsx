import { combatRulesFor } from "../../../data/combatRules";
import type { OperativeState } from "../../../types/game";
import { isStanding, splitAgentName } from "../boardUtils";
import type { BoardState } from "../useBoardState";

interface TeamRulesProps {
  board: BoardState;
  attacker: OperativeState;
  defender: OperativeState;
  mode: "shoot" | "fight";
}

/** Reglas de equipo y de ficha que la app no calcula: dependen de distancias, fichas o decisiones en la mesa. */
export function TeamRules({ board, attacker, defender, mode }: TeamRulesProps) {
  const groups = ([["attack", attacker], ["defend", defender]] as const).map(([role, op]) => ({
    op,
    texts: combatRulesFor({
      factionId: board.playersById[op.playerId]?.factionId ?? "",
      templateId: op.templateId,
      role,
      kind: mode,
      standing: board.opsOf(op.playerId).filter(isStanding).map((mate) => mate.templateId),
      skill: board.skillOf(op.playerId),
    }),
  }));
  if (groups.every((group) => group.texts.length === 0)) return null;

  return (
    <section className="bg-[var(--surface)] px-3 py-2.5">
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight">Reglas de equipo: se aplican a mano</h3>
      {groups.map(({ op, texts }) =>
        texts.length > 0 ? (
          <div key={op.id} className="mt-1.5">
            <h4 className="text-[15px] font-bold leading-snug text-[var(--accent-text)]">
              {splitAgentName(op.customName).name}
            </h4>
            <ul className="mt-0.5 flex flex-col gap-1 text-[15px] leading-snug">
              {texts.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
    </section>
  );
}
