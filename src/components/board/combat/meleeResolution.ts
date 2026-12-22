import {
  getRemainingWounds,
  isWounded,
  resolveMeleeCombat,
  type MeleeCombatResolution,
} from "../../../lib/kt24Rules";
import type { CombatRollState, OperativeState, OperativeTemplate } from "../../../types/game";

interface MeleeSide {
  op: OperativeState | undefined;
  template: OperativeTemplate | undefined;
}

const UNKNOWN_WOUNDS = 10;

function condition(op: OperativeState | undefined) {
  return {
    wounded: op ? isWounded(op.maxWounds, op.damage) : false,
    woundsRemaining: op ? getRemainingWounds(op.maxWounds, op.damage) : UNKNOWN_WOUNDS,
  };
}

/** El servidor solo guarda los dados; cada teléfono deduce de ellos la misma secuencia de golpes. */
export function resolveMeleeFromDice(
  combat: CombatRollState,
  attacker: MeleeSide,
  defender: MeleeSide,
): MeleeCombatResolution {
  const defenderWeapon =
    defender.template?.weapons.find((w) => w.kind === "melee") ??
    attacker.template?.weapons.find((w) => w.kind === "melee");

  return resolveMeleeCombat({
    seed: combat.seed,
    attacker: {
      atk: Math.max(1, combat.attackDice.length),
      hit: combat.hitThreshold,
      dmgNormal: combat.dmgNormal,
      dmgCrit: combat.dmgCrit,
      rules: combat.weaponRules,
      ...condition(attacker.op),
    },
    defender: {
      atk: Math.max(1, combat.defenseDice.length),
      hit: combat.saveThreshold,
      dmgNormal: defenderWeapon?.dmgNormal ?? 3,
      dmgCrit: defenderWeapon?.dmgCrit ?? 4,
      rules: defenderWeapon?.rules ?? [],
      ...condition(defender.op),
    },
    attackRollsOverride: combat.attackDice.map((d) => d.value),
    defenseRollsOverride: combat.defenseDice.map((d) => d.value),
  });
}

export function replyDamage(combat: CombatRollState): number {
  if (combat.mode !== "fight") return 0;
  return (combat.meleePairs ?? [])
    .filter((step) => step.actor === "defender" && step.action === "strike")
    .reduce((sum, step) => sum + step.damageDealt, 0);
}
