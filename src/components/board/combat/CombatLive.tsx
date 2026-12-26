import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Flame, RotateCcw, Zap } from "lucide-react";
import {
  awaitingCover,
  combatPhase,
  combatRev,
  combatSetup,
  decidingSides,
  meleeFight,
  replyDamage,
  sideOf,
  type CombatSide,
} from "../../../lib/combatStages";
import { damageBy, type MeleeStep } from "../../../lib/fight";
import { getRemainingWounds, parseWeaponRules, type VantageCover } from "../../../lib/kt24Rules";
import type { CombatRollState, DiceDieResult, OperativeState } from "../../../types/game";
import { HudButton, IconButton } from "../../hud";
import { resolvePortrait, splitAgentName } from "../boardUtils";
import { wardText } from "../../../lib/wards";
import { FitText } from "../FitText";
import { Portrait } from "../Portrait";
import type { BoardState } from "../useBoardState";
import { DiceRow } from "./DiceRow";
import { AppliedRules } from "./EffectChoices";
import { MeleePanel, useMelee } from "./MeleePanel";
import { RerollPanel, useReroll } from "./RerollPanel";
import { TeamRules } from "./TeamRules";
import { useDiceTray } from "./useDiceTray";

type DiceModule = typeof import("../../WarhammerDice3D");

/** El componente crea una lista nueva en cada render si no recibe una, y los dados vuelven a caer. */
export const NO_INITIATIVE: [] = [];

export const loadDice = (): Promise<DiceModule> => import("../../WarhammerDice3D");

const CRIT_MS = 1400;
/** Pasado este rato sin respuesta, el otro combatiente puede seguir por los dos. */
const PATIENCE_MS = 20000;
const FRAME_HEIGHT = "h-[clamp(88px,17dvh,170px)]";

function CoverChoice({
  vantage,
  busy,
  onPick,
  discard,
}: {
  vantage: boolean;
  busy: boolean;
  onPick: (cover: VantageCover) => void;
  discard: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="font-sheet mb-1 text-xl font-bold uppercase leading-tight">¿Cómo guardas tu cobertura?</legend>
      <p className="text-sm leading-snug text-[var(--dim)]">
        {vantage ? "Te disparan desde Vantage" : "Una regla tuya mejora la cobertura"}: elige antes de tirar la defensa.
      </p>
      <div className="flex gap-2">
        {discard}
        <HudButton size="lg" disabled={busy} onClick={() => onPick("crit")} className="flex-1">
          1 crítico
        </HudButton>
        <HudButton size="lg" disabled={busy} onClick={() => onPick("extra")} className="flex-1">
          2 normales
        </HudButton>
      </div>
    </fieldset>
  );
}

export function Corner({
  op,
  board,
  damage,
  owed = 0,
  side,
  compact = false,
}: {
  op: OperativeState;
  board: BoardState;
  damage: number | null;
  /** Daño que la sala no aplica sola: se anota después. */
  owed?: number;
  side: "left" | "right";
  compact?: boolean;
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
      <div className={`${compact ? "h-[clamp(56px,10dvh,120px)]" : FRAME_HEIGHT} ${hit ? "animate-battle-shake" : ""}`}>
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

/** Aturdidor y el alcance de Devastadora se anotan a mano: la app solo los recuerda. */
function reminders(dice: DiceDieResult[], rules: string[], target: string): string[] {
  const parsed = parseWeaponRules(rules);
  if (!dice.some((die) => die.isCrit && die.cancelledBy !== "obscured")) return [];
  return [
    ...(parsed.stun ? [`Aturdidor: resta 1 LPA a ${target} hasta que acabe su próxima activación.`] : []),
    ...(parsed.devastating > 0 && parsed.devastatingRange > 0
      ? [
          `Devastadora: anota ${parsed.devastating} de daño por crítico a los demás agentes a ${parsed.devastatingRange}" o menos de ${target}.`,
        ]
      : []),
  ];
}

const STRIKE_WORD = {
  strike: "golpea",
  block: "bloquea",
  devastate: "hiere con Devastadora",
  opening: "hiere antes de tirar",
} as const;

const USED_WORD = { strike: "golpeó", block: "bloqueó" } as const;

const usedDice = (steps: MeleeStep[]): ReadonlyMap<string, string> =>
  new Map(steps.flatMap((step) => (step.action === "strike" || step.action === "block" ? [[step.dieId, USED_WORD[step.action]] as const] : [])));

interface WaitingProps {
  name: string;
  melee: boolean;
  onSkip: (() => void) | null;
  busy: boolean;
  discard: ReactNode;
}

function Waiting({ name, melee, onSkip, busy, discard }: WaitingProps) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="flex flex-col gap-2 py-1 text-center">
      <p role="status" className="text-[17px] leading-snug">
        <span className="font-bold">{name}</span> {melee ? "elige si golpea o bloquea." : "decide si repite dados."}
      </p>
      <div className="flex gap-2">
        {discard}
        {onSkip && late ? (
          <HudButton size="lg" disabled={busy} onClick={onSkip} className="fx-rise flex-1">
            {melee ? "Que la app decida su dado" : "Seguir sin esperar"}
          </HudButton>
        ) : null}
      </div>
    </div>
  );
}

interface CombatLiveProps {
  board: BoardState;
  combat: CombatRollState;
  landed: ReadonlySet<string>;
  onLand: (keys: string[]) => void;
}

export function CombatLive({ board, combat, landed, onLand }: CombatLiveProps) {
  const attacker = board.operatives.find((op) => op.id === combat.attackerOperativeId);
  const defender = board.operatives.find((op) => op.id === combat.defenderOperativeId);
  const attackerPlayer = board.playersById[combat.attackerPlayerId];
  const defenderPlayer = board.playersById[combat.defenderPlayerId];
  const [diceModule, setDiceModule] = useState<DiceModule | null>(null);
  const [critical, setCritical] = useState<CombatRollState["hasCriticalBanner"]>(null);

  const [diceReady, setDiceReady] = useState(false);
  useEffect(() => {
    let active = true;
    loadDice().then(
      (module) => {
        if (!active) return;
        setDiceModule(module);
        setDiceReady(true);
      },
      () => active && setDiceReady(true),
    );
    return () => {
      active = false;
    };
  }, []);

  const tray = useDiceTray(combat, landed, onLand, diceReady);
  const revealed = combat.status !== "rolling" && !tray.rolling;
  const revealedBefore = useRef(revealed);

  useEffect(() => {
    if (!revealed || revealedBefore.current) return;
    revealedBefore.current = true;
    if (!combat.hasCriticalBanner) return;
    setCritical(combat.hasCriticalBanner);
    navigator.vibrate?.([60, 40, 120]);
    const timer = window.setTimeout(() => setCritical(null), CRIT_MS);
    return () => window.clearTimeout(timer);
  }, [revealed, combat.hasCriticalBanner]);

  const me = board.canEdit ? board.current?.id : undefined;
  const mySide: CombatSide | null = sideOf(combat, me);
  const deciding = tray.rolling ? [] : decidingSides(combat);
  const myTurn = mySide !== null && deciding.includes(mySide);
  const choosing = !tray.rolling && combatPhase(combat) === "melee";
  const fight =
    choosing && attacker && defender
      ? meleeFight(combat, {
          attacker: { woundsRemaining: getRemainingWounds(attacker.maxWounds, attacker.damage) },
          defender: { woundsRemaining: getRemainingWounds(defender.maxWounds, defender.damage) },
        })
      : null;
  const pickingCover = !tray.rolling && awaitingCover(combat);
  const reroll = useReroll(board, combat, myTurn && !choosing && !pickingCover ? mySide : null);
  // Con varias reglas para elegir, los botones necesitan el sitio de los retratos.
  const tight = choosing || reroll.offers.length > 2;
  const melee = useMelee(fight, myTurn ? mySide : null);

  if (!attacker || !defender) return null;

  const Dice = diceModule?.WarhammerDice3D;

  const strikes = fight?.steps ?? combat.meleePairs ?? [];
  const lastStrike = fight ? strikes.at(-1) : undefined;
  const used = fight || revealed ? usedDice(strikes) : undefined;
  const attackDice = fight?.attacker.dice ?? combat.attackDice;
  const defenseDice = fight?.defender.dice ?? combat.defenseDice;
  const selfDamage = combat.hotRoll?.triggered ? combat.hotRoll.selfDamage : 0;
  const anyDamage = combat.resolvedDamage + selfDamage > 0;
  const attackerName = splitAgentName(attacker.customName).name;
  const defenderName = splitAgentName(defender.customName).name;
  const notes = [
    ...reminders(attackDice, combat.weaponRules, defenderName),
    ...reminders(defenseDice, combatSetup(combat).reply?.rules ?? [], attackerName),
  ];
  const waitingFor = deciding[0];
  // Hasta que cae todo no se enseña qué dado para a cuál.
  const shownDice = (dice: DiceDieResult[]) =>
    revealed || fight ? dice : dice.map((die) => (die.cancelledBy === "obscured" ? die : { ...die, cancelledBy: null }));
  const rowPick = (side: CombatSide) => (myTurn && mySide === side ? (melee?.pick ?? reroll.pick) : undefined);
  const strikeText = (step: MeleeStep) =>
    `${step.actor === "attacker" ? attackerName : defenderName} ${STRIKE_WORD[step.action]}`;
  const strikeDamageText = (step: MeleeStep) => (step.action === "block" ? "" : `${step.damageDealt} de daño`);
  const wardLines = (fight ? (lastStrike?.wards ?? []) : [...strikes, ...attackDice].flatMap(({ wards }) => wards ?? [])).map(wardText);
  const discard =
    me === combat.attackerPlayerId ? (
      <IconButton
        label="Descartar la tirada para los dos"
        disabled={board.busy}
        onClick={() => void board.discardCombat(combat)}
        className={choosing ? "" : "h-14! w-14!"}
      >
        <RotateCcw aria-hidden="true" className="h-6 w-6" />
      </IconButton>
    ) : null;

  return (
    <div className="combat-live relative flex min-h-full flex-col gap-2">
      <h2 className="sr-only">
        {attackerName} ataca a {defenderName} con {combat.weaponName}
      </h2>
      <div className="live-corners grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)] items-start gap-2">
        <Corner op={attacker} board={board} damage={revealed ? selfDamage : fight ? damageBy(fight, "defender") : null} owed={revealed ? replyDamage(combat) : 0} side="left" compact={tight} />
        <div className={`flex flex-col items-center justify-center gap-1 text-center ${tight ? "self-center" : FRAME_HEIGHT}`}>
          <FitText text={combat.weaponName} max={revealed ? 14 : 19} lines={revealed ? 2 : 3} className="font-sheet font-bold uppercase" />
          {revealed ? (
            <p className={`fx-slam font-sheet font-bold uppercase leading-none ${combat.resolvedDamage > 0 ? "text-[var(--danger-text)]" : "text-[var(--dim)]"}`}>
              <span className="block text-[clamp(52px,10dvh,84px)] leading-[0.82] tabular-nums">{combat.resolvedDamage}</span>{" "}
              <span className="mt-1 block text-lg">de daño</span>
            </p>
          ) : lastStrike ? (
            <p role="status" className="text-[15px] font-semibold leading-tight text-[var(--accent-text)]">
              {[strikeText(lastStrike), strikeDamageText(lastStrike)].filter(Boolean).join(": ")}
            </p>
          ) : (
            <span className="text-[13px] font-semibold leading-tight text-[var(--accent-text)]">
              {[
                combat.mode === "shoot" ? "Disparo" : "Cuerpo a cuerpo",
                combat.inCover ? (combatSetup(combat).vantageCover ? "con cobertura mejorada" : "con cobertura") : null,
                combat.obscured ? "oscurecido" : null,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          )}
        </div>
        <Corner op={defender} board={board} damage={revealed ? combat.resolvedDamage : fight ? damageBy(fight, "attacker") : null} side="right" compact={tight} />
      </div>

      <div className={`live-dice hud-reticle relative shrink-0 ${tight ? "h-[92px]" : "h-[clamp(112px,24dvh,300px)]"} overflow-hidden border-y border-[var(--border-subtle)]`}>
        {Dice && tray.shown ? (
          <Dice
            bare
            mode="combat"
            initiativePlayers={NO_INITIATIVE}
            dice={tray.shown.attack}
            defenseDice={tray.shown.defense}
            hotRoll={tray.shown.hotRoll}
            hasCriticalBanner={null}
            attackerSlot={attackerPlayer?.teamSlot}
            defenderSlot={defenderPlayer?.teamSlot}
            attackerColor={attackerPlayer?.colorHex}
            defenderColor={defenderPlayer?.colorHex}
            seed={combat.seed}
            rollKey={tray.shown.key}
            onRollComplete={tray.land}
          />
        ) : (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-[var(--dim)]">
            {tray.rolling ? "Lanzando los dados" : ""}
          </p>
        )}
      </div>

      <div aria-live="polite" className="live-rows flex flex-col gap-1.5">
        <DiceRow title="Ataque" dice={shownDice(attackDice)} revealed={tray.hasLanded} keptWord="certero" pick={rowPick("attacker")} used={used} />
        {combat.mode === "fight" || combat.defenseDice.length > 0 || combat.status !== "rolling" ? (
          <DiceRow
            title={combat.mode === "shoot" ? "Defensa" : "Réplica"}
            dice={shownDice(defenseDice)}
            revealed={tray.hasLanded}
            keptWord={combat.mode === "fight" ? "certero" : combat.inCover ? "cobert." : "guard."}
            pick={rowPick("defender")}
            used={used}
          />
        ) : null}
        {revealed || fight ? (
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
            {wardLines.length > 0 ? (
              <ul className="flex flex-col gap-0.5 text-[15px] leading-snug text-[var(--life)]">
                {wardLines.map((line, i) => (
                  <li key={`${line}-${i}`}>{line}</li>
                ))}
              </ul>
            ) : null}
            {notes.map((note) => (
              <p key={note} className="flex items-start gap-2 text-[15px] leading-snug text-[var(--amber)]">
                <Zap aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                {note}
              </p>
            ))}
            <AppliedRules combat={combat} names={{ attacker: attackerName, defender: defenderName }} />
            <TeamRules board={board} attacker={attacker} defender={defender} mode={combat.mode} />
            {strikes.length > 0 ? (
              <details className="board-sheet-body border-t border-[var(--border-subtle)]">
                <summary className="font-sheet flex min-h-11 cursor-pointer list-none items-center text-lg font-bold text-[var(--accent-text)]">
                  {strikes.length === 1 ? "Ver el golpe" : `Ver los ${strikes.length} golpes en orden`}
                </summary>
                <ol className="pb-2 text-[15px]">
                  {strikes.map((s, i) => (
                    <li key={`${s.dieId}-${i}`} className="flex justify-between gap-3 py-1">
                      <span>
                        {i + 1}. {strikeText(s)}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{strikeDamageText(s)}</span>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}
          </>
        ) : null}
      </div>

      <div className={`combat-cta mt-auto ${tight ? "border-t border-[var(--border)] bg-[var(--bg)]!" : ""}`}>
        {pickingCover ? (
          me === combat.defenderPlayerId ? (
            <CoverChoice
              vantage={Boolean(combatSetup(combat).vantageCover)}
              busy={board.busy}
              onPick={(cover) => void board.chooseCover(combat, cover)}
              discard={discard}
            />
          ) : (
            <div className="flex items-center gap-2">
              {discard}
              <p role="status" className="flex-1 py-3 text-center text-[15px] text-[var(--dim)]">
                {defenderPlayer?.displayName ?? "El defensor"} elige cómo guarda su cobertura.
              </p>
            </div>
          )
        ) : melee ? (
          <MeleePanel melee={melee} busy={board.busy} onOrder={(order) => board.chooseMelee(combat, order)} discard={discard} />
        ) : myTurn && mySide ? (
          <RerollPanel board={board} reroll={reroll} onKeep={() => void board.keepCombat(combat, mySide)} />
        ) : waitingFor ? (
          <Waiting
            key={choosing ? combatRev(combat) : waitingFor}
            name={(waitingFor === "attacker" ? attackerPlayer : defenderPlayer)?.displayName ?? "El rival"}
            melee={choosing}
            busy={board.busy}
            onSkip={
              mySide
                ? () => void (choosing ? board.chooseMelee(combat, { action: "auto" }) : board.keepCombat(combat, waitingFor))
                : null
            }
            discard={choosing ? discard : null}
          />
        ) : !revealed ? (
          combat.status !== "rolling" ? (
            <HudButton size="lg" onClick={tray.land} className="w-full">Ver el resultado ya</HudButton>
          ) : null
        ) : mySide ? (
          <div className="fx-rise flex gap-2">
            {discard}
            <HudButton tone="primary" size="lg" disabled={board.busy} onClick={() => void board.resolveCombat(combat)} className="flex-1">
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
