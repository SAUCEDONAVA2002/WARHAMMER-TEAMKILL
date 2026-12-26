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
  SideEffects,
  StagePower,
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
  retainAttack,
  defenseCount,
  retainedCrits,
  type VantageCover,
  rollAttackPool,
  rollDefensePool,
  rollHot,
  seededRollD6,
} from "./kt24Rules";
import {
  blocksForbidden,
  canRaise,
  canRerollDie,
  combatSetup,
  DICE_OF,
  extraStrikeOf,
  firstStrikeBonus,
  hitOn,
  powerHelps,
  powerLimit,
  resolvePoweredShot,
  rulesOf,
  spendPower,
  usedPowers,
  wardsOf,
} from "./powers";
import { choosesCover, coverGuard } from "./vantage";

/**
 * Una tirada pasa por ataque, repeticiones, defensa, repeticiones y daño; en cuerpo a cuerpo los dos
 * lados tiran a la vez y luego gastan sus dados por turnos. Aquí se decide el paso siguiente con lo que hay guardado en la sala, y lo usan
 * igual Supabase y el servidor local.
 */
export type { CombatSide } from "./fight";
export { combatSetup } from "./powers";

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
): SideContext {
  return {
    commandPoints: player.commandPoints,
    teamAttackReroll: teamReroll(player.factionId, "attack"),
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
  /** Qué dados se pueden elegir. */
  fits: (die: DiceDieResult) => boolean;
  /** Solo en la regla del equipo: su tope cuenta también lo ya repetido en esta tirada. */
  team?: TeamReroll;
  /** La regla de facción, el ardid o el equipo que se usa. */
  power?: StagePower;
}

export const COMMAND_REROLL_COST = 1;

const OFFERS: Record<Exclude<RerollRule, "team" | "power">, RerollOffer> = {
  balanced: { rule: "balanced", limit: 1, sameValue: false, fits: canRerollDie },
  ceaseless: { rule: "ceaseless", limit: null, sameValue: true, fits: canRerollDie },
  relentless: { rule: "relentless", limit: null, sameValue: false, fits: canRerollDie },
  command: { rule: "command", limit: 1, sameValue: false, fits: canRerollDie },
};

/** Se usa sin elegir dados. */
export const isInstant = ({ power }: RerollOffer): boolean =>
  power !== undefined && power.action.kind !== "reroll" && power.action.kind !== "raise";

const isReroll = ({ power }: RerollOffer): boolean => !power || power.action.kind === "reroll";

/** Lo que había salido en los dados que un lado ya repitió con reglas de su equipo. */
const teamResults = (dice: DiceDieResult[]): number[] =>
  dice.flatMap((die) => (die.rerollRule === "team" && die.rerolledFrom !== undefined ? [die.rerolledFrom] : []));

/** Si esos dados se pueden elegir juntos con esa regla. */
export function offerFits(offer: RerollOffer, dice: DiceDieResult[], chosen: DiceDieResult[]): boolean {
  if (!chosen.every(offer.fits)) return false;
  if (offer.team) return teamRerollFits(offer.team, [...teamResults(dice), ...chosen.map((die) => die.value)]);
  if (offer.limit !== null && chosen.length > offer.limit) return false;
  return !offer.sameValue || new Set(chosen.map((die) => die.value)).size <= 1;
}

function teamOffer(team: TeamReroll, dice: DiceDieResult[]): RerollOffer {
  const offer = { rule: "team", fits: canRerollDie, team } as const;
  if (team === "any") return { ...offer, limit: null, sameValue: false };
  return team.sameResult > 0
    ? { ...offer, limit: null, sameValue: true }
    : { ...offer, limit: team.single - teamResults(dice).length, sameValue: false };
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

/** Un disparo contra varios blancos tira Sobrecalentamiento una sola vez, con el primero. */
export const rollsHot = (combat: Pick<CombatRollState, "attackDice" | "weaponRules">): boolean =>
  parseWeaponRules(combat.weaponRules).hot && (combatSetup(combat).spread?.doneIds.length ?? 1) <= 1;

const isLocked = (dice: DiceDieResult[]): boolean => dice.every((die) => die.locked);

/** Cada decisión sube `rev` en el primer dado: así un teléfono no pisa lo que otro acaba de guardar. */
const touch = (dice: DiceDieResult[]): DiceDieResult[] =>
  dice.map((die, i) => (i === 0 ? { ...die, rev: (die.rev ?? 0) + 1 } : die));

const lock = (dice: DiceDieResult[]): DiceDieResult[] => dice.map((die) => ({ ...die, locked: true }));

type Decision = Pick<CombatRollState, "mode" | "status" | "attackDice" | "defenseDice" | "meleePairs">;

/** En cuerpo a cuerpo, cuando los dos lados cierran sus repeticiones, los dados se gastan por turnos. */
export function combatPhase(combat: Decision): "reroll" | "melee" | "done" {
  if (combat.status !== "rolling") return "done";
  return combat.mode === "fight" && isLocked(combat.attackDice) && isLocked(combat.defenseDice) ? "melee" : "reroll";
}

/** El defensor tiene que decir cómo guarda la cobertura de Vantage antes de tirar su defensa. */
export const awaitingCover = (combat: Decision): boolean =>
  combat.status === "rolling" && combatSetup(combat).coverChoice === "pending";

/** Quién tiene que decidir ahora. Vacío: la tirada ya terminó. */
export function decidingSides(combat: Decision): CombatSide[] {
  const phase = combatPhase(combat);
  if (phase === "done") return [];
  if (phase === "melee") return [turnOf(combat.attackDice, combat.defenseDice, combat.meleePairs ?? []) ?? "attacker"];
  if (combat.mode === "shoot") {
    return combat.defenseDice.length === 0 && !awaitingCover(combat) ? ["attacker"] : ["defender"];
  }
  return (["attacker", "defender"] as const).filter((side) => !isLocked(combat[DICE_OF[side]]));
}

/** Cambia con cada decisión del ataque y con cada dado gastado en cuerpo a cuerpo. */
export const combatRev = (combat: Pick<CombatRollState, "attackDice">): number => combat.attackDice[0]?.rev ?? 0;

/** Lo que un lado puede usar ahora y le sirve de algo. Un ardid o una regla no se usa dos veces en la misma tirada. */
function powerOffers(combat: StagedCombat, side: CombatSide, { commandPoints }: SideContext): RerollOffer[] {
  if (isLocked(combat[DICE_OF[side]])) return [];
  const used = usedPowers(combat, side);
  const repeated = (power: StagePower) =>
    used.some(({ id, group }) => id === power.id || (group !== undefined && group === power.group));
  return (combatSetup(combat).effects?.[side]?.powers ?? [])
    .filter((power) => power.cost <= commandPoints && !repeated(power) && powerHelps(combat, side, power))
    .map((power) => ({
      rule: "power",
      limit: powerLimit(combat, power),
      sameValue: power.action.kind === "reroll" && Boolean(power.action.sameValue),
      fits: power.action.kind === "reroll" ? canRerollDie : canRaise(combat, side, power),
      power,
    }));
}

/** Reglas con las que un lado puede repetir o cambiar dados ahora mismo. */
export function rerollOffers(combat: StagedCombat, side: CombatSide, context: SideContext): RerollOffer[] {
  const dice = combat[DICE_OF[side]];
  const open = dice.filter(canRerollDie);
  const powers = powerOffers(combat, side, context);
  if (combatSetup(combat).effects?.[side]?.noRerolls) return powers.filter((offer) => !isReroll(offer));
  if (open.length === 0) return powers;
  const attacks = combat.mode === "fight" || side === "attacker";
  const used = new Set(dice.map((die) => die.rerollRule));
  const parsed = attacks ? parseWeaponRules(rulesOf(combat, side)) : null;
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
  return [...powers, ...offers];
}

/** Sin nada que ganar no hay pregunta: todo críticos, o una defensa sin éxitos que parar. */
function hasDecision(combat: StagedCombat, side: CombatSide, context: SideContext): boolean {
  if (combat.mode === "shoot" && side === "defender") {
    if (!combat.attackDice.some((die) => die.isSuccess && !die.cancelledBy)) return false;
  }
  const dice = combat[DICE_OF[side]];
  return rerollOffers(combat, side, context).some(
    (offer) => isInstant(offer) || dice.some((die) => offer.fits(die) && (!isReroll(offer) || die.value !== 6)),
  );
}

/** Cierra el ataque y aplica sus reglas de retención, una sola vez. */
function closeAttack(combat: StagedCombat): StagedCombat {
  if (combatSetup(combat).coverChoice) return combat;
  const parsed = parseWeaponRules(rulesOf(combat, "attacker"));
  const { attacker, defender } = combatSetup(combat).effects ?? {};
  const discards = combat.obscured ? !attacker?.keepsObscured : Boolean(defender?.blurred);
  return { ...combat, attackDice: lock(retainAttack(combat.attackDice, parsed, combat.obscured, discards)) };
}

const withCoverChoice = (combat: StagedCombat, coverChoice: CombatSetup["coverChoice"]): StagedCombat => ({
  ...combat,
  attackDice: touch(
    combat.attackDice.map((die, i) => (i === 0 ? { ...die, setup: { ...die.setup, coverChoice } } : die)),
  ),
});

/** Con sitio para un solo dado de cobertura el crítico es siempre lo mejor, y sin éxitos que parar da igual. */
function offersCoverChoice(closed: StagedCombat): boolean {
  const parsed = parseWeaponRules(rulesOf(closed, "attacker"));
  const { stormShield, vantageCover, coverChoice, effects } = combatSetup(closed);
  const { cover, kept } = effects?.defender ?? {};
  return (
    choosesCover(Boolean(vantageCover), cover) &&
    !coverChoice &&
    closed.inCover &&
    !parsed.saturate &&
    defenseCount(parsed, retainedCrits(closed.attackDice) > 0, Boolean(stormShield)) > (kept ? 2 : 1) &&
    closed.attackDice.some((die) => die.isSuccess && !die.cancelledBy)
  );
}

function rollDefense(combat: StagedCombat): StagedCombat {
  const parsed = parseWeaponRules(rulesOf(combat, "attacker"));
  const closed = closeAttack(combat);
  const { stormShield, vantageCover, coverChoice, effects } = combatSetup(closed);
  const { cover, kept, critSave } = effects?.defender ?? {};
  return {
    ...closed,
    defenseDice: touch(
      rollDefensePool({
        seed: `${combat.seed}:def`,
        attackDice: closed.attackDice,
        parsed,
        save: combat.saveThreshold,
        inCover: combat.inCover,
        stormShield: Boolean(stormShield),
        improved: coverGuard(Boolean(vantageCover), cover, coverChoice === "extra" ? "extra" : "crit"),
        kept,
        critSave,
      }),
    ),
  };
}

function finishShot(combat: StagedCombat): StagedCombat {
  const ignoring = usedPowers(combat, "defender").some(({ action }) => action.kind === "ignore");
  const shot = resolvePoweredShot(combat, ignoring);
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
  rollsHot(done) ? { ...done, hotRoll: rollHot(`${done.seed}:hot`, hitOn(done, "attacker")) } : done;

/** El cuerpo a cuerpo con lo elegido hasta ahora. Si aún no se abrió, retiene los dados aquí. */
export function meleeFight(
  combat: Pick<StagedCombat, "attackDice" | "defenseDice" | "meleePairs" | "weaponRules" | "dmgNormal" | "dmgCrit" | "seed">,
  wounds: Record<CombatSide, Pick<SideContext, "woundsRemaining">>,
): Fight {
  const { reply, effects } = combatSetup(combat);
  const defences = ({ duels, steady, opening, undying }: SideEffects = {}) => ({ duels, steady, opening, undying });
  const attacker = {
    dice: combat.attackDice,
    rules: rulesOf(combat, "attacker"),
    dmgNormal: combat.dmgNormal,
    dmgCrit: combat.dmgCrit,
    wards: wardsOf(combat, "attacker"),
    woundsRemaining: wounds.attacker.woundsRemaining,
    firstStrike: firstStrikeBonus(combat, "attacker"),
    extraStrike: extraStrikeOf(combat, "attacker"),
    ...defences(effects?.attacker),
  };
  const defender = {
    dice: combat.defenseDice,
    rules: rulesOf(combat, "defender"),
    dmgNormal: reply?.dmgNormal ?? 0,
    dmgCrit: reply?.dmgCrit ?? 0,
    wards: wardsOf(combat, "defender"),
    woundsRemaining: wounds.defender.woundsRemaining,
    firstStrike: firstStrikeBonus(combat, "defender"),
    extraStrike: extraStrikeOf(combat, "defender"),
    ...defences(effects?.defender),
  };
  const fight = combat.meleePairs ? { attacker, defender, steps: combat.meleePairs } : openFight(attacker, defender);
  return { ...fight, noBlocks: blocksForbidden(combat), seed: combat.seed };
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
    const closed = closeAttack(next);
    if (offersCoverChoice(closed)) return withCoverChoice(closed, "pending");
    next = rollDefense(next);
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
  const upTo = (side: CombatSide, damage: number) =>
    combatSetup(combat).effects?.[side]?.undying ? damage : Math.min(damage, context[side].woundsRemaining);
  const dealt = upTo("defender", amount(typed.dealt));
  const taken = upTo("attacker", amount(typed.taken));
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

/** La respuesta del defensor: con ella sale su tirada. */
export function chooseCover(combat: StagedCombat, cover: VantageCover, context: CombatContext): StagedCombat {
  if (!awaitingCover(combat)) {
    throw new CombatStageError("La cobertura de esta tirada ya se eligió.", "STAGE_CLOSED");
  }
  if (cover !== "crit" && cover !== "extra") {
    throw new CombatStageError("Elige un crítico o dos éxitos normales.", "INVALID_CHOICE");
  }
  return advance(withCoverChoice(combat, cover), "defender", context);
}

function assertDeciding(combat: StagedCombat, side: CombatSide): void {
  if (awaitingCover(combat)) {
    throw new CombatStageError("Falta que el defensor elija su cobertura.", "STAGE_CLOSED");
  }
  if (combatPhase(combat) !== "reroll" || !decidingSides(combat).includes(side)) {
    throw new CombatStageError("Esa parte de la tirada ya se cerró.", "STAGE_CLOSED");
  }
}

/** Usa una regla: repite los dados elegidos o hace lo que diga su poder. Los PM los cobra quien llama. */
export function rerollDice(
  combat: StagedCombat,
  side: CombatSide,
  rule: RerollRule,
  dieIds: string[],
  context: CombatContext,
  powerId?: string,
): StagedCombat {
  assertDeciding(combat, side);
  const key = DICE_OF[side];
  const chosen = combat[key].filter((die) => dieIds.includes(die.id));
  const offer = rerollOffers(combat, side, context[side]).find((o) => o.rule === rule && o.power?.id === powerId);
  if (!offer) {
    throw rule === "command"
      ? new CombatStageError("No te quedan PM para repetir.", "NO_CP")
      : new CombatStageError("Esa regla ya no está disponible en esta tirada.", "INVALID_REROLL");
  }
  const left = context[side].commandPoints - stepCost(combat, side, rule, powerId);
  const after = { ...context, [side]: { ...context[side], commandPoints: left } };
  if (offer.power && isInstant(offer)) {
    return advance({ ...combat, [key]: touch(spendPower(combat, side, offer.power, [])) }, side, after);
  }
  if (chosen.length === 0 || chosen.length !== new Set(dieIds).size || !chosen.every(offer.fits)) {
    throw new CombatStageError("Elige dados que todavía se puedan cambiar.", "INVALID_REROLL");
  }
  if (!offerFits(offer, combat[key], chosen)) {
    throw new CombatStageError(
      offer.team
        ? teamRerollText(offer.team)
        : offer.sameValue
          ? "Con esa regla los dados tienen que haber sacado lo mismo."
          : `Con esa regla ${offer.limit === 1 ? "se elige 1 dado" : `se eligen ${offer.limit} dados como mucho`}.`,
      "INVALID_REROLL",
    );
  }

  if (offer.power && !isReroll(offer)) {
    return advance({ ...combat, [key]: touch(spendPower(combat, side, offer.power, dieIds)) }, side, after);
  }

  const hit = hitOn(combat, side);
  const { reply, effects } = combatSetup(combat);
  const ownCrit = effects?.defender?.critSave ?? 6;
  const defenseCrit = combat.mode === "shoot" ? ownCrit : parseWeaponRules(reply?.rules ?? []).lethal;
  const crit = side === "attacker" ? combat.critThreshold : defenseCrit;
  const obscured = combat.mode === "shoot" && side === "attacker" && combat.obscured;
  const dice = (offer.power ? spendPower(combat, side, offer.power, dieIds) : combat[key]).map((die) => {
    if (!dieIds.includes(die.id)) return die;
    const [value] = seededRollD6(`${combat.seed}:reroll:${die.id}`, 1);
    return { ...die, value, ...readDie(value, hit, crit, obscured), rerolledFrom: die.value, rerollRule: rule, ...(offer.power ? { rerollPower: offer.power.id } : {}) };
  });
  return advance({ ...combat, [key]: touch(dice) }, side, after);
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
  power: "una regla de su equipo",
};

const powerOf = (combat: Pick<CombatRollState, "attackDice">, side: CombatSide, powerId?: string): StagePower | undefined =>
  combatSetup(combat).effects?.[side]?.powers?.find(({ id }) => id === powerId);

/** Los PM que cuesta usar esa regla. */
export const stepCost = (combat: Pick<CombatRollState, "attackDice">, side: CombatSide, rule: RerollRule, powerId?: string): number =>
  rule === "command" ? COMMAND_REROLL_COST : (powerOf(combat, side, powerId)?.cost ?? 0);

/** Cómo queda en el registro. Un ardid o un uso limitado se apunta para no poder repetirlo antes de tiempo. */
export function rerollEntry(
  combat: Pick<CombatRollState, "id" | "attackDice" | "attackerOperativeId" | "defenderOperativeId">,
  side: CombatSide,
  { rule, dieIds, power: powerId }: { rule: RerollRule; dieIds: readonly string[]; power?: string },
  player: Pick<PlayerRecord, "displayName" | "commandPoints">,
  round: number,
) {
  const cost = stepCost(combat, side, rule, powerId);
  const power = rule === "power" ? powerOf(combat, side, powerId) : undefined;
  const count = dieIds.length;
  const repeats = `repitió ${count} ${count === 1 ? "dado" : "dados"} con ${power?.name ?? REROLL_NAME[rule]}`;
  const did = power && power.action.kind !== "reroll" ? `usó ${power.name}` : repeats;
  const use = power?.ploy
    ? { ploy: power.ploy, ployRound: round, ployKind: "firefight", ...(power.free ? { ployFree: power.free } : {}) }
    : { combatId: combat.id, ...(power ? { [power.tracked ? "effect" : "power"]: power.id } : {}) };
  return {
    operativeId: power ? (side === "attacker" ? combat.attackerOperativeId : combat.defenderOperativeId) : null,
    kind: cost > 0 ? ("cp" as const) : ("combat" as const),
    summary: `${player.displayName} ${did}${cost > 0 ? ` (${cost} PM)` : ""}.`,
    payload: { ...use, rule, ...(cost > 0 ? { delta: -cost, total: player.commandPoints - cost } : {}) },
  };
}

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
