import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Flame, RotateCcw } from "lucide-react";
import { getRemainingWounds } from "../../../lib/kt24Rules";
import type { CombatRollState, OperativeState } from "../../../types/game";
import { HudButton, IconButton } from "../../hud";
import { prefersReducedMotion, resolvePortrait, splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import { Portrait } from "../Portrait";
import type { BoardState } from "../useBoardState";
import { DiceRow } from "./DiceRow";
import { replyDamage } from "./meleeResolution";

type DiceModule = typeof import("../../WarhammerDice3D");

/** El componente crea una lista nueva en cada render si no recibe una, y los dados vuelven a caer. */
export const NO_INITIATIVE: [] = [];

export const loadDice = (): Promise<DiceModule> => import("../../WarhammerDice3D");

const DEFENSE_WAIT_MS = 900;
/** Si el teléfono no puede dibujar los dados en 3D, el resultado sale igual. */
const REVEAL_FALLBACK_MS = 4200;
const CRIT_MS = 1400;
const FRAME_HEIGHT = "h-[clamp(88px,17dvh,170px)]";

function Corner({
  op,
  board,
  damage,
  owed = 0,
  side,
}: {
  op: OperativeState;
  board: BoardState;
  damage: number | null;
  /** Daño que la sala no aplica sola: se anota después. */
  owed?: number;
  side: "left" | "right";
}) {
  const template = board.templateOf(op);
  const { name } = splitAgentName(op.customName || template.name);
  const left = getRemainingWounds(op.maxWounds, op.damage);
  const after = Math.max(0, left - (damage ?? 0));
  const hit = Boolean(damage) || owed > 0;
  const status = damage
    ? after === 0
      ? "Cae"
      : `De ${left} a ${after}`
    : owed > 0
      ? `Recibe ${owed}`
      : `${left} de ${op.maxWounds}`;
  return (
    <div className={`min-w-0 ${side === "left" ? "fx-left" : "fx-right"}`}>
      <div className={`${FRAME_HEIGHT} ${hit ? "animate-battle-shake" : ""}`}>
        <Portrait src={resolvePortrait(op, template)} eager className="h-full w-full" />
      </div>
      <div className={`mt-1 ${side === "right" ? "text-right" : ""}`}>
        <FitText text={name} max={16} className="font-sheet font-bold uppercase" />
        <p className={`font-sheet text-lg font-bold leading-tight tabular-nums ${hit ? "text-[var(--danger-text)]" : "text-[var(--dim)]"}`}>
          {status}
        </p>
      </div>
    </div>
  );
}

interface CombatLiveProps {
  board: BoardState;
  combat: CombatRollState;
  revealed: boolean;
  onReveal: () => void;
  onDismiss: () => void;
  onApply: () => void;
}

export function CombatLive({ board, combat, revealed, onReveal, onDismiss, onApply }: CombatLiveProps) {
  const attacker = board.operatives.find((op) => op.id === combat.attackerOperativeId);
  const defender = board.operatives.find((op) => op.id === combat.defenderOperativeId);
  const attackerPlayer = board.playersById[combat.attackerPlayerId];
  const defenderPlayer = board.playersById[combat.defenderPlayerId];
  const defenseIn = combat.defenseDice.length > 0;
  // Cada aviso de la sala trae objetos nuevos con los mismos dados; sin esto, volverían a rodar.
  const throwKey = JSON.stringify([combat.attackDice, combat.defenseDice, combat.hotRoll]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const thrown = useMemo(() => combat, [combat.id, throwKey]);
  const [diceReady, setDiceReady] = useState(defenseIn || revealed);
  const [diceModule, setDiceModule] = useState<DiceModule | null>(null);
  const [critical, setCritical] = useState<CombatRollState["hasCriticalBanner"]>(null);
  const revealedBefore = useRef(revealed);

  useEffect(() => {
    if (defenseIn) {
      setDiceReady(true);
      return;
    }
    const timer = window.setTimeout(() => setDiceReady(true), DEFENSE_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [defenseIn, combat.id]);

  const latestReveal = useRef(onReveal);
  latestReveal.current = onReveal;

  useEffect(() => {
    let active = true;
    loadDice().then(
      (module) => active && setDiceModule(module),
      () => active && latestReveal.current(),
    );
    return () => {
      active = false;
    };
  }, []);

  const rolling = diceReady && diceModule !== null;
  useEffect(() => {
    if (revealed || !rolling) return;
    const timer = window.setTimeout(
      () => latestReveal.current(),
      prefersReducedMotion() ? 600 : REVEAL_FALLBACK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [revealed, rolling, combat.id]);

  useEffect(() => {
    if (!revealed || revealedBefore.current) return;
    revealedBefore.current = true;
    if (!combat.hasCriticalBanner) return;
    setCritical(combat.hasCriticalBanner);
    navigator.vibrate?.([60, 40, 120]);
    const timer = window.setTimeout(() => setCritical(null), CRIT_MS);
    return () => window.clearTimeout(timer);
  }, [revealed, combat.hasCriticalBanner]);

  if (!attacker || !defender) return null;

  const Dice = diceModule?.WarhammerDice3D;

  const isAttacker = board.current?.id === combat.attackerPlayerId;
  const canApply = board.canEdit && (isAttacker || board.current?.id === combat.defenderPlayerId);
  const strikes = combat.meleePairs ?? [];
  const selfDamage = combat.hotRoll?.triggered ? combat.hotRoll.selfDamage : 0;
  const anyDamage = combat.resolvedDamage + selfDamage > 0;
  const attackerName = splitAgentName(attacker.customName).name;
  const defenderName = splitAgentName(defender.customName).name;

  return (
    <div className="combat-live relative flex min-h-full flex-col gap-2">
      <h2 className="sr-only">
        {attackerName} ataca a {defenderName} con {combat.weaponName}
      </h2>
      <div className="live-corners grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)] items-start gap-2">
        <Corner op={attacker} board={board} damage={revealed ? selfDamage : null} owed={revealed ? replyDamage(combat) : 0} side="left" />
        <div className={`flex flex-col items-center justify-center gap-1 text-center ${FRAME_HEIGHT}`}>
          <FitText text={combat.weaponName} max={revealed ? 14 : 19} lines={revealed ? 2 : 3} className="font-sheet font-bold uppercase" />
          {revealed ? (
            <p className={`fx-slam font-sheet font-bold uppercase leading-none ${combat.resolvedDamage > 0 ? "text-[var(--danger-text)]" : "text-[var(--dim)]"}`}>
              <span className="block text-[clamp(52px,10dvh,84px)] leading-[0.82] tabular-nums">{combat.resolvedDamage}</span>
              <span className="mt-1 block text-lg">de daño</span>
            </p>
          ) : (
            <span className="text-[13px] font-semibold leading-tight text-[var(--accent-text)]">
              {[
                combat.mode === "shoot" ? "Disparo" : "Cuerpo a cuerpo",
                combat.inCover ? "con cobertura" : null,
                combat.obscured ? "oscurecido" : null,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          )}
        </div>
        <Corner op={defender} board={board} damage={revealed ? combat.resolvedDamage : null} side="right" />
      </div>

      <div className="live-dice hud-reticle relative h-[clamp(112px,24dvh,300px)] shrink-0 overflow-hidden border-y border-[var(--border-subtle)]">
        {diceReady && Dice ? (
          <Dice
            bare
            mode="combat"
            initiativePlayers={NO_INITIATIVE}
            dice={thrown.attackDice}
            defenseDice={thrown.defenseDice}
            hotRoll={thrown.hotRoll}
            hasCriticalBanner={null}
            attackerSlot={attackerPlayer?.teamSlot}
            defenderSlot={defenderPlayer?.teamSlot}
            attackerColor={attackerPlayer?.colorHex}
            defenderColor={defenderPlayer?.colorHex}
            seed={combat.seed}
            rollKey={combat.id}
            onRollComplete={onReveal}
          />
        ) : (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-[var(--dim)]">
            {revealed ? "" : "Lanzando los dados"}
          </p>
        )}
      </div>

      <div aria-live="polite" className="live-rows flex flex-col gap-1.5">
        <DiceRow title="Ataque" dice={combat.attackDice} revealed={revealed} />
        <DiceRow
          title={combat.mode === "shoot" ? "Defensa" : "Réplica"}
          dice={combat.defenseDice}
          revealed={revealed}
          offset={combat.attackDice.length}
        />
        {revealed ? (
          <>
            {combat.hotRoll ? (
              <p
                className={`flex items-center gap-2 text-[15px] leading-snug ${
                  combat.hotRoll.triggered ? "animate-hot-blink text-[var(--danger-text)]" : "text-[var(--dim)]"
                }`}
              >
                <Flame aria-hidden="true" className="h-5 w-5 shrink-0" />
                {combat.hotRoll.triggered
                  ? `Sobrecalentamiento: sale ${combat.hotRoll.dieValue} y el arma hace ${combat.hotRoll.selfDamage} de daño a quien dispara.`
                  : `Sobrecalentamiento: sale ${combat.hotRoll.dieValue}, sin daño propio.`}
              </p>
            ) : null}
            {strikes.length > 0 ? (
              <details className="board-sheet-body border-t border-[var(--border-subtle)]">
                <summary className="font-sheet flex min-h-11 cursor-pointer list-none items-center text-lg font-bold text-[var(--accent-text)]">
                  Ver los {strikes.length} golpes en orden
                </summary>
                <ol className="pb-2 text-[15px]">
                  {strikes.map((s, i) => (
                    <li key={`${s.dieId}-${i}`} className="flex justify-between gap-3 py-1">
                      <span>
                        {i + 1}. {s.actor === "attacker" ? attackerName : defenderName} {s.action === "strike" ? "golpea" : "bloquea"}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{s.action === "strike" ? `${s.damageDealt} de daño` : ""}</span>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="combat-cta mt-auto">
        {!revealed ? (
          <HudButton size="lg" onClick={onReveal} className="w-full">Ver el resultado ya</HudButton>
        ) : canApply ? (
          <div className="fx-rise flex gap-2">
            {isAttacker ? (
              <IconButton label="Descartar y preparar otra tirada" onClick={onDismiss} className="h-14! w-14!">
                <RotateCcw aria-hidden="true" className="h-6 w-6" />
              </IconButton>
            ) : null}
            <HudButton tone="primary" size="lg" disabled={board.busy} onClick={onApply} className="flex-1">
              {board.busy ? "Aplicando" : anyDamage ? "Aplicar el daño" : "Seguir sin daño"}
            </HudButton>
          </div>
        ) : (
          <p role="status" className="py-3 text-center text-[15px] text-[var(--dim)]">
            {attackerPlayer?.displayName ?? "El atacante"} o {defenderPlayer?.displayName ?? "el defensor"} aplican el daño.
          </p>
        )}
      </div>

      {critical ? (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center overflow-hidden">
          <span
            className="rays fx-rays absolute h-[150vmax] w-[150vmax]"
            style={{ "--rays": critical === "attack" ? "var(--amber)" : "var(--life)" } as CSSProperties}
          />
          <span className={`fx-label font-sheet px-6 text-center text-[clamp(56px,19vw,150px)] font-black uppercase italic leading-[0.85] ${critical === "attack" ? "text-[var(--amber)]" : "text-[var(--life)]"}`}>
            {critical === "attack" ? "¡Crítico!" : "¡Salva!"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
