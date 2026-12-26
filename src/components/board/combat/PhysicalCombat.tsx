import { useState } from "react";
import { Dices, Minus, Plus, RotateCcw } from "lucide-react";
import { lookupWeaponRule } from "../../../data/glossary";
import { teamReroll, teamRerollText, type TeamReroll } from "../../../data/teamRerolls";
import { COMMAND_REROLL_COST, combatSetup, rollsHot, sideOf } from "../../../lib/combatStages";
import { defenseCount, getRemainingWounds, parseWeaponRules, type ParsedWeaponRules } from "../../../lib/kt24Rules";
import type { CombatRollState, CombatSetup, SideEffects } from "../../../types/game";
import { HudButton, HudChip, IconButton } from "../../hud";
import { splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import type { BoardState } from "../useBoardState";
import { Corner } from "./CombatLive";
import { AppliedRules } from "./EffectChoices";
import { TeamRules } from "./TeamRules";

interface Brief {
  dice: number;
  /** Etiqueta y valor de cada número que hay que tener a la vista al tirar. */
  facts: [label: string, value: string][];
  notes: string[];
}

function rerollNotes(parsed: ParsedWeaponRules | null, team: TeamReroll | null, effects: SideEffects | undefined): string[] {
  return [
    ...(parsed?.balanced ? ["Equilibrado: repite 1 dado."] : []),
    ...(parsed?.ceaseless ? ["Incesante: repite todos los que quieras de un mismo resultado."] : []),
    ...(parsed?.relentless ? ["Implacable: repite todos los que quieras."] : []),
    ...(team ? [teamRerollText(team)] : []),
    ...(effects?.powers ?? []).map(({ name, cost, text }) => `${name}${cost > 0 ? ` (${cost} PM)` : ""}: ${text}`),
  ];
}

function attackBrief(
  attacks: number,
  hit: number,
  weapon: { dmgNormal: number; dmgCrit: number; rules: string[] },
  obscured = false,
  effects: CombatSetup["effects"] = {},
): Brief {
  const { accurate, lethal } = parseWeaponRules(weapon.rules);
  const kept = Math.min(attacks, accurate);
  return {
    dice: attacks - kept,
    facts: [
      ["Acierta", `${hit}+`],
      ["Crítico", lethal === 6 ? "6" : `${lethal}+`],
      ["Daño", `${weapon.dmgNormal}/${weapon.dmgCrit}`],
    ],
    notes: [
      ...(kept > 0 ? [`Preciso: suma ${kept} ${kept === 1 ? "éxito normal" : "éxitos normales"} sin tirar.`] : []),
      ...(obscured
        ? [`Oscurecido: los críticos cuentan como éxitos normales${effects.attacker?.keepsObscured ? "" : " y se descarta 1 éxito"}.`]
        : []),
    ],
  };
}

/** Los dados que la cobertura guarda sin tirar, con palabras. */
function coverNote(pool: number, vantage: boolean, bonus: SideEffects["cover"]): { kept: number; note: string } {
  const improved = `Cobertura mejorada${vantage ? " por Vantage" : ""}`;
  const pair = pool > 1;
  if (bonus === "both" && pair) return { kept: 2, note: `${improved}: guarda 1 crítico y 1 éxito normal sin tirar.` };
  if (bonus === "crits" && vantage && pair) return { kept: 2, note: `${improved}: guarda 2 críticos sin tirar.` };
  if (bonus === "both" || bonus === "crits") return { kept: 1, note: `${improved}: guarda 1 crítico sin tirar.` };
  if (vantage || bonus === "choice") {
    const choice = `, elige: guarda 1 crítico sin tirar y tira ${pool - 1}, o guarda 2 normales y tira ${pool - 2}.`;
    return { kept: 1, note: pair ? improved + choice : `${improved}: guarda 1 crítico sin tirar.` };
  }
  return bonus === "extra" && pair
    ? { kept: 2, note: `${improved}: guarda 2 éxitos normales sin tirar.` }
    : { kept: 1, note: "Cobertura: guarda 1 éxito normal sin tirar." };
}

function defenseBrief(combat: CombatRollState): Brief {
  const parsed = parseWeaponRules(combat.weaponRules);
  const setup = combatSetup(combat);
  const { kept, critSave, cover: bonus } = setup.effects?.defender ?? {};
  const stormShield = Boolean(setup.stormShield);
  const pool = defenseCount(parsed, false, stormShield);
  const onCrit = combat.obscured ? pool : defenseCount(parsed, true, stormShield);
  const cover = combat.inCover && !parsed.saturate && pool > 0 ? coverNote(pool, Boolean(setup.vantageCover), bonus) : null;
  const guarded = cover?.kept ?? 0;
  const extra = kept !== undefined && guarded < pool;
  const shield = stormShield ? " y escudo de tormenta" : "";
  return {
    dice: pool - guarded - (extra ? 1 : 0),
    facts: [
      ["Salva", `${combat.saveThreshold}+`],
      ["Crítico", critSave ? `${critSave}+` : "6"],
    ],
    notes: [
      ...(parsed.piercing > 0
        ? [
            pool < 3
              ? `3 menos ${3 - pool} por Penetración ${parsed.piercing}${shield}.`
              : `El escudo de tormenta anula Penetración ${parsed.piercing}.`,
          ]
        : []),
      ...(onCrit < pool ? [`Si el ataque retiene un crítico, ${pool - onCrit} menos por Penetración crítica.`] : []),
      ...(cover ? [cover.note] : []),
      ...(extra ? [`Guarda ${kept === "crit" ? "1 crítico" : "1 éxito normal"} más sin tirar.`] : []),
      ...(combat.inCover && parsed.saturate ? ["Saturación anula la cobertura."] : []),
    ],
  };
}

function BriefPanel({ title, brief, rerolls }: { title: string; brief: Brief; rerolls: string[] }) {
  return (
    <section className="bg-[var(--surface)] px-3 py-2.5">
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight text-[var(--accent-text)]">{title}</h3>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="font-sheet shrink-0 font-bold leading-none">
          <span className="text-[52px] leading-[0.85] tabular-nums">{brief.dice}</span>{" "}
          <span className="text-xl uppercase">{brief.dice === 1 ? "dado" : "dados"}</span>
        </p>
        <dl className="font-sheet flex gap-4 text-right font-bold leading-none">
          {brief.facts.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-[15px] text-[var(--dim)]">{label}</dt>
              <dd className="text-[28px] tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {brief.notes.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-0.5 text-[15px] leading-snug">
          {brief.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      {rerolls.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-0.5 text-[15px] leading-snug text-[var(--amber)]">
          {rerolls.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/** El glosario escribe el número de la regla como "x". */
function ruleSummary(rule: string): string {
  const summary = lookupWeaponRule(rule)?.entry.shortSummary;
  if (!summary) return "Su texto está en la ficha del agente.";
  const amount = rule.match(/\d+/)?.[0];
  return amount ? summary.replace(/\bx\b/g, amount) : summary;
}

function RuleList({ title, rules }: { title: string; rules: string[] }) {
  if (rules.length === 0) return null;
  return (
    <section>
      <h3 className="font-sheet text-lg font-bold uppercase leading-tight">{title}</h3>
      <ul className="mt-1 flex flex-col gap-1.5 text-[15px] leading-snug">
        {rules.map((rule) => (
          <li key={rule}>
            <span className="font-bold">{rule}.</span>{" "}
            <span className="text-[var(--dim)]">{ruleSummary(rule)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DamageCounter({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2 bg-[var(--surface)] py-1.5 pl-3 pr-1.5">
      <p className="min-w-0 flex-1 text-[15px] font-semibold leading-tight">{label}</p>
      <IconButton label={`Quitar 1. ${label}`} disabled={value <= 0} onClick={() => onChange(value - 1)} className="h-12! w-12!">
        <Minus aria-hidden="true" className="h-6 w-6" />
      </IconButton>
      <output className="font-sheet w-12 text-center text-[42px] font-bold leading-none tabular-nums">{value}</output>
      <IconButton label={`Sumar 1. ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="h-12! w-12!">
        <Plus aria-hidden="true" className="h-6 w-6" />
      </IconButton>
    </div>
  );
}

/** Si el 1D6 sale menos que el Impacto del arma, quien dispara sufre el doble. */
const hotDamage = (die: number, hit: number): number => (die > 0 && die < hit ? die * 2 : 0);

/** Se tira en la mesa: la app dice qué tirar a cada uno y el daño se escribe al terminar. */
export function PhysicalCombat({ board, combat }: { board: BoardState; combat: CombatRollState }) {
  const [dealt, setDealt] = useState(0);
  const [taken, setTaken] = useState(0);
  const [hotDie, setHotDie] = useState(0);
  const attacker = board.operatives.find((op) => op.id === combat.attackerOperativeId);
  const defender = board.operatives.find((op) => op.id === combat.defenderOperativeId);
  const { physical, reply, spread, effects } = combatSetup(combat);
  if (!attacker || !defender || !physical) return null;

  const isFight = combat.mode === "fight";
  const parsed = parseWeaponRules(combat.weaponRules);
  const hot = !isFight && rollsHot(combat);
  const attackerName = splitAgentName(attacker.customName).name;
  const defenderName = splitAgentName(defender.customName).name;
  const me = board.canEdit ? board.current : null;
  const mySide = sideOf(combat, me?.id);
  const isAttacker = me?.id === combat.attackerPlayerId;
  const cp = me?.commandPoints ?? 0;
  const received = hot ? hotDamage(hotDie, combat.hitThreshold) : taken;
  const teamRerolls = (playerId: string, dice: "attack" | "defense") => {
    const player = board.playersById[playerId];
    return player ? teamReroll(player.factionId, dice) : null;
  };

  const apply = () => board.resolveCombat(combat, { dealt, taken: hot ? hotDamage(hotDie, combat.hitThreshold) : taken });

  return (
    <div className="flex min-h-full flex-col gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)] items-start gap-2">
        <Corner op={attacker} board={board} damage={received || null} side="left" compact />
        <h2 className="min-w-0 self-center text-center">
          <FitText text={combat.weaponName} max={18} className="font-sheet font-bold uppercase" />
        </h2>
        <Corner op={defender} board={board} damage={dealt || null} side="right" compact />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <BriefPanel
          title={`Ataca ${attackerName}`}
          brief={attackBrief(
            physical.attacks,
            combat.hitThreshold,
            { dmgNormal: combat.dmgNormal, dmgCrit: combat.dmgCrit, rules: combat.weaponRules },
            combat.obscured,
            effects,
          )}
          rerolls={rerollNotes(parsed, teamRerolls(combat.attackerPlayerId, "attack"), effects?.attacker)}
        />
        {isFight && reply ? (
          <BriefPanel
            title={`${defenderName} con ${reply.name}`}
            brief={attackBrief(physical.replyAttacks, combat.saveThreshold, reply)}
            rerolls={rerollNotes(parseWeaponRules(reply.rules), teamRerolls(combat.defenderPlayerId, "attack"), effects?.defender)}
          />
        ) : isFight ? null : (
          <BriefPanel
            title={`Se defiende ${defenderName}`}
            brief={defenseBrief(combat)}
            rerolls={rerollNotes(null, teamRerolls(combat.defenderPlayerId, "defense"), effects?.defender)}
          />
        )}
      </div>

      {mySide ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm leading-snug text-[var(--dim)]">
            ¿No tienes dados a mano? La app tira este ataque y su {isFight ? "réplica" : "defensa"}.
          </p>
          <HudButton
            disabled={board.busy}
            onClick={() => void board.rollInApp(combat)}
            icon={<Dices aria-hidden="true" className="h-5 w-5" />}
            className="shrink-0"
          >
            Tirar en la app
          </HudButton>
        </div>
      ) : null}

      {mySide ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm leading-snug text-[var(--dim)]">
            {cp >= COMMAND_REROLL_COST
              ? `Repetición de mando: repite 1 dado. Tienes ${cp} PM.`
              : "Repetición de mando: no te quedan PM."}
          </p>
          <HudButton
            disabled={board.busy || cp < COMMAND_REROLL_COST}
            onClick={() => board.adjustCp(-COMMAND_REROLL_COST)}
            className="shrink-0"
          >
            Gastar {COMMAND_REROLL_COST} PM
          </HudButton>
        </div>
      ) : null}

      <AppliedRules combat={combat} names={{ attacker: attackerName, defender: defenderName }} />
      <TeamRules board={board} attacker={attacker} defender={defender} mode={combat.mode} />
      <RuleList title={`Reglas de ${combat.weaponName}`} rules={combat.weaponRules} />
      {isFight && reply ? <RuleList title={`Reglas de ${reply.name}`} rules={reply.rules} /> : null}
      {parsed.hot && !isFight && !hot && spread ? (
        <p className="text-[15px] leading-snug text-[var(--amber)]">
          Sobrecalentamiento ya se tiró con el primer blanco: aquí no se repite.
        </p>
      ) : null}

      <div className="combat-cta static! mt-auto flex flex-col gap-2 border-t border-[var(--border)] bg-[var(--bg)]!">
        {mySide ? (
          <>
            <DamageCounter
              label={`Daño a ${defenderName}`}
              value={dealt}
              max={getRemainingWounds(defender.maxWounds, defender.damage)}
              onChange={setDealt}
            />
            {isFight ? (
              <DamageCounter
                label={`Daño a ${attackerName}`}
                value={taken}
                max={getRemainingWounds(attacker.maxWounds, attacker.damage)}
                onChange={setTaken}
              />
            ) : null}
            {hot ? (
              <div role="group" aria-label="Sobrecalentamiento" className="bg-[var(--surface)] p-2">
                <p className="text-[15px] leading-snug">
                  Sobrecalentamiento: tira 1D6 y toca lo que salió.{" "}
                  {hotDie === 0
                    ? `Menos de ${combat.hitThreshold} daña a ${attackerName}.`
                    : received > 0
                      ? `${attackerName} recibe ${received}.`
                      : "Sin daño."}
                </p>
                <div className="mt-1 flex gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((value) => (
                    <HudChip key={value} selected={hotDie === value} onClick={() => setHotDie(value)} className="flex-1">
                      {value}
                    </HudChip>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flex gap-2">
              {isAttacker ? (
                <IconButton
                  label="Descartar la tirada para los dos"
                  disabled={board.busy}
                  onClick={() => void board.discardCombat(combat)}
                  className="h-14! w-14!"
                >
                  <RotateCcw aria-hidden="true" className="h-6 w-6" />
                </IconButton>
              ) : null}
              <HudButton
                tone="primary"
                size="lg"
                disabled={board.busy || (hot && hotDie === 0)}
                onClick={() => void apply()}
                className="flex-1"
              >
                {board.busy ? "Aplicando" : hot && hotDie === 0 ? "Falta el dado" : dealt + received > 0 ? "Aplicar" : "Aplicar sin daño"}
              </HudButton>
            </div>
          </>
        ) : (
          <p role="status" className="py-3 text-center text-[15px] text-[var(--dim)]">
            Tiran en la mesa y anotan el daño al terminar.
          </p>
        )}
      </div>
    </div>
  );
}
