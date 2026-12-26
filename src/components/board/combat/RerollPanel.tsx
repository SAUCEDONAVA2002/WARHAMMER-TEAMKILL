import { useState } from "react";
import { Dices } from "lucide-react";
import { teamRerollText } from "../../../data/teamRerolls";
import {
  COMMAND_REROLL_COST,
  isInstant,
  offerFits,
  rerollOffers,
  sideContext,
  type CombatSide,
  type RerollOffer,
} from "../../../lib/combatStages";
import type { CombatRollState, DiceDieResult, RerollRule } from "../../../types/game";
import { HudButton, HudChip } from "../../hud";
import type { BoardState } from "../useBoardState";
import type { DicePick } from "./DiceRow";

const RULE_LABEL: Record<Exclude<RerollRule, "power">, string> = {
  balanced: "Equilibrado",
  ceaseless: "Incesante",
  relentless: "Implacable",
  command: `Mando, ${COMMAND_REROLL_COST} PM`,
  team: "Otra regla de mi equipo",
};

const keyOf = ({ rule, power }: RerollOffer): string => power?.id ?? rule;

function labelOf({ rule, power }: RerollOffer): string {
  if (rule !== "power") return RULE_LABEL[rule];
  return [power?.name, ...(power && power.cost > 0 ? [`${power.cost} PM`] : [])].join(", ");
}

/** Lo que hace el botón con esa regla puesta. */
function verbOf({ power }: RerollOffer): string {
  if (!power || power.action.kind === "reroll") return "Repetir";
  return power.action.kind === "raise" ? "Mejorar" : "Usar";
}

function hintFor(offer: RerollOffer): string {
  if (offer.power) return offer.power.text.charAt(0).toUpperCase() + offer.power.text.slice(1);
  if (offer.team) return teamRerollText(offer.team);
  if (offer.limit === 1) return "Toca el dado que quieras repetir.";
  if (offer.sameValue) return "Toca un dado: se eligen todos los que sacaron lo mismo.";
  return "Toca los dados que quieras repetir.";
}

/** Elección de dados del lado que decide. Vive aquí para que las filas y los botones compartan lo elegido. */
export function useReroll(board: BoardState, combat: CombatRollState, side: CombatSide | null) {
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());

  const player = board.current;
  const operativeId = side === "defender" ? combat.defenderOperativeId : combat.attackerOperativeId;
  const operative = board.operatives.find((op) => op.id === operativeId);
  const offers = side && player && operative ? rerollOffers(combat, side, sideContext(player, operative)) : [];
  const offer = offers.find((o) => keyOf(o) === chosenKey) ?? offers[0] ?? null;
  const dice = side === "defender" ? combat.defenseDice : combat.attackDice;
  const selected = new Set(dice.filter((die) => picked.has(die.id) && offer?.fits(die)).map((die) => die.id));

  const toggle = (die: DiceDieResult) => {
    if (!offer) return;
    const fits = (list: DiceDieResult[]) => offerFits(offer, dice, list);
    const chosen = dice.filter((d) => selected.has(d.id));
    const alike = dice.filter((d) => offer.fits(d) && d.value === die.value);
    let next = [...chosen, die];
    if (selected.has(die.id)) next = chosen.filter((d) => d.id !== die.id);
    else if (offer.sameValue && !chosen.some((d) => d.value === die.value)) next = fits(alike) ? alike : [die];
    else if (!fits(next)) next = [die];
    setPicked(new Set(next.map((d) => d.id)));
  };

  const instant = offer !== null && isInstant(offer);
  const pick: DicePick | undefined = offer && !instant
    ? { verb: verbOf(offer), selected, canPick: (die) => offerFits(offer, dice, [die]), onToggle: toggle }
    : undefined;

  return {
    offers,
    offer,
    selected,
    pick,
    ready: instant || selected.size > 0,
    outOfCp: (player?.commandPoints ?? 0) < COMMAND_REROLL_COST,
    choose: (next: RerollOffer) => {
      setChosenKey(keyOf(next));
      setPicked(new Set());
    },
    confirm: async () => {
      if (!offer || (!instant && selected.size === 0)) return;
      await board.rerollCombat(combat, { rule: offer.rule, dieIds: [...selected], power: offer.power?.id });
      setPicked(new Set());
    },
  };
}

export type Reroll = ReturnType<typeof useReroll>;

export function RerollPanel({ board, reroll, onKeep }: { board: BoardState; reroll: Reroll; onKeep: () => void }) {
  const { offers, offer, selected } = reroll;
  return (
    <div className="fx-rise flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-sheet text-xl font-bold uppercase leading-tight">
          {offers.some(({ power }) => power) ? "¿Cambias tus dados?" : "¿Repites dados?"}
        </h3>
        {reroll.pick ? (
          <p aria-live="polite" className="font-sheet shrink-0 text-base font-bold tabular-nums text-[var(--accent-text)]">
            {selected.size === 1 ? "1 elegido" : `${selected.size} elegidos`}
          </p>
        ) : null}
      </div>
      <div role="group" aria-label="Regla para repetir" className="flex flex-wrap gap-1.5">
        {offers.map((item) => (
          <HudChip key={keyOf(item)} selected={item === offer} onClick={() => reroll.choose(item)}>
            {labelOf(item)}
          </HudChip>
        ))}
        {reroll.outOfCp ? (
          <span className="flex min-h-11 items-center border border-dashed border-[var(--border)] px-3 text-[13px] text-[var(--dim)]">
            Mando: no te quedan PM
          </span>
        ) : null}
      </div>
      {offer ? <p className="text-sm leading-snug text-[var(--dim)]">{hintFor(offer)}</p> : null}
      <div className="flex gap-2">
        <HudButton size="lg" disabled={board.busy} onClick={onKeep} className="flex-1">
          Dejar así
        </HudButton>
        <HudButton
          tone="primary"
          size="lg"
          disabled={board.busy || !reroll.ready}
          onClick={() => void reroll.confirm()}
          icon={<Dices aria-hidden="true" className="h-6 w-6" />}
          className="flex-1"
        >
          {[offer ? verbOf(offer) : "Repetir", selected.size > 1 ? selected.size : ""].join(" ").trim()}
        </HudButton>
      </div>
    </div>
  );
}
