import type { CSSProperties } from "react";
import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { getEffectiveStats } from "../../lib/kt24Rules";
import type { OperativeState, OperativeTemplate } from "../../types/game";
import { ORDER_LABEL, OrderIcon, Pop, SegmentedBar, StatBlock } from "../hud";
import { AgentArt, WoundFxLayer } from "./AgentArt";
import { resolvePortrait, splitAgentName, type AgentAction } from "./boardUtils";
import { FitText } from "./FitText";
import { TokenBadges, tokensText } from "./Tokens";
import { useWoundFx } from "./useWoundFx";

export const AGENT_ACTION_TEXT: Record<AgentAction["kind"], { status: string; button: string }> = {
  down: { status: "Baja", button: "Baja" },
  play: { status: "Por jugar", button: "Ya jugué" },
  played: { status: "Ya jugó", button: "Ya jugó" },
  react: { status: "Reacciona", button: "Reacción" },
  reacted: { status: "Reaccionó", button: "Reaccionó" },
  "no-react": { status: "Ya jugó", button: "Sin reacción" },
};

const STATUS_TONE: Record<AgentAction["kind"], string> = {
  down: "bg-[var(--danger-deep)] text-[var(--danger-text)]",
  play: "bg-[var(--accent-deep)] text-[var(--accent-text)]",
  played: "bg-[var(--surface-2)] text-[var(--dim)]",
  react: "bg-[var(--life-deep)] text-[var(--life)]",
  reacted: "bg-[var(--surface-2)] text-[var(--life)]",
  "no-react": "bg-[var(--surface-2)] text-[var(--dim)]",
};

interface AgentCardProps {
  op: OperativeState;
  template: OperativeTemplate;
  action: AgentAction;
  index: number;
  isActive: boolean;
  editable: boolean;
  onOpen: () => void;
  onDamage: (damage: number) => void;
  onAction: () => void;
  onToggleOrder: () => void;
}

export function AgentCard({
  op,
  template,
  action,
  index,
  isActive,
  editable,
  onOpen,
  onDamage,
  onAction,
  onToggleOrder,
}: AgentCardProps) {
  const stats = getEffectiveStats(template, op);
  const fx = useWoundFx(op);
  const { name, alias } = splitAgentName(op.customName || template.name);
  const down = stats.incapacitated;
  const hurt = stats.wounded && !down;
  const text = AGENT_ACTION_TEXT[action.kind];
  const pressed = action.kind === "played" || action.kind === "reacted";

  const frame = hurt || down ? "var(--danger-text)" : isActive ? "var(--amber)" : action.kind === "react" ? "var(--life)" : "var(--border-subtle)";
  const orderTone = op.orderState === "conceal" ? "text-[var(--conceal)]" : "text-[var(--accent-text)]";
  const orderTile = (
    <span key={op.orderState} className={`fx-flip w-full flex-col items-center gap-0.5 ${orderTone}`}>
      <OrderIcon order={op.orderState} className="h-6 w-6" />
      <span className="font-sheet text-center text-xs font-bold uppercase leading-none">{ORDER_LABEL[op.orderState]}</span>
    </span>
  );

  return (
    <article
      aria-label={name}
      className="fx-rise min-w-0"
      style={{ "--i": index } as CSSProperties}
    >
      <div
        className={`agent-frame hud-cut h-full p-[2px] ${
          fx?.kind === "damage" ? (fx.strong ? "animate-battle-shake-strong" : "animate-battle-shake") : ""
        }`}
        style={{ backgroundColor: frame }}
      >
        <div className="hud-cut flex h-full flex-col bg-[var(--surface)]">
          <p className="font-sheet flex h-6 text-[13px] font-bold uppercase leading-none">
            <span
              className={`flex flex-1 items-center gap-1 pl-3.5 pr-1 ${
                isActive && !down ? "bg-[var(--amber)] text-[var(--on-accent)]" : STATUS_TONE[action.kind]
              }`}
            >
              {pressed ? <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={4} /> : null}
              {isActive && !down ? "En turno" : text.status}
            </span>
            {hurt ? (
              <span className="fx-pill-in flex shrink-0 items-center bg-[var(--danger-deep)] px-2 text-[var(--danger-text)]">
                Herido<span className="max-[359px]:sr-only">, IMP +1</span>
              </span>
            ) : null}
          </p>

          <div className="flex">
            <button
              type="button"
              onClick={onOpen}
              aria-label={`Abrir la ficha de ${name}${tokensText(op) ? `. Lleva: ${tokensText(op)}` : ""}`}
              className="agent-open relative min-h-[clamp(150px,46vw,196px)] min-w-0 flex-1 overflow-hidden sm:min-h-[200px]"
            >
              <span className="absolute inset-0">
                <AgentArt op={op} src={resolvePortrait(op, template)} />
              </span>
              {action.kind === "react" ? (
                <span aria-hidden="true" className="fx-ready absolute inset-0 z-[2] bg-gradient-to-t from-[var(--life)] to-transparent" />
              ) : null}
              <TokenBadges op={op} max={3} className="absolute inset-x-1 bottom-1 z-[3]" />
              <WoundFxLayer fx={fx} />
            </button>
            <div className="card-stats flex w-[60px] shrink-0 flex-col gap-px bg-[var(--border-subtle)] pl-px max-[359px]:w-[54px]">
              {editable && !down ? (
                <button
                  type="button"
                  onClick={onToggleOrder}
                  aria-label={`Orden de ${name}: ${ORDER_LABEL[op.orderState]}. Tocar para cambiar.`}
                  className="hud-press flex min-h-[46px] flex-[1.2] items-center bg-[var(--surface-2)]"
                >
                  {orderTile}
                </button>
              ) : (
                <span className="flex min-h-[46px] flex-[1.2] items-center bg-[var(--bg)]">{orderTile}</span>
              )}
              <StatBlock
                apl={stats.apl}
                mov={stats.mov}
                baseMov={template.mov}
                save={stats.save}
                wounds={stats.remainingWounds}
                maxWounds={stats.maxWounds}
              />
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-2 px-2.5 pb-2 pt-2">
            <div className={down ? "text-[var(--dim)]" : ""}>
              <FitText text={name} max={19} className="font-sheet font-bold uppercase" />
              {alias ? (
                <span className="block text-[13px] font-semibold leading-tight text-[var(--accent-text)]">{alias}</span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <SegmentedBar value={stats.remainingWounds} max={stats.maxWounds} label={`Heridas de ${name}`} />
              <span
                className={`font-sheet shrink-0 text-[22px] font-bold leading-none tabular-nums ${
                  hurt || down ? "text-[var(--danger-text)]" : "text-[var(--life)]"
                }`}
              >
                <Pop value={stats.remainingWounds} />
                <span className="text-base text-[var(--dim)]">/{stats.maxWounds}</span>
              </span>
            </div>
          </div>

        {editable ? (
          <div className="font-sheet grid grid-cols-[1fr_1.35fr_1fr] divide-x max-[359px]:grid-cols-[1fr_1.1fr_1fr] divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-[13px] font-bold leading-none [&>button]:uppercase">
            <button
              type="button"
              aria-label={`1 de daño a ${name}`}
              disabled={down}
              onClick={() => onDamage(op.damage + 1)}
              className="hud-press flex h-[52px] flex-col items-center justify-center gap-1 text-[var(--danger-text)] disabled:opacity-35"
            >
              <Minus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
              Daño
            </button>
            <button
              type="button"
              aria-pressed={pressed}
              aria-label={`${text.button}: ${name}${action.kind === "no-react" ? ". Con orden Oculto no puede reaccionar" : ""}`}
              disabled={action.kind === "down" || action.kind === "no-react"}
              onClick={onAction}
              className={`hud-press flex h-[52px] flex-col items-center justify-center gap-1 px-0.5 text-center disabled:opacity-45 ${
                action.kind === "react"
                  ? "bg-[var(--life)] text-[var(--on-life)]"
                  : pressed
                    ? "bg-[var(--surface-2)] text-[var(--amber)]"
                    : ""
              }`}
            >
              {action.kind === "react" ? (
                <RotateCcw aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} />
              ) : (
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 items-center justify-center border-2 border-current ${pressed ? "animate-check-pop" : ""}`}
                >
                  {pressed ? <Check className="h-4 w-4" strokeWidth={3.5} /> : null}
                </span>
              )}
              {text.button}
            </button>
            <button
              type="button"
              aria-label={`Curar 1 a ${name}`}
              disabled={op.damage <= 0}
              onClick={() => onDamage(op.damage - 1)}
              className="hud-press flex h-[52px] flex-col items-center justify-center gap-1 text-[var(--life)] disabled:opacity-35"
            >
              <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
              Curar
            </button>
          </div>
        ) : null}
        </div>
      </div>
    </article>
  );
}
