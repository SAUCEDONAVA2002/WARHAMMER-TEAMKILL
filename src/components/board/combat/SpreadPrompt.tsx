import { useState } from "react";
import { Dices, Eye, ShieldHalf } from "lucide-react";
import { getRemainingWounds, parseWeaponRules } from "../../../lib/kt24Rules";
import { isHiddenInCover, needsCoverTerrain, type CoverTerrain, type VantageDrop } from "../../../lib/vantage";
import type { OperativeState } from "../../../types/game";
import { HudButton } from "../../hud";
import { isStanding, splitAgentName } from "../boardUtils";
import type { BoardState } from "../useBoardState";
import { Toggle } from "./CombatSetup";
import { EffectChoices } from "./EffectChoices";
import { FighterTile } from "./FighterTile";
import { TokenOutcome } from "./FighterTokens";
import type { CombatFlow, CombatOutcome, SpreadShot } from "./useCombatFlow";
import { CoverTerrainPicker, VantagePicker } from "./VantagePicker";

interface SpreadPromptProps {
  board: BoardState;
  flow: CombatFlow;
  outcome: CombatOutcome;
  spread: SpreadShot;
  attacker: OperativeState;
}

/** La app no mide distancias: quien dispara dice a quién más alcanza. */
export function SpreadPrompt({ board, flow, outcome, spread, attacker }: SpreadPromptProps) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [inCover, setInCover] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [vantage, setVantage] = useState<VantageDrop>(0);
  const [coverTerrain, setCoverTerrain] = useState<CoverTerrain | null>(null);

  const isBlast = spread.kind === "blast";
  const nameOf = (id: string) => splitAgentName(board.operatives.find((op) => op.id === id)?.customName ?? "").name;
  const lossOf = (id: string, before: number) => {
    const op = board.operatives.find((o) => o.id === id);
    return op ? before - getRemainingWounds(op.maxWounds, op.damage) : 0;
  };
  const isFull = spread.limit !== null && spread.doneIds.length >= spread.limit;
  const candidates = isBlast ? board.operatives : board.enemiesOf(attacker.playerId);
  const reachable = isFull
    ? []
    : candidates
        .filter((op) => isStanding(op) && !spread.doneIds.includes(op.id))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  const groups = [
    { title: "Rivales", ops: reachable.filter((op) => op.playerId !== attacker.playerId) },
    { title: "Los tuyos", ops: reachable.filter((op) => op.playerId === attacker.playerId) },
  ].filter(({ ops }) => ops.length > 0);
  const picked = reachable.find((op) => op.id === pickedId) ?? null;
  const dealt = lossOf(outcome.defenderId, outcome.defenderBefore);
  const burned = lossOf(outcome.attackerId, outcome.attackerBefore);

  const against = isBlast ? { inCover: spread.inCover, obscured: spread.obscured } : { inCover, obscured };
  const weaponRules = picked ? flow.rulesInSpread(picked, against) : [];
  /** Los secundarios de Área son válidos aunque estén Ocultos; los de Ráfaga tienen que ser blanco válido. */
  const asksTerrain = !isBlast && !!picked && needsCoverTerrain(picked.orderState, inCover, weaponRules, vantage);
  const hidden =
    asksTerrain && isHiddenInCover(picked.orderState, inCover, weaponRules, vantage, coverTerrain);

  const shoot = (op: OperativeState) =>
    void flow.spreadTo(op, {
      ...against,
      ...(isBlast ? { vantageCover: spread.vantageCover } : { coverTerrain }),
      vantage,
    });

  return (
    <div className="flex min-h-full flex-col gap-3">
      <p role="status" className="font-sheet text-xl font-bold leading-tight">
        {nameOf(outcome.defenderId)}: {dealt > 0 ? `${dealt} de daño` : "sin daño"}
        {burned > 0 && outcome.attackerId !== outcome.defenderId ? (
          <span className="block text-[var(--danger-text)]">
            {nameOf(outcome.attackerId)}: {burned} por Sobrecalentamiento
          </span>
        ) : null}
      </p>
      <TokenOutcome key={outcome.combatId} board={board} outcome={outcome} />
      <div>
        <h2 className="text-[26px] font-bold uppercase leading-none">
          {reachable.length === 0 ? "Disparo completo" : isBlast ? "Es de área" : "Es ráfaga"}
        </h2>
        <p className="mt-1.5 text-[17px] leading-snug">
          {reachable.length === 0
            ? "Ya no queda otro blanco para este disparo."
            : `¿Alcanza a alguien más a ${spread.range}" o menos de ${nameOf(spread.primaryId)}?`}
        </p>
        {reachable.length > 0 ? (
          <p className="mt-1 text-sm leading-snug text-[var(--dim)]">
            {isBlast
              ? "Cuentan todos los que ese agente vea, también los tuyos. Tienen la misma cobertura que el primer blanco."
              : "Solo rivales que sean blanco válido y no estén en el alcance de control de tus agentes."}
          </p>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3">
        {groups.map(({ title, ops }) => (
          <section key={title}>
            {groups.length > 1 ? <h3 className="font-sheet mb-1.5 text-lg font-bold uppercase leading-tight">{title}</h3> : null}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(136px,1fr))]">
              {ops.map((op, index) => (
                <FighterTile
                  key={op.id}
                  op={op}
                  template={board.templateOf(op)}
                  selected={op.id === pickedId}
                  index={index}
                  onPick={() => {
                    setPickedId(op.id);
                    setInCover(false);
                    setObscured(false);
                    setVantage(0);
                    flow.clearTargetPicks();
                    setCoverTerrain(null);
                  }}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="combat-cta flex flex-col gap-2">
        {picked && !isBlast ? (
          <div className="fx-rise grid grid-cols-2 gap-2">
            <Toggle
              pressed={inCover}
              onClick={() => setInCover((on) => !on)}
              icon={<ShieldHalf aria-hidden="true" className="hidden h-7 w-7 shrink-0 sm:block" />}
              title="Cobertura"
              effect={parseWeaponRules(weaponRules).saturate ? "Saturación la anula" : "Guarda 1 éxito"}
            />
            <Toggle
              pressed={obscured}
              onClick={() => setObscured((on) => !on)}
              icon={<Eye aria-hidden="true" className="hidden h-7 w-7 shrink-0 sm:block" />}
              title="Oscurecido"
              effect="Pierdes 1 éxito"
            />
          </div>
        ) : null}
        {picked ? <VantagePicker value={vantage} onChange={setVantage} /> : null}
        {asksTerrain ? <CoverTerrainPicker value={coverTerrain} onChange={setCoverTerrain} /> : null}
        {hidden && coverTerrain ? (
          <p className="text-sm leading-snug text-[var(--conceal)]">
            Oculto tras terreno pesado: no es blanco válido para la ráfaga.
          </p>
        ) : null}
        {picked ? (
          <EffectChoices
            choices={flow.effectsInSpread(picked, against)}
            names={{ attacker: nameOf(attacker.id), defender: nameOf(picked.id) }}
            onPick={flow.pickEffect}
          />
        ) : null}
        {picked ? (
          <HudButton
            tone="primary"
            size="lg"
            disabled={flow.launching || board.busy || hidden}
            onClick={() => shoot(picked)}
            icon={<Dices aria-hidden="true" className="h-6 w-6" />}
            className="w-full"
          >
            Disparar a {nameOf(picked.id)}
          </HudButton>
        ) : null}
        <HudButton tone={picked ? "secondary" : "primary"} size={picked ? "md" : "lg"} onClick={flow.endSpread} className="w-full">
          {reachable.length === 0 ? "Seguir" : "No, terminar"}
        </HudButton>
      </div>
    </div>
  );
}
