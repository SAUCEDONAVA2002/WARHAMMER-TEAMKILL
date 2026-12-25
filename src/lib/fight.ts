import type { CombatRollState, DiceDieResult } from "../types/game";
import { parseWeaponRules, retainAttack } from "./kt24Rules";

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
}

/** Los pasos son el registro: turno, dados por resolver y daño salen de repasarlos. */
export interface Fight extends Record<CombatSide, FightSide> {
  steps: MeleeStep[];
  /** Ningún lado puede bloquear. */
  noBlocks?: boolean;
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

function pending(dice: DiceDieResult[], steps: MeleeStep[]): DiceDieResult[] {
  const spent = new Set(steps.flatMap((step) => (step.action === "devastate" ? [] : [step.dieId, step.targetDieId])));
  return dice.filter((die) => die.isSuccess && !spent.has(die.id));
}

/** A quién le toca por los dados que quedan, sin mirar las heridas. */
export function turnOf(attackDice: DiceDieResult[], defenseDice: DiceDieResult[], steps: MeleeStep[]): CombatSide | null {
  const left = { attacker: pending(attackDice, steps).length, defender: pending(defenseDice, steps).length };
  const last = steps.filter((step) => step.action !== "devastate").at(-1);
  const next = last ? rivalOf(last.actor) : "attacker";
  if (left[next] > 0) return next;
  return left[rivalOf(next)] > 0 ? rivalOf(next) : null;
}

export const unresolved = (fight: Fight, side: CombatSide): DiceDieResult[] => pending(fight[side].dice, fight.steps);

export const damageBy = (fight: Pick<Fight, "steps">, side: CombatSide): number =>
  fight.steps.reduce((sum, step) => sum + (step.actor === side ? step.damageDealt : 0), 0);

const woundsLeft = (fight: Fight, side: CombatSide): number =>
  fight[side].woundsRemaining - damageBy(fight, rivalOf(side));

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
  const steps = SIDES.flatMap((actor): MeleeStep[] => {
    const { devastating } = parseWeaponRules(sides[actor].rules);
    if (devastating === 0) return [];
    return sides[actor].dice
      .filter((die) => die.isCrit)
      .map((die) => ({ actor, action: "devastate", dieId: die.id, damageDealt: devastating }));
  });
  return { ...sides, steps };
}

/** Lo que hace ese dado según el arma. */
export const dieDamage = (side: FightSide, die: DiceDieResult): number => (die.isCrit ? side.dmgCrit : side.dmgNormal);

const FIRST_STRIKE_CAP = 7;

/** Lo que haría ese dado si golpeara ahora. */
export function strikeDamage(fight: Fight, side: CombatSide, die: DiceDieResult): number {
  const base = dieDamage(fight[side], die);
  const bonus = fight[side].firstStrike ?? 0;
  if (bonus === 0 || fight.steps.some((step) => step.actor === side && step.action === "strike")) return base;
  return Math.max(base, Math.min(FIRST_STRIKE_CAP, base + bonus));
}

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
  const crits = die.isCrit ? open.filter((target) => target.isCrit) : [];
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
  if (!die.isCrit || !parseWeaponRules(fight[side].rules).shock) return undefined;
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
    steps = [
      { actor, action: "strike", dieId: die.id, targetDieId: shocked?.id, damageDealt: strikeDamage(fight, actor, die) },
    ];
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
      return [{ die, targets, prevented: targets.reduce((sum, target) => sum + dieDamage(fight[rival], target), 0) }];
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
