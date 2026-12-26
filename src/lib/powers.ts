import type { CombatRollState, CombatSetup, DamageWard, DiceDieResult, StagePower } from "../types/game";
import type { CombatSide } from "./fight";
import { parseWeaponRules, resolveShot, seededRollD6 } from "./kt24Rules";
import { softenBlow, spentWards, sureDamage, wardRoll, type Blow } from "./wards";

/** Reglas que se usan después de tirar. Lo ya usado va en el primer dado de cada lado, y de ahí sale lo que cambia. */

export const DICE_OF = { attacker: "attackDice", defender: "defenseDice" } as const;

export const combatSetup = (combat: Pick<CombatRollState, "attackDice">): CombatSetup => combat.attackDice[0]?.setup ?? {};

export type PoweredCombat = Pick<
  CombatRollState,
  "mode" | "seed" | "attackDice" | "defenseDice" | "weaponRules" | "hitThreshold" | "saveThreshold" | "dmgNormal" | "dmgCrit" | "obscured"
>;

type Rolled = Pick<PoweredCombat, "attackDice" | "defenseDice">;

export function usedPowers(combat: Rolled, side: CombatSide): StagePower[] {
  const used = combat[DICE_OF[side]][0]?.powers ?? [];
  return (combatSetup(combat).effects?.[side]?.powers ?? []).filter(({ id }) => used.includes(id));
}

/** Las reglas del arma de un lado con lo que ganó después de tirar. */
export function rulesOf(combat: Rolled & Pick<PoweredCombat, "weaponRules">, side: CombatSide): string[] {
  const own = side === "attacker" ? combat.weaponRules : (combatSetup(combat).reply?.rules ?? []);
  return [...own, ...usedPowers(combat, side).flatMap(({ action }) => (action.kind === "gain" ? action.rules : []))];
}

/** Con cuánto acierta un lado, o salva quien recibe el disparo. */
export function hitOn(combat: Pick<PoweredCombat, "attackDice" | "defenseDice" | "hitThreshold" | "saveThreshold">, side: CombatSide): number {
  const base = side === "attacker" ? combat.hitThreshold : combat.saveThreshold;
  return usedPowers(combat, side).some(({ action }) => action.kind === "sharpen") ? Math.max(2, base - 1) : base;
}

export const firstStrikeBonus = (combat: Rolled, side: CombatSide): number =>
  usedPowers(combat, side).reduce(
    (sum, { action }) => sum + (action.kind === "gain" ? (action.firstStrike ?? 0) : 0),
    combatSetup(combat).effects?.[side]?.firstStrike ?? 0,
  );

/** El 1D3 que suma al primer golpe quien gastó algo para eso. */
export const extraStrikeOf = (combat: Rolled & Pick<PoweredCombat, "seed">, side: CombatSide): number =>
  usedPowers(combat, side)
    .filter(({ action }) => action.kind === "gain" && action.extraStrike)
    .reduce((sum, { id }) => sum + Math.ceil(seededRollD6(`${combat.seed}:strike:${side}:${id}`, 1)[0] / 2), 0);

/** Las defensas contra el daño de un lado, con lo que endureció después de tirar. */
export function wardsOf(combat: Rolled, side: CombatSide): DamageWard[] {
  const hardened = usedPowers(combat, side).flatMap(({ action }) => (action.kind === "harden" ? [action] : []));
  return (combatSetup(combat).effects?.[side]?.wards ?? []).map((ward) => {
    const hard = hardened.find((action) => action.ward === ward.name);
    return hard ? { ...ward, roll: undefined, floor: hard.floor } : ward;
  });
}

export const blocksForbidden = (combat: Rolled): boolean =>
  (["attacker", "defender"] as const).some((side) => usedPowers(combat, side).some(({ action }) => action.kind === "noBlocks"));

export const canRerollDie = (die: DiceDieResult): boolean =>
  !die.autoRetained && !die.locked && !die.settled && die.rerolledFrom === undefined;

const isFail = (die: DiceDieResult): boolean => !die.isSuccess && !die.locked && !die.settled;
const isNormal = (die: DiceDieResult): boolean => die.isSuccess && !die.isCrit && !die.locked && !die.settled;

/** Qué dados puede mejorar ese poder. Oscurecido no deja retener críticos. */
export function canRaise(combat: PoweredCombat, side: CombatSide, power: StagePower): (die: DiceDieResult) => boolean {
  const { action } = power;
  if (action.kind !== "raise") return () => false;
  const capped = combat.mode === "shoot" && side === "attacker" && combat.obscured;
  return (die) =>
    ((action.from !== "normal" && isFail(die)) || (action.from !== "fail" && !capped && isNormal(die))) &&
    (action.value === undefined || die.value === action.value);
}

/**
 * El daño del disparo. Con `ignoring`, un dado de daño normal no hace nada y las defensas se reparten entre los
 * demás. Los éxitos que pasan hacen daño de menor a mayor: así quien dispara gasta primero lo que frena un solo dado.
 */
export function resolvePoweredShot(combat: PoweredCombat, ignoring: boolean) {
  const target = ignoring ? combat.attackDice.find((die) => die.isSuccess && !die.isCrit && !die.cancelledBy) : undefined;
  const blow = (isCrit: boolean): Blow => ({ damage: isCrit ? combat.dmgCrit : combat.dmgNormal, isCrit, normal: combat.dmgNormal });
  const wards = wardsOf(combat, "defender");
  const always = wards.filter(({ once }) => !once);
  const shot = resolveShot({
    attackDice: combat.attackDice.map((die) => (die === target ? { ...die, cancelledBy: "ignored" } : die)),
    defenseDice: combat.defenseDice,
    parsed: parseWeaponRules(rulesOf(combat, "attacker")),
    dmgNormal: sureDamage(blow(false), always),
    dmgCrit: sureDamage(blow(true), always),
  });
  let strikeDamage = 0;
  let spent = new Set<string>();
  const strikes = shot.attackDice.filter((die) => die.isSuccess && !die.cancelledBy);
  for (const die of strikes.sort((a, b) => Number(a.isCrit) - Number(b.isCrit))) {
    const { damage, hits } = softenBlow(blow(die.isCrit), wards, spent, (ward) => wardRoll(combat.seed, die.id, ward));
    strikeDamage += damage;
    spent = new Set([...spent, ...spentWards(hits)]);
    if (hits.length > 0) die.wards = hits;
  }
  return { ...shot, strikeDamage, resolvedDamage: shot.devastatingDamage + strikeDamage };
}

/** Cuántos dados admite; sin tope, null. Cero: no se elige ninguno. */
export function powerLimit(combat: Rolled, { action }: StagePower): number | null {
  if (action.kind === "raise") return action.limit;
  if (action.kind !== "reroll") return 0;
  return action.limit === "rival" ? combat.attackDice.filter((die) => die.rerolledFrom !== undefined).length : action.limit;
}

/** Si usarlo ahora cambiaría algo. */
export function powerHelps(combat: PoweredCombat, side: CombatSide, power: StagePower): boolean {
  const dice = combat[DICE_OF[side]];
  const { action } = power;
  const rerollable = dice.some((die) => canRerollDie(die) && die.value !== 6);
  switch (action.kind) {
    case "reroll": {
      const successes = dice.filter((die) => die.isSuccess).length;
      const early = action.below === undefined || (successes < action.below && dice.every((die) => die.rerolledFrom === undefined));
      return early && rerollable && powerLimit(combat, power) !== 0;
    }
    case "fix":
      return dice.filter(isFail).length >= 2;
    case "raise": {
      if (!dice.some(canRaise(combat, side, power))) return false;
      const saves = combat.mode === "shoot" && side === "defender";
      return !saves || action.from !== "normal" || combat.attackDice.some((die) => die.isCrit && !die.cancelledBy);
    }
    case "gain": {
      const parsed = parseWeaponRules(rulesOf(combat, side));
      const added = parseWeaponRules(action.rules);
      if (added.relentless) return rerollable && !parsed.relentless;
      if (added.ceaseless) return rerollable && !parsed.ceaseless && !parsed.relentless;
      if (added.severe) {
        const capped = combat.mode === "shoot" && combat.obscured;
        return !capped && !parsed.severe && !dice.some((die) => die.isCrit) && dice.some(isNormal);
      }
      return dice.some((die) => die.isSuccess);
    }
    case "sharpen": {
      const hit = hitOn(combat, side);
      return hit > 2 && dice.some((die) => isFail(die) && die.value === hit - 1);
    }
    case "ignore":
      return resolvePoweredShot(combat, true).resolvedDamage < resolvePoweredShot(combat, false).resolvedDamage;
    case "harden": {
      const ward = wardsOf(combat, side).find(({ name }) => name === action.ward);
      if (ward?.roll === undefined) return false;
      if (combat.mode === "fight") return combat[side === "attacker" ? "defenseDice" : "attackDice"].some((die) => die.isSuccess);
      return resolvePoweredShot(combat, false).attackDice.some(
        (die) => die.isSuccess && !die.cancelledBy && (die.isCrit ? combat.dmgCrit : combat.dmgNormal) >= ward.from,
      );
    }
    case "noBlocks":
      return dice.some((die) => die.isSuccess);
  }
}

/** Los dados de quien lo usa después de usarlo, y el poder apuntado en el primero. Repetir va aparte. */
export function spendPower(combat: PoweredCombat, side: CombatSide, power: StagePower, dieIds: readonly string[]): DiceDieResult[] {
  let dice = combat[DICE_OF[side]];
  const { action } = power;
  if (action.kind === "raise") {
    dice = dice.map((die) => (dieIds.includes(die.id) ? { ...die, isSuccess: true, isCrit: die.isSuccess, settled: true } : die));
  } else if (action.kind === "fix") {
    // Primero los que ya no se pueden repetir: así queda más donde elegir.
    const [kept, dropped] = dice.filter(isFail).sort((a, b) => Number(canRerollDie(a)) - Number(canRerollDie(b)));
    dice = dice.map((die) => (die === kept ? { ...die, isSuccess: true, settled: true } : die === dropped ? { ...die, settled: true } : die));
  } else if (action.kind === "sharpen") {
    const hit = Math.max(2, hitOn(combat, side) - 1);
    dice = dice.map((die) => (isFail(die) && die.value >= hit ? { ...die, isSuccess: true } : die));
  }
  return dice.map((die, i) => (i === 0 ? { ...die, powers: [...(die.powers ?? []), power.id] } : die));
}
