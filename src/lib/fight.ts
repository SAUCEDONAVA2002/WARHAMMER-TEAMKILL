import type { CombatRollState, DamageWard, DiceDieResult } from "../types/game";
import { parseWeaponRules, retainAttack } from "./kt24Rules";
import { softenBlow, spentWards, sureDamage, wardRoll, type Blow } from "./wards";

export type CombatSide = "attacker" | "defender";
export type MeleeStep = NonNullable<CombatRollState["meleePairs"]>[number];

export interface FightSide {
  dice: DiceDieResult[];
  rules: string[];
  dmgNormal: number;
  dmgCrit: number;
  woundsRemaining: number;
  /** Daño que suma su primer golpe, sin pasar de 7. */
  firstStrike?: number;
  /** Lo que suma a su primer golpe sin ese tope. */
  extraStrike?: number;
  /** Lo que rebaja el daño de los golpes que recibe. */
  wards?: readonly DamageWard[];
  /** Sus éxitos normales pueden bloquear críticos. */
  duels?: boolean;
  /** No le afecta Choque. */
  steady?: boolean;
  /** Daño que hace antes de resolver dados. */
  opening?: number;
  /** No cae por heridas: cae con un crítico o con dos golpes. */
  undying?: boolean;
}

/** Los pasos son el registro: turno, dados por resolver y daño salen de repasarlos. */
export interface Fight extends Record<CombatSide, FightSide> {
  steps: MeleeStep[];
  /** Ningún lado puede bloquear. */
  noBlocks?: boolean;
  /** De aquí salen los D6 de las defensas que tiran. */
  seed?: string;
}

export type MeleeChoice =
  | { action: "strike"; dieId: string }
  | { action: "block"; dieId: string; targetDieIds: string[] };

export interface FightResolution {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  meleePairs: MeleeStep[];
  resolvedDamage: number;
  attackerDamageTaken: number;
  hasCriticalBanner: CombatRollState["hasCriticalBanner"];
}

const SIDES = ["attacker", "defender"] as const;

export const rivalOf = (side: CombatSide): CombatSide => (side === "attacker" ? "defender" : "attacker");

const countCrits = (dice: DiceDieResult[]): number => dice.filter((die) => die.isCrit).length;

/** Los pasos en que alguien gastó un dado; los demás son daño de antes del primer golpe. */
const isTurn = ({ action }: MeleeStep): boolean => action === "strike" || action === "block";

function pending(dice: DiceDieResult[], steps: MeleeStep[]): DiceDieResult[] {
  const spent = new Set(steps.flatMap((step) => (isTurn(step) ? [step.dieId, step.targetDieId] : [])));
  return dice.filter((die) => die.isSuccess && !spent.has(die.id));
}

/** A quién le toca por los dados que quedan, sin mirar las heridas. */
export function turnOf(attackDice: DiceDieResult[], defenseDice: DiceDieResult[], steps: MeleeStep[]): CombatSide | null {
  const left = { attacker: pending(attackDice, steps).length, defender: pending(defenseDice, steps).length };
  const last = steps.filter(isTurn).at(-1);
  const next = last ? rivalOf(last.actor) : "attacker";
  if (left[next] > 0) return next;
  return left[rivalOf(next)] > 0 ? rivalOf(next) : null;
}

export const unresolved = (fight: Fight, side: CombatSide): DiceDieResult[] => pending(fight[side].dice, fight.steps);

export const damageBy = (fight: Pick<Fight, "steps">, side: CombatSide): number =>
  fight.steps.reduce((sum, step) => sum + (step.actor === side ? step.damageDealt : 0), 0);

/** Daño que aguanta. A quien no cae por heridas le basta el golpe que lo tumba. */
function woundsLeft(fight: Fight, side: CombatSide): number {
  const rival = rivalOf(side);
  if (!fight[side].undying) return fight[side].woundsRemaining - damageBy(fight, rival);
  const crits = new Set(fight[rival].dice.filter((die) => die.isCrit).map(({ id }) => id));
  const blows = fight.steps.filter((step) => step.actor === rival && step.action === "strike");
  if (blows.length > 1 || blows.some(({ dieId }) => crits.has(dieId))) return 0;
  return blows.length === 1 || unresolved(fight, rival).some((die) => die.isCrit) ? 1 : Infinity;
}

export function nextActor(fight: Fight): CombatSide | null {
  if (SIDES.some((side) => woundsLeft(fight, side) <= 0)) return null;
  return turnOf(fight.attacker.dice, fight.defender.dice, fight.steps);
}

/** Retiene los dados de los dos lados. Devastadora hiere aquí, antes del primer golpe, y el dado sigue contando. */
export function openFight(attacker: FightSide, defender: FightSide): Fight {
  const retain = (side: FightSide): FightSide => ({
    ...side,
    dice: retainAttack(side.dice, parseWeaponRules(side.rules), false),
  });
  const sides = { attacker: retain(attacker), defender: retain(defender) };
  const openings = SIDES.flatMap((actor): MeleeStep[] => {
    const { opening } = sides[actor];
    return opening ? [{ actor, action: "opening", dieId: "opening", damageDealt: opening }] : [];
  });
  if (nextActor({ ...sides, steps: openings }) === null) return { ...sides, steps: openings };
  const devastation = SIDES.flatMap((actor): MeleeStep[] => {
    const { devastating } = parseWeaponRules(sides[actor].rules);
    if (devastating === 0) return [];
    return sides[actor].dice
      .filter((die) => die.isCrit)
      .map((die) => ({ actor, action: "devastate", dieId: die.id, damageDealt: devastating }));
  });
  return { ...sides, steps: [...openings, ...devastation] };
}

const blowOf = ({ dmgNormal, dmgCrit }: FightSide, { isCrit }: DiceDieResult): Blow => ({
  damage: isCrit ? dmgCrit : dmgNormal,
  isCrit,
  normal: dmgNormal,
});

/** Lo que ya frenó un solo dado y no vuelve a valer contra los golpes de `side`. */
const spentAgainst = (fight: Fight, side: CombatSide): Set<string> =>
  spentWards(fight.steps.flatMap((step) => (step.actor === side ? (step.wards ?? []) : [])));

const wardsAgainst = (fight: Fight, side: CombatSide): readonly DamageWard[] => fight[rivalOf(side)].wards ?? [];

/** Lo que hace ese dado según el arma y lo que siempre le rebajan. */
export const dieDamage = (fight: Fight, side: CombatSide, die: DiceDieResult): number =>
  sureDamage(blowOf(fight[side], die), wardsAgainst(fight, side).filter(({ once }) => !once));

const FIRST_STRIKE_CAP = 7;

/** El golpe de ese dado ahora, con lo que suma por ser el primero. */
function nextBlow(fight: Fight, side: CombatSide, die: DiceDieResult): Blow {
  const blow = blowOf(fight[side], die);
  const { firstStrike = 0, extraStrike = 0 } = fight[side];
  if (firstStrike + extraStrike === 0 || fight.steps.some((step) => step.actor === side && step.action === "strike")) return blow;
  return { ...blow, damage: Math.max(blow.damage, Math.min(FIRST_STRIKE_CAP, blow.damage + firstStrike)) + extraStrike };
}

/** Lo que haría ese dado si golpeara ahora, sin contar las defensas que tiran un D6. */
export const strikeDamage = (fight: Fight, side: CombatSide, die: DiceDieResult): number =>
  sureDamage(nextBlow(fight, side, die), wardsAgainst(fight, side), spentAgainst(fight, side));

/**
 * Lo que ese dado puede bloquear: un grupo por cada mezcla distinta de críticos y normales, primero la de más
 * críticos. Vacío si no puede. Con el rival sin éxitos queda un grupo vacío: bloquear solo gasta el dado.
 */
export function legalBlocks(fight: Fight, side: CombatSide, die: DiceDieResult): DiceDieResult[][] {
  const rival = rivalOf(side);
  if (fight.noBlocks) return [];
  if (parseWeaponRules(fight[rival].rules).brutal && !die.isCrit) return [];
  const open = unresolved(fight, rival);
  if (open.length === 0) return [[]];
  const crits = die.isCrit || fight[side].duels ? open.filter((target) => target.isCrit) : [];
  const normals = open.filter((target) => !target.isCrit);
  const size = Math.min(parseWeaponRules(fight[side].rules).shield ? 2 : 1, crits.length + normals.length);
  if (size === 0) return [];
  const groups: DiceDieResult[][] = [];
  for (let taken = Math.min(size, crits.length); taken >= Math.max(0, size - normals.length); taken -= 1) {
    groups.push([...crits.slice(0, taken), ...normals.slice(0, size - taken)]);
  }
  return groups;
}

/** Choque: el primer crítico que golpea descarta un éxito normal del rival, o un crítico si no hay. */
export function shockTarget(fight: Fight, side: CombatSide, die: DiceDieResult): DiceDieResult | undefined {
  if (!die.isCrit || fight[rivalOf(side)].steady || !parseWeaponRules(fight[side].rules).shock) return undefined;
  const isCrit = (dieId: string) => fight[side].dice.some((own) => own.id === dieId && own.isCrit);
  if (fight.steps.some((step) => step.actor === side && step.action === "strike" && isCrit(step.dieId))) return undefined;
  const open = unresolved(fight, rivalOf(side));
  return open.find((target) => !target.isCrit) ?? open[0];
}

/** Gasta un dado de quien tiene el turno. Nada si la elección no es legal. */
export function applyChoice(fight: Fight, choice: MeleeChoice): Fight | null {
  const actor = nextActor(fight);
  const die = actor && unresolved(fight, actor).find((own) => own.id === choice.dieId);
  if (!actor || !die) return null;
  const rival = rivalOf(actor);

  let targets: DiceDieResult[];
  let steps: MeleeStep[];
  if (choice.action === "strike") {
    const shocked = shockTarget(fight, actor, die);
    targets = shocked ? [shocked] : [];
    const { damage, hits } = softenBlow(
      nextBlow(fight, actor, die),
      wardsAgainst(fight, actor),
      spentAgainst(fight, actor),
      (ward) => wardRoll(fight.seed ?? "", die.id, ward),
    );
    const strike = { actor, action: "strike" as const, dieId: die.id, targetDieId: shocked?.id, damageDealt: damage };
    steps = [hits.length > 0 ? { ...strike, wards: hits } : strike];
  } else {
    const open = unresolved(fight, rival);
    targets = [...new Set(choice.targetDieIds)].flatMap((id) => open.find((target) => target.id === id) ?? []);
    const legal = legalBlocks(fight, actor, die).some(
      (group) => group.length === targets.length && countCrits(group) === countCrits(targets),
    );
    if (!legal || targets.length !== choice.targetDieIds.length) return null;
    const block = { actor, action: "block" as const, dieId: die.id, damageDealt: 0 };
    steps = targets.length > 0 ? targets.map((target) => ({ ...block, targetDieId: target.id })) : [block];
  }

  return {
    ...fight,
    [rival]: {
      ...fight[rival],
      dice: fight[rival].dice.map((target) => (targets.includes(target) ? { ...target, cancelledBy: die.id } : target)),
    },
    steps: [...fight.steps, ...steps],
  };
}

/** Lo que la app haría con el siguiente dado. */
export function suggestChoice(fight: Fight): MeleeChoice | null {
  const actor = nextActor(fight);
  if (!actor) return null;
  const rival = rivalOf(actor);
  const mine = unresolved(fight, actor);
  const theirs = unresolved(fight, rival);
  const crit = mine.find((die) => die.isCrit);
  const normal = mine.find((die) => !die.isCrit);
  const striker = crit ?? mine[0];
  const strike = strikeDamage(fight, actor, striker);

  const [block] = [crit, normal]
    .flatMap((die) => {
      const targets = die && legalBlocks(fight, actor, die)[0];
      if (!die || !targets || targets.length === 0) return [];
      return [{ die, targets, prevented: targets.reduce((sum, target) => sum + dieDamage(fight, rival, target), 0) }];
    })
    .sort((a, b) => b.prevented - a.prevented || Number(a.die.isCrit) - Number(b.die.isCrit));

  if (block && strike < woundsLeft(fight, rival)) {
    const threat = theirs.find((die) => die.isCrit) ?? theirs[0];
    const mustBlock = woundsLeft(fight, actor) <= strikeDamage(fight, rival, threat);
    const paysOff = actor === "defender" && block.prevented >= strike;
    const doubleBlock = block.targets.length === 2 && block.prevented > strike;
    if (mustBlock || paysOff || doubleBlock) {
      return { action: "block", dieId: block.die.id, targetDieIds: block.targets.map((target) => target.id) };
    }
  }
  return { action: "strike", dieId: striker.id };
}

/** Juega los dados de esos lados mientras les toque. */
export function autoPlay(fight: Fight, sides: readonly CombatSide[]): Fight {
  let current = fight;
  for (;;) {
    const actor = nextActor(current);
    const choice = actor && sides.includes(actor) ? suggestChoice(current) : null;
    const next = choice && applyChoice(current, choice);
    if (!next) return current;
    current = next;
  }
}

export function fightResolution(fight: Fight): FightResolution {
  const usedCrit = (side: CombatSide, used: (step: MeleeStep) => boolean) =>
    fight.steps.some(
      (step) => step.actor === side && used(step) && fight[side].dice.some((die) => die.id === step.dieId && die.isCrit),
    );
  const critStruck = usedCrit("attacker", (step) => step.action === "strike");
  const critBlocked = usedCrit("defender", (step) => step.action === "block" && step.targetDieId !== undefined);
  return {
    attackDice: fight.attacker.dice,
    defenseDice: fight.defender.dice,
    meleePairs: fight.steps,
    resolvedDamage: damageBy(fight, "attacker"),
    attackerDamageTaken: damageBy(fight, "defender"),
    hasCriticalBanner: critStruck ? "attack" : critBlocked ? "defense" : null,
  };
}

/** El combate entero decidido por la app. */
export function resolveFight(attacker: FightSide, defender: FightSide): FightResolution {
  return fightResolution(autoPlay(openFight(attacker, defender), SIDES));
}
