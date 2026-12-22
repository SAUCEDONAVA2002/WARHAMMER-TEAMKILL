import { Crosshair, Minus } from "lucide-react";
import { getRemainingWounds, isWounded } from "../../../lib/kt24Rules";
import type { OperativeState } from "../../../types/game";
import { HudButton, SegmentedBar } from "../../hud";
import { isStanding, resolvePortrait, splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import { Portrait } from "../Portrait";
import type { BoardState } from "../useBoardState";
import type { CombatOutcome } from "./useCombatFlow";

interface CasualtyProps {
  op: OperativeState;
  before: number;
  board: BoardState;
  large: boolean;
  owed?: number;
}

function Casualty({ op, before, board, large, owed = 0 }: CasualtyProps) {
  const template = board.templateOf(op);
  const { name } = splitAgentName(op.customName || template.name);
  const left = getRemainingWounds(op.maxWounds, op.damage);
  const lost = before - left;
  const down = left === 0;
  const hurt = !down && isWounded(op.maxWounds, op.damage);
  const status = owed > 0 ? `Recibe ${owed}` : down ? "Baja" : hurt ? "Herido" : lost > 0 ? "Aguanta" : "Ileso";
  const alarm = down || hurt || owed > 0;
  return (
    <figure className="fx-rise flex w-full max-w-sm flex-col items-center gap-2">
      <div
        className={`agent-frame hud-cut p-[3px] ${large ? "h-[clamp(170px,36dvh,340px)] w-[62%]" : "h-[clamp(110px,18dvh,170px)] w-[34%]"} ${lost > 0 || owed > 0 ? "animate-battle-shake-strong" : ""}`}
        style={{ backgroundColor: alarm ? "var(--danger-text)" : "var(--border)" }}
      >
        <div className="hud-cut h-full bg-[var(--surface)]">
          <span className="agent-art block h-full w-full" data-state={down ? "down" : "ready"}>
            <Portrait src={resolvePortrait(op, template)} eager className="h-full w-full" />
          </span>
        </div>
      </div>
      <figcaption className="w-full text-center">
        <FitText text={name} max={large ? 28 : 19} className="font-sheet font-bold uppercase" />
        <p className={`font-sheet font-bold uppercase leading-none ${large ? "fx-slam mt-1 text-5xl" : "text-xl"} ${alarm ? "text-[var(--danger-text)]" : "text-[var(--life)]"}`}>
          {status}
        </p>
        <div className="mx-auto mt-2 flex max-w-[260px] items-center gap-2">
          <SegmentedBar value={left} max={op.maxWounds} label={`Heridas de ${name}`} className="h-3" />
          <span className="font-sheet shrink-0 text-xl font-bold tabular-nums">
            {left}/{op.maxWounds}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

interface CombatResultProps {
  board: BoardState;
  outcome: CombatOutcome;
  onMarkPlayed: (op: OperativeState) => void;
  onAgain: () => void;
}

export function CombatResult({ board, outcome, onMarkPlayed, onAgain }: CombatResultProps) {
  const attacker = board.operatives.find((op) => op.id === outcome.attackerId);
  const defender = board.operatives.find((op) => op.id === outcome.defenderId);
  if (!attacker || !defender) return null;
  const attackerHit = getRemainingWounds(attacker.maxWounds, attacker.damage) < outcome.attackerBefore;
  const isOwner = board.canEdit && attacker.playerId === board.current?.id;
  const owed = attackerHit ? 0 : outcome.replyDamage;
  const canNote = isOwner && owed > 0;
  const canMark = isOwner && !canNote && !attacker.activated && isStanding(attacker);
  const attackerName = splitAgentName(attacker.customName).name;

  return (
    <div role="status" className="flex min-h-full flex-col items-center gap-3">
      <h2 className="text-[26px] font-bold uppercase leading-none">Combate resuelto</h2>
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-4">
        <Casualty op={defender} before={outcome.defenderBefore} board={board} large />
        {attackerHit || owed > 0 ? (
          <Casualty op={attacker} before={outcome.attackerBefore} board={board} large={false} owed={owed} />
        ) : null}
      </div>
      <div className="combat-cta flex w-[calc(100%+24px)] flex-col gap-2">
        {canNote ? (
          <HudButton
            tone="primary"
            size="lg"
            disabled={board.busy}
            onClick={() => board.setDamage(attacker, Math.min(attacker.maxWounds, attacker.damage + owed))}
            icon={<Minus aria-hidden="true" className="h-6 w-6" />}
            className="w-full text-center"
          >
            <FitText text={`Anotar ${owed} a ${attackerName}`} max={20} />
          </HudButton>
        ) : null}
        {canMark ? (
          <HudButton tone="primary" size="lg" onClick={() => onMarkPlayed(attacker)} className="w-full text-center">
            <FitText text={`Ya jugué con ${attackerName}`} max={20} />
          </HudButton>
        ) : null}
        <HudButton
          tone={canNote || canMark || !board.canEdit ? "secondary" : "primary"}
          size={canNote || canMark ? "md" : "lg"}
          onClick={onAgain}
          icon={<Crosshair aria-hidden="true" className="h-5 w-5" />}
          className="w-full"
        >
          {board.canEdit ? "Preparar otro ataque" : "Cerrar"}
        </HudButton>
      </div>
    </div>
  );
}
