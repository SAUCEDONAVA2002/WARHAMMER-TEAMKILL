import type {
  CombatMode,
  CombatRollState,
  CombatSetup,
  CombatSpread,
  DiceDieResult,
  OperativeState,
  PlayerRecord,
  ReplyWeapon,
  RerollRule,
} from "../types/game";
import { teamReroll, teamRerollFits, teamRerollText, type TeamReroll } from "../data/teamRerolls";
import {
  applyChoice,
  autoPlay,
  fightResolution,
  nextActor,
  openFight,
  suggestChoice,
  turnOf,
  type CombatSide,
  type Fight,
  type MeleeChoice,
} from "./fight";
import {
  getRemainingWounds,
  parseWeaponRules,
  readDie,
  resolveShot,
  retainAttack,
  rollAttackPool,
  rollDefensePool,
  rollHot,
  seededRollD6,
} from "./kt24Rules";
import { bestVantageCover } from "./vantage";

/**
 * Una tirada pasa por ataque, repeticiones, defensa, repeticiones y daño; en cuerpo a cuerpo los dos
 * lados tiran a la vez y luego gastan sus dados por turnos. Aquí se decide el paso siguiente con lo que hay guardado en la sala, y lo usan
 * igual Supabase y el servidor local.
 */
export type { CombatSide } from "./fight";

export interface SideContext {
  commandPoints: number;
  /** Lo que las reglas propias de su equipo dejan repetir de ataque o de defensa. */
  teamAttackReroll: TeamReroll | null;
  teamDefenseReroll: TeamReroll | null;
  woundsRemaining: number;
}

export type CombatContext = Record<CombatSide, SideContext>;

export function sideContext(
  player: Pick<PlayerRecord, "commandPoints" | "factionId">,
  operative: Pick<OperativeState, "maxWounds" | "damage">,
  rivalFactionId?: string,
): SideContext {
  return {
    commandPoints: player.commandPoints,
    teamAttackReroll: teamReroll(player.factionId, "attack", rivalFactionId),
    teamDefenseReroll: teamReroll(player.factionId, "defense"),
    woundsRemaining: getRemainingWounds(operative.maxWounds, operative.damage),
  };
}

export interface CombatStart {
  mode: CombatMode;
  weaponRules: string[];
  attacks: number;
  hitThreshold: number;
  /** Al disparar, la Salvación del objetivo. En cuerpo a cuerpo, el Impacto del arma con que responde. */
  saveThreshold: number;
  dmgNormal: number;
  dmgCrit: number;
  inCover?: boolean;
  obscured?: boolean;
  stormShield?: boolean;
  /** El objetivo tiene la salvación por cobertura mejorada de Vantage. */
  vantageCover?: boolean;
  reply?: ReplyWeapon & { attacks: number };
  spread?: CombatSpread;
  physical?: boolean;
  effects?: CombatSetup["effects"];
}

export type CombatPatch = Pick<
  CombatRollState,
  "attackDice" | "defenseDice" | "hotRoll" | "meleePairs" | "resolvedDamage" | "hasCriticalBanner" | "status"
>;

export type StagedCombat = CombatPatch &
  Pick<
    CombatRollState,
    | "mode"
    | "seed"
    | "weaponRules"
    | "hitThreshold"
    | "critThreshold"
    | "saveThreshold"
    | "dmgNormal"
    | "dmgCrit"
    | "inCover"
    | "obscured"
  >;

export interface RerollOffer {
  rule: RerollRule;
  /** Cuántos dados admite de una vez; sin tope, cualquiera. */
  limit: number | null;
  sameValue: boolean;
  /** Solo en la regla del equipo: su tope cuenta también lo ya repetido en esta tirada. */
  team?: TeamReroll;
}

export const COMMAND_REROLL_COST = 1;

const OFFERS: Record<Exclude<RerollRule, "team">, RerollOffer> = {
  balanced: { rule: "balanced", limit: 1, sameValue: false },
  ceaseless: { rule: "ceaseless", limit: null, sameValue: true },
  relentless: { rule: "relentless", limit: null, sameValue: false },
  command: { rule: "command", limit: 1, sameValue: false },
};

/** Lo que había salido en los dados que un lado ya repitió con reglas de su equipo. */
const teamResults = (dice: DiceDieResult[]): number[] =>
  dice.flatMap((die) => (die.rerollRule === "team" && die.rerolledFrom !== undefined ? [die.rerolledFrom] : []));

/** Si esos dados se pueden repetir juntos con esa regla. */
export function offerFits(offer: RerollOffer, dice: DiceDieResult[], chosen: DiceDieResult[]): boolean {
  if (!chosen.every(canRerollDie)) return false;
  if (offer.team) return teamRerollFits(offer.team, [...teamResults(dice), ...chosen.map((die) => die.value)]);
  if (offer.limit !== null && chosen.length > offer.limit) return false;
  return !offer.sameValue || new Set(chosen.map((die) => die.value)).size <= 1;
}

function teamOffer(team: TeamReroll, dice: DiceDieResult[]): RerollOffer {
  if (team === "any") return { rule: "team", limit: null, sameValue: false, team };
  return team.sameResult > 0
    ? { rule: "team", limit: null, sameValue: true, team }
    : { rule: "team", limit: team.single - teamResults(dice).length, sameValue: false, team };
}

export class CombatStageError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_REROLL" | "INVALID_CHOICE" | "NO_CP" | "STAGE_CLOSED",
  ) {
    super(message);
    this.name = "CombatStageError";
  }
}

const DICE_OF = { attacker: "attackDice", defender: "defenseDice" } as const;

export const combatSetup = (combat: Pick<CombatRollState, "attackDice">): CombatSetup =>
  combat.attackDice[0]?.setup ?? {};

/** Un disparo contra varios blancos tira Sobrecalentamiento una sola vez, con el primero. */
export const rollsHot = (combat: Pick<CombatRollState, "attackDice" | "weaponRules">): boolean =>
  parseWeaponRules(combat.weaponRules).hot && (combatSetup(combat).spread?.doneIds.length ?? 1) <= 1;

const isLocked = (dice: DiceDieResult[]): boolean => dice.every((die) => die.locked);

/** Cada decisión sube `rev` en el primer dado: así un teléfono no pisa lo que otro acaba de guardar. */
const touch = (dice: DiceDieResult[]): DiceDieResult[] =>
  dice.map((die, i) => (i === 0 ? { ...die, rev: (die.rev ?? 0) + 1 } : die));

const lock = (dice: DiceDieResult[]): DiceDieResult[] => dice.map((die) => ({ ...die, locked: true }));

export const canRerollDie = (die: DiceDieResult): boolean =>
  !die.autoRetained && !die.locked && die.rerolledFrom === undefined;

type Decision = Pick<CombatRollState, "mode" | "status" | "attackDice" | "defenseDice" | "meleePairs">;

/** En cuerpo a cuerpo, cuando los dos lados cierran sus repeticiones, los dados se gastan por turnos. */
export function combatPhase(combat: Decision): "reroll" | "melee" | "done" {
  if (combat.status !== "rolling") return "done";
  return combat.mode === "fight" && isLocked(combat.attackDice) && isLocked(combat.defenseDice) ? "melee" : "reroll";
}

/** Quién tiene que decidir ahora. Vacío: la tirada ya terminó. */
export function decidingSides(combat: Decision): CombatSide[] {
  const phase = combatPhase(combat);
  if (phase === "done") return [];
  if (phase === "melee") return [turnOf(combat.attackDice, combat.defenseDice, combat.meleePairs ?? []) ?? "attacker"];
  if (combat.mode === "shoot") return combat.defenseDice.length === 0 ? ["attacker"] : ["defender"];
  return (["attacker", "defender"] as const).filter((side) => !isLocked(combat[DICE_OF[side]]));
}

/** Cambia con cada decisión del ataque y con cada dado gastado en cuerpo a cuerpo. */
export const combatRev = (combat: Pick<CombatRollState, "attackDice">): number => combat.attackDice[0]?.rev ?? 0;

/** Reglas con las que un lado puede repetir ahora mismo. El PM va aparte: se ofrece aunque falte. */
export function rerollOffers(combat: StagedCombat, side: CombatSide, context: SideContext): RerollOffer[] {
  const dice = combat[DICE_OF[side]];
  const open = dice.filter(canRerollDie);
  if (open.length === 0) return [];
  const attacks = combat.mode === "fight" || side === "attacker";
  const used = new Set(dice.map((die) => die.rerollRule));
  const parsed = attacks
    ? parseWeaponRules(side === "attacker" ? combat.weaponRules : (combatSetup(combat).reply?.rules ?? []))
    : null;
  const rules: (keyof typeof OFFERS)[] = [];
  if (parsed) {
    for (const rule of ["balanced", "ceaseless", "relentless"] as const) {
      if (parsed[rule] && !used.has(rule)) rules.push(rule);
    }
  }
  if (context.commandPoints >= COMMAND_REROLL_COST) rules.push("command");
  const offers = rules.map((rule) => OFFERS[rule]);
  const team = attacks ? context.teamAttackReroll : context.teamDefenseReroll;
  if (team) {
    const offer = teamOffer(team, dice);
    if (open.some((die) => offerFits(offer, dice, [die]))) offers.push(offer);
  }
  return offers;
}

/** Sin nada que ganar no hay pregunta: todo críticos, o una defensa sin éxitos que parar. */
function hasDecision(combat: StagedCombat, side: CombatSide, context: SideContext): boolean {
  if (combat[DICE_OF[side]].filter(canRerollDie).every((die) => die.value === 6)) return false;
  if (combat.mode === "shoot" && side === "defender") {
    if (!combat.attackDice.some((die) => die.isSuccess && !die.cancelledBy)) return false;
  }
  return rerollOffers(combat, side, context).length > 0;
}

function rollDefense(combat: StagedCombat, woundsRemaining: number): StagedCombat {
  const parsed = parseWeaponRules(combat.weaponRules);
  const attackDice = lock(retainAttack(combat.attackDice, parsed, combat.obscured));
  const { stormShield, vantageCover } = combatSetup(combat);
  const improved = vantageCover
    ? bestVantageCover({
        attackDice,
        parsed,
        save: combat.saveThreshold,
        stormShield: Boolean(stormShield),
        dmgNormal: combat.dmgNormal,
        dmgCrit: combat.dmgCrit,
        woundsRemaining,
      })
    : undefined;
  return {
    ...combat,
    attackDice,
    defenseDice: touch(
      rollDefensePool({
        seed: `${combat.seed}:def`,
        attackDice,
        parsed,
        save: combat.saveThreshold,
        inCover: combat.inCover,
        stormShield: Boolean(stormShield),
        improved,
      }),
    ),
  };
}

function finishShot(combat: StagedCombat): StagedCombat {
  const shot = resolveShot({
    attackDice: combat.attackDice,
    defenseDice: combat.defenseDice,
    parsed: parseWeaponRules(combat.weaponRules),
    dmgNormal: combat.dmgNormal,
    dmgCrit: combat.dmgCrit,
  });
  return {
    ...combat,
    attackDice: shot.attackDice,
    defenseDice: lock(combat.defenseDice),
    resolvedDamage: shot.resolvedDamage,
    hasCriticalBanner: shot.hasCriticalBanner,
    status: "defense_ready",
  };
}

const withHot = (done: StagedCombat): StagedCombat =>
  rollsHot(done) ? { ...done, hotRoll: rollHot(`${done.seed}:hot`, done.hitThreshold) } : done;

/** El cuerpo a cuerpo con lo elegido hasta ahora. Si aún no se abrió, retiene los dados aquí. */
export function meleeFight(
  combat: Pick<StagedCombat, "attackDice" | "defenseDice" | "meleePairs" | "weaponRules" | "dmgNormal" | "dmgCrit">,
  wounds: Record<CombatSide, Pick<SideContext, "woundsRemaining">>,
): Fight {
  const { reply } = combatSetup(combat);
  const attacker = {
    dice: combat.attackDice,
    rules: combat.weaponRules,
    dmgNormal: combat.dmgNormal,
    dmgCrit: combat.dmgCrit,
    woundsRemaining: wounds.attacker.woundsRemaining,
  };
  const defender = {
    dice: combat.defenseDice,
    rules: reply?.rules ?? [],
    dmgNormal: reply?.dmgNormal ?? 0,
    dmgCrit: reply?.dmgCrit ?? 0,
    woundsRemaining: wounds.defender.woundsRemaining,
  };
  return combat.meleePairs ? { attacker, defender, steps: combat.meleePairs } : openFight(attacker, defender);
}

/** Guarda lo elegido y, si ya no queda nada por decidir, el daño. */
function withFight(combat: StagedCombat, fight: Fight): StagedCombat {
  const { attackerDamageTaken: _taken, resolvedDamage, hasCriticalBanner, ...state } = fightResolution(fight);
  return nextActor(fight)
    ? { ...combat, ...state }
    : withHot({ ...combat, ...state, resolvedDamage, hasCriticalBanner, status: "defense_ready" });
}

/**
 * Avanza hasta la siguiente decisión de alguien, o hasta el daño. En cuerpo a cuerpo solo toca los
 * dados de quien decide: el otro lado puede estar decidiendo a la vez, y los golpes los abre `settleFight`.
 */
function advance(combat: StagedCombat, side: CombatSide, context: CombatContext): StagedCombat {
  if (combat.mode === "fight") {
    const key = DICE_OF[side];
    return hasDecision(combat, side, context[side]) ? combat : { ...combat, [key]: lock(combat[key]) };
  }
  let next = combat;
  if (next.defenseDice.length === 0) {
    if (!isLocked(next.attackDice) && hasDecision(next, "attacker", context.attacker)) return next;
    next = rollDefense(next, context.defender.woundsRemaining);
  }
  if (!isLocked(next.defenseDice) && hasDecision(next, "defender", context.defender)) return next;
  return withHot(finishShot(next));
}

const threshold = (value: number): number => Math.min(6, Math.max(2, Math.round(value)));
const amount = (value: number): number => Math.max(0, Math.round(value));

/** Con dados de verdad no se tira nada: se guarda qué hay que tirar y queda pendiente el daño. */
function startPhysical(input: CombatStart, seed: string, critThreshold: number): StagedCombat {
  const shoot = input.mode === "shoot";
  const setup: CombatSetup = {
    physical: { attacks: amount(input.attacks), replyAttacks: amount(input.reply?.attacks ?? 0) },
  };
  if (input.reply) {
    const { attacks: _attacks, ...reply } = input.reply;
    setup.reply = reply;
  }
  if (shoot && input.stormShield) setup.stormShield = true;
  if (shoot && input.vantageCover) setup.vantageCover = true;
  if (shoot && input.spread) setup.spread = input.spread;
  if (input.effects) setup.effects = input.effects;
  return {
    mode: input.mode,
    seed,
    weaponRules: input.weaponRules,
    hitThreshold: threshold(input.hitThreshold),
    critThreshold,
    saveThreshold: threshold(input.saveThreshold),
    dmgNormal: amount(input.dmgNormal),
    dmgCrit: amount(input.dmgCrit),
    inCover: shoot && Boolean(input.inCover),
    obscured: shoot && Boolean(input.obscured),
    attackDice: [{ id: "setup", value: 0, isSuccess: false, isCrit: false, autoRetained: true, locked: true, setup }],
    defenseDice: [],
    hotRoll: null,
    resolvedDamage: 0,
    hasCriticalBanner: null,
    status: "defense_ready",
  };
}

/** Pasa a dados de la app una tirada física pendiente. Usa su semilla: pedirlo dos veces da los mismos dados. */
export function rollInApp(combat: StagedCombat, context: CombatContext): StagedCombat {
  const { physical, reply, stormShield, spread, effects, vantageCover } = combatSetup(combat);
  if (combat.status !== "defense_ready" || !physical) {
    throw new CombatStageError("Esta tirada ya no espera dados físicos.", "STAGE_CLOSED");
  }
  return startCombat(
    {
      mode: combat.mode,
      weaponRules: combat.weaponRules,
      attacks: physical.attacks,
      hitThreshold: combat.hitThreshold,
      saveThreshold: combat.saveThreshold,
      dmgNormal: combat.dmgNormal,
      dmgCrit: combat.dmgCrit,
      inCover: combat.inCover,
      obscured: combat.obscured,
      stormShield,
      vantageCover,
      spread,
      effects,
      reply: reply && { ...reply, attacks: physical.replyAttacks },
    },
    combat.seed,
    context,
  );
}

export const rollInAppSummary = (playerName: string, weaponName: string): string =>
  `${playerName} tira con los dados de la app el ataque con ${weaponName}.`;

export interface TypedDamage {
  /** Al objetivo. */
  dealt: number;
  /** A quien ataca: la réplica en cuerpo a cuerpo, o el Sobrecalentamiento al disparar. */
  taken: number;
}

/** Daño escrito a mano tras tirar dados de verdad, sin pasar de las heridas de cada uno. */
export function settlePhysical(combat: StagedCombat, typed: TypedDamage, context: CombatContext): CombatPatch {
  const dealt = Math.min(amount(typed.dealt), context.defender.woundsRemaining);
  const taken = Math.min(amount(typed.taken), context.attacker.woundsRemaining);
  if (combat.mode === "fight") {
    return {
      ...combat,
      resolvedDamage: dealt,
      meleePairs: taken > 0 ? [{ actor: "defender", action: "strike", dieId: "setup", damageDealt: taken }] : [],
    };
  }
  return {
    ...combat,
    resolvedDamage: dealt,
    hotRoll:
      taken > 0 && rollsHot(combat)
        ? { triggered: true, dieValue: Math.ceil(taken / 2), selfDamage: taken, threshold: combat.hitThreshold }
        : null,
  };
}

/** De qué lado está un jugador. En un Área puede ser los dos: manda el que tenga algo que decidir. */
export function sideOf(
  combat: Decision & Pick<CombatRollState, "attackerPlayerId" | "defenderPlayerId">,
  playerId: string | undefined,
): CombatSide | null {
  if (playerId === combat.attackerPlayerId) {
    return playerId === combat.defenderPlayerId ? (decidingSides(combat)[0] ?? "attacker") : "attacker";
  }
  return playerId === combat.defenderPlayerId ? "defender" : null;
}

export function startCombat(input: CombatStart, seed: string, context: CombatContext): StagedCombat {
  const parsed = parseWeaponRules(input.weaponRules);
  const hitThreshold = threshold(input.hitThreshold);
  const saveThreshold = threshold(input.saveThreshold);
  const fight = input.mode === "fight";
  const obscured = !fight && Boolean(input.obscured);
  if (input.physical) return startPhysical(input, seed, parsed.lethal);
  const attackDice = rollAttackPool({
    idPrefix: "atk",
    seed: `${seed}:atk`,
    atk: amount(input.attacks),
    hit: hitThreshold,
    crit: parsed.lethal,
    accurate: parsed.accurate,
    obscured,
  });
  const defenseDice: DiceDieResult[] = [];
  if (fight && input.reply) {
    const { attacks, ...reply } = input.reply;
    const replyRules = parseWeaponRules(reply.rules);
    attackDice[0].setup = { reply };
    defenseDice.push(
      ...rollAttackPool({
        idPrefix: "def",
        seed: `${seed}:def`,
        atk: amount(attacks),
        hit: saveThreshold,
        crit: replyRules.lethal,
        accurate: replyRules.accurate,
      }),
    );
  } else if (input.stormShield) {
    attackDice[0].setup = { stormShield: true };
  }
  if (!fight && input.spread) attackDice[0].setup = { ...attackDice[0].setup, spread: input.spread };
  if (input.effects) attackDice[0].setup = { ...attackDice[0].setup, effects: input.effects };
  if (!fight && input.vantageCover) attackDice[0].setup = { ...attackDice[0].setup, vantageCover: true };
  const rolled = advance(
    {
      mode: input.mode,
      seed,
      weaponRules: input.weaponRules,
      hitThreshold,
      critThreshold: parsed.lethal,
      saveThreshold,
      dmgNormal: amount(input.dmgNormal),
      dmgCrit: amount(input.dmgCrit),
      inCover: !fight && Boolean(input.inCover),
      obscured,
      attackDice: touch(attackDice),
      defenseDice: touch(defenseDice),
      hotRoll: null,
      resolvedDamage: 0,
      hasCriticalBanner: null,
      status: "rolling",
    },
    "attacker",
    context,
  );
  if (rolled.mode === "shoot") return rolled;
  const both = advance(rolled, "defender", context);
  return settleFight(both, context) ?? both;
}

function assertDeciding(combat: StagedCombat, side: CombatSide): void {
  if (combatPhase(combat) !== "reroll" || !decidingSides(combat).includes(side)) {
    throw new CombatStageError("Esa parte de la tirada ya se cerró.", "STAGE_CLOSED");
  }
}

/** Repite los dados elegidos con la regla dada. El PM lo cobra quien llama. */
export function rerollDice(
  combat: StagedCombat,
  side: CombatSide,
  rule: RerollRule,
  dieIds: string[],
  context: CombatContext,
): StagedCombat {
  assertDeciding(combat, side);
  const key = DICE_OF[side];
  const chosen = combat[key].filter((die) => dieIds.includes(die.id));
  const offer = rerollOffers(combat, side, context[side]).find((o) => o.rule === rule);
  if (!offer) {
    throw rule === "command"
      ? new CombatStageError("No te quedan PM para repetir.", "NO_CP")
      : new CombatStageError("Esa regla ya no está disponible en esta tirada.", "INVALID_REROLL");
  }
  if (chosen.length === 0 || chosen.length !== new Set(dieIds).size || !chosen.every(canRerollDie)) {
    throw new CombatStageError("Elige dados que todavía se puedan repetir.", "INVALID_REROLL");
  }
  if (!offerFits(offer, combat[key], chosen)) {
    throw new CombatStageError(
      offer.team
        ? teamRerollText(offer.team)
        : offer.sameValue
          ? "Con esa regla los dados tienen que haber sacado lo mismo."
          : `Con esa regla se repite ${offer.limit} dado.`,
      "INVALID_REROLL",
    );
  }

  const hit = side === "attacker" ? combat.hitThreshold : combat.saveThreshold;
  const crit =
    side === "attacker" ? combat.critThreshold : parseWeaponRules(combatSetup(combat).reply?.rules ?? []).lethal;
  const obscured = combat.mode === "shoot" && side === "attacker" && combat.obscured;
  const dice = combat[key].map((die) => {
    if (!dieIds.includes(die.id)) return die;
    const [value] = seededRollD6(`${combat.seed}:reroll:${die.id}`, 1);
    return { ...die, value, ...readDie(value, hit, crit, obscured), rerolledFrom: die.value, rerollRule: rule };
  });
  const spent = rule === "command" ? COMMAND_REROLL_COST : 0;
  return advance(
    { ...combat, [key]: touch(dice) },
    side,
    { ...context, [side]: { ...context[side], commandPoints: context[side].commandPoints - spent } },
  );
}

/** "Dejar así": cierra la decisión de un lado y sigue. */
export function keepDice(combat: StagedCombat, side: CombatSide, context: CombatContext): StagedCombat {
  assertDeciding(combat, side);
  const key = DICE_OF[side];
  return advance({ ...combat, [key]: touch(lock(combat[key])) }, side, context);
}

/** Abre el cuerpo a cuerpo cuando los dos lados ya cerraron sus repeticiones; si falta alguno o ya se abrió, nada. */
export function settleFight(combat: StagedCombat, context: CombatContext): StagedCombat | null {
  return combatPhase(combat) === "melee" && !combat.meleePairs ? withFight(combat, meleeFight(combat, context)) : null;
}

/** `auto` gasta un dado; `autoRest`, todos los que le queden a quien lo pide, cada uno en su turno. */
export type MeleeOrder = MeleeChoice | { action: "auto" } | { action: "autoRest" };

/** Gasta el dado de quien tiene el turno. Por el rival solo se puede pedir que la app decida un dado. */
export function chooseMelee(
  combat: StagedCombat,
  caller: CombatSide,
  order: MeleeOrder,
  context: CombatContext,
): StagedCombat {
  if (combatPhase(combat) !== "melee") {
    throw new CombatStageError("Ahora no se eligen golpes en esta tirada.", "STAGE_CLOSED");
  }
  const fight = meleeFight(combat, context);
  const actor = nextActor(fight);
  if (!actor) return withFight(combat, fight);
  if (actor !== caller && order.action !== "auto") {
    throw new CombatStageError("Ahora le toca al otro combatiente.", "STAGE_CLOSED");
  }

  const setup = combatSetup(combat);
  const auto = order.action === "autoRest" ? [...(setup.autoMelee ?? []), caller] : (setup.autoMelee ?? []);
  const choice = order.action === "auto" || order.action === "autoRest" ? suggestChoice(fight) : order;
  const chosen = choice && applyChoice(fight, choice);
  if (!chosen) throw new CombatStageError("Ese dado no se puede usar así.", "INVALID_CHOICE");

  const next = withFight(combat, autoPlay(chosen, auto));
  const [first, ...rest] = touch(next.attackDice);
  return { ...next, attackDice: [auto.length > 0 ? { ...first, setup: { ...setup, autoMelee: auto } } : first, ...rest] };
}

export const REROLL_NAME: Record<RerollRule, string> = {
  balanced: "Equilibrado",
  ceaseless: "Incesante",
  relentless: "Implacable",
  command: "Repetición de mando",
  team: "una regla de su equipo",
};

export const rerollSummary = (playerName: string, rule: RerollRule, count: number): string =>
  `${playerName} repitió ${count} ${count === 1 ? "dado" : "dados"} con ${REROLL_NAME[rule]}${
    rule === "command" ? ` (${COMMAND_REROLL_COST} PM)` : ""
  }.`;

/** Lo que la réplica hizo a quien atacó. La sala no lo aplica sola. */
export function replyDamage(combat: Pick<CombatRollState, "mode" | "meleePairs">): number {
  if (combat.mode !== "fight") return 0;
  return (combat.meleePairs ?? [])
    .filter((step) => step.actor === "defender" && step.action !== "block")
    .reduce((sum, step) => sum + step.damageDealt, 0);
}

/** Tirada descartada por quien atacó: se cierra sin dados ni daño. */
export const DISCARDED_COMBAT: CombatPatch = {
  attackDice: [],
  defenseDice: [],
  hotRoll: null,
  resolvedDamage: 0,
  hasCriticalBanner: null,
  status: "resolved",
};

export const isDiscarded = (combat: Pick<CombatRollState, "status" | "attackDice">): boolean =>
  combat.status === "resolved" && combat.attackDice.length === 0;
