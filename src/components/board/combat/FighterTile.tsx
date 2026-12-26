import type { CSSProperties } from "react";
import { getRemainingWounds } from "../../../lib/kt24Rules";
import type { OperativeState, OperativeTemplate } from "../../../types/game";
import { ORDER_LABEL, OrderIcon, SegmentedBar } from "../../hud";
import { isHurt, resolvePortrait, splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import { Portrait } from "../Portrait";
import { TokenBadges, tokensText } from "../Tokens";

interface FighterTileProps {
  op: OperativeState;
  template: OperativeTemplate;
  selected: boolean;
  index: number;
  isActive?: boolean;
  onPick: () => void;
}

export function FighterTile({ op, template, selected, index, isActive = false, onPick }: FighterTileProps) {
  const { name, alias } = splitAgentName(op.customName || template.name);
  const hurt = isHurt(op);
  const left = getRemainingWounds(op.maxWounds, op.damage);
  const notes = [hurt ? "herido" : null, op.activated ? "ya jugó" : null, ORDER_LABEL[op.orderState].toLowerCase(), tokensText(op)];
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${name}, ${left} de ${op.maxWounds} heridas, ${notes.filter(Boolean).join(", ")}`}
      onClick={onPick}
      className="fx-rise hud-press hud-cut min-w-0 p-[2px] text-left"
      style={{
        "--i": index,
        backgroundColor: selected ? "var(--accent)" : hurt ? "var(--danger)" : "var(--border-subtle)",
      } as CSSProperties}
    >
      <span className="hud-cut flex h-full flex-col bg-[var(--surface)]">
        <span className="relative block">
          <Portrait
            src={resolvePortrait(op, template)}
            className={`h-[clamp(112px,34vw,150px)] w-full [@media(max-height:500px)]:h-28 ${op.activated ? "saturate-50 brightness-75" : ""}`}
          />
          <TokenBadges op={op} max={3} className="absolute inset-x-1 bottom-1" />
        </span>
        <span className="flex flex-1 flex-col justify-between gap-1.5 px-2 pb-2 pt-1.5">
          <span>
            <FitText text={name} max={17} lines={2} className="font-sheet font-bold uppercase" />
            {alias ? <span className="block text-xs font-semibold leading-tight text-[var(--accent-text)]">{alias}</span> : null}
          </span>
          <span className="block">
            <span
              className={`font-sheet mb-1 flex items-center justify-between gap-1 text-[13px] font-bold leading-none ${
                op.orderState === "conceal" ? "text-[var(--conceal)]" : "text-[var(--dim)]"
              }`}
            >
              <span className="flex items-center gap-1">
                <OrderIcon order={op.orderState} className="h-4 w-4" />
                {isActive ? <span className="text-[var(--amber)]">En turno</span> : op.activated ? "Ya jugó" : null}
              </span>
              <span className={`text-lg tabular-nums ${hurt ? "text-[var(--danger-text)]" : "text-[var(--life)]"}`}>
                {left}
              </span>
            </span>
            <SegmentedBar value={left} max={op.maxWounds} label={`Heridas de ${name}`} className="h-1.5" />
          </span>
        </span>
      </span>
    </button>
  );
}
