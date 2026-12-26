import { useState } from "react";
import { Crosshair, Dices, Minus } from "lucide-react";
import { soakFor } from "../../../lib/combatTokens";
import { getRemainingWounds, isWounded } from "../../../lib/kt24Rules";
import type { OperativeState } from "../../../types/game";
import { HudButton, SegmentedBar } from "../../hud";
import { isStanding, resolvePortrait, splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import { Portrait } from "../Portrait";
import type { BoardState } from "../useBoardState";
import { TokenOutcome } from "./FighterTokens";
import { SpreadPrompt } from "./SpreadPrompt";
import type { CombatFlow, CombatOutcome } from "./useCombatFlow";

interface CasualtyProps {
  op: OperativeState;
  before: number;
  board: BoardState;
  paired: boolean;
  owed?: number;
}

function Casualty({ op, before, board, paired, owed = 0 }: CasualtyProps) {
  const template = board.templateOf(op);
  const { name } = splitAgentName(op.customName || template.name);
  const left = getRemainingWounds(op.maxWounds, op.damage);
  const lost = before - left;
  const down = left === 0;
  const hurt = !down && isWounded(op.maxWounds, op.damage);
  const status = owed > 0 ? `Recibe ${owed}` : down ? "Baja" : hurt ? "Herido" : lost > 0 ? "Aguanta" : "Ileso";
  const alarm = down || hurt || owed > 0;
  return (
    <figure className="casualty fx-rise flex w-full max-w-sm flex-col items-center gap-2">
      <div
        className={`casualty-art agent-frame hud-cut p-[3px] ${paired ? "h-[clamp(130px,30dvh,300px)] w-full" : "h-[clamp(130px,36dvh,340px)] w-[62%]"} ${lost > 0 || owed > 0 ? "animate-battle-shake-strong" : ""}`}
        style={{ backgroundColor: alarm ? "var(--danger-text)" : "var(--border)" }}
      >
        <div className="hud-cut h-full bg-[var(--surface)]">
          <span className="agent-art block h-full w-full" data-state={down ? "down" : "ready"}>
            <Portrait src={resolvePortrait(op, template)} eager className="h-full w-full" />
          </span>
        </div>
      </div>
      <figcaption className="w-full text-center">
        <FitText text={name} max={paired ? 19 : 28} className="font-sheet font-bold uppercase" />
        <p className={`font-sheet font-bold uppercase leading-none fx-slam mt-1 ${paired ? "text-3xl" : "text-5xl"} ${alarm ? "text-[var(--danger-text)]" : "text-[var(--life)]"}`}>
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
  flow: CombatFlow;
  outcome: CombatOutcome;
  onMarkPlayed: (op: OperativeState) => void;
}

export function CombatResult({ board, flow, outcome, onMarkPlayed }: CombatResultProps) {
  /** Daño que cada uno ignoró gastando su ficha. */
  const [soaked, setSoaked] = useState<Record<string, number>>({});
  const attacker = board.operatives.find((op) => op.id === outcome.attackerId);
  const defender = board.operatives.find((op) => op.id === outcome.defenderId);
  if (!attacker || !defender) return null;
  const attackerHit = getRemainingWounds(attacker.maxWounds, attacker.damage) < outcome.attackerBefore;
  const isOwner = board.canEdit && attacker.playerId === board.current?.id;
  if (isOwner && outcome.spread && isStanding(attacker)) {
    return <SpreadPrompt board={board} flow={flow} outcome={outcome} spread={outcome.spread} attacker={attacker} />;
  }
  const owed = attackerHit || soaked[attacker.id] !== undefined ? 0 : outcome.replyDamage;
  const bothHit = attackerHit || owed > 0;
  const canNote = isOwner && owed > 0;
  const canMark = isOwner && !canNote && !attacker.activated && isStanding(attacker);
  const attackerName = splitAgentName(attacker.customName).name;
  const soaks = (["attacker", "defender"] as const).flatMap((side) => {
    const op = side === "attacker" ? attacker : defender;
    const mine = board.canEdit && op.playerId === board.current?.id;
    const soak = mine && board.combat?.id === outcome.combatId ? soakFor(board.combat, side, op) : null;
    return soak && soaked[op.id] === undefined
      ? [{ op, soak, before: side === "attacker" ? outcome.attackerBefore : outcome.defenderBefore }]
      : [];
  });

  return (
    <div role="status" className="flex min-h-full flex-col items-center gap-3">
      <h2 className="text-[26px] font-bold uppercase leading-none">Combate resuelto</h2>
      <div className={`grid w-full max-w-xl flex-1 place-content-center justify-items-center gap-3 ${bothHit ? "grid-cols-2 items-start" : ""}`}>
        {bothHit ? (
          <Casualty op={attacker} before={outcome.attackerBefore} board={board} paired owed={owed} />
        ) : null}
        <Casualty op={defender} before={outcome.defenderBefore} board={board} paired={bothHit} />
      </div>
      <TokenOutcome key={outcome.combatId} board={board} outcome={outcome} />
      {[attacker, defender].map((op) =>
        soaked[op.id] === undefined ? null : (
          <p key={op.id} role="status" className="font-sheet text-lg font-bold leading-tight text-[var(--life)]">
            {splitAgentName(op.customName).name} ignora {soaked[op.id]} de daño.
          </p>
        ),
      )}
      {soaks.map(({ op, soak, before }) => (
        <HudButton
          key={op.id}
          disabled={board.busy}
          onClick={() => setSoaked((prev) => ({ ...prev, [op.id]: board.soakDamage(op, soak, before) }))}
          icon={<Dices aria-hidden="true" className="h-5 w-5 shrink-0" />}
          className="w-full max-w-xl normal-case!"
        >
          Gastar {soak.def.name} de {splitAgentName(op.customName).name}: ignorar 1D6 de daño
        </HudButton>
      ))}
      <div className="result-actions combat-cta flex w-[calc(100%+24px)] flex-col gap-2">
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
          onClick={flow.restart}
          icon={<Crosshair aria-hidden="true" className="h-5 w-5" />}
          className="w-full"
        >
          {board.canEdit ? "Preparar otro ataque" : "Cerrar"}
        </HudButton>
      </div>
    </div>
  );
}
