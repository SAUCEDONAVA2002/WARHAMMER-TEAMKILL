import {
  getEffectiveStats,
  resolveMeleeCombat,
  resolveShootingCombat,
} from "../../../lib/kt24Rules";
import type { OperativeState, OperativeTemplate, WeaponProfile } from "../../../types/game";
import type { NewCombat } from "../useBoardState";

export interface Fighter {
  op: OperativeState;
  template: OperativeTemplate;
}

interface Attack {
  attacker: Fighter;
  defender: Fighter;
  weapon: WeaponProfile;
  roomCode: string;
}

export const FALLBACK_MELEE_WEAPON: WeaponProfile = {
  id: "fallback-unarmed",
  name: "Combate improvisado",
  kind: "melee",
  atk: 3,
  hit: 4,
  dmgNormal: 2,
  dmgCrit: 3,
  rules: [],
};

export function createCombatSeed(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function buildShooting({
  attacker,
  defender,
  weapon,
  roomCode,
  inCover,
  obscured,
}: Attack & { inCover: boolean; obscured: boolean }): NewCombat {
  const seed = createCombatSeed(roomCode);
  const defenderRules = [
    ...defender.template.rules.map((r) => r.name),
    ...defender.template.weapons.flatMap((w) => [w.name, ...w.rules]),
  ];
  const result = resolveShootingCombat({
    seed,
    atk: weapon.atk,
    hit: weapon.hit,
    dmgNormal: weapon.dmgNormal,
    dmgCrit: weapon.dmgCrit,
    save: defender.template.save,
    rules: weapon.rules,
    attackerWounded: getEffectiveStats(attacker.template, attacker.op).wounded,
    inCover,
    obscured,
    defenderHasStormShield: defenderRules.some((entry) => /escudo|shield/i.test(entry)),
    defenderRules,
  });
  return {
    mode: "shoot",
    attackerPlayerId: attacker.op.playerId,
    defenderPlayerId: defender.op.playerId,
    attackerOperativeId: attacker.op.id,
    defenderOperativeId: defender.op.id,
    weaponName: weapon.name,
    weaponRules: weapon.rules,
    seed,
    hitThreshold: result.hitThreshold,
    critThreshold: result.critThreshold,
    saveThreshold: result.saveThreshold,
    dmgNormal: result.dmgNormal,
    dmgCrit: result.dmgCrit,
    piercing: result.piercingApplied,
    inCover: result.inCover,
    obscured: result.obscured,
    attackDice: result.attackDice,
    defenseDice: result.defenseDice,
    hotRoll: result.hotRoll,
    resolvedDamage: result.resolvedDamage,
    hasCriticalBanner: result.hasCriticalBanner,
    status: "defense_ready",
  };
}

export function buildFight({
  attacker,
  defender,
  weapon,
  roomCode,
  defenderWeapon,
}: Attack & { defenderWeapon: WeaponProfile }): NewCombat {
  const seed = createCombatSeed(roomCode);
  const attackerStats = getEffectiveStats(attacker.template, attacker.op);
  const defenderStats = getEffectiveStats(defender.template, defender.op);
  const result = resolveMeleeCombat({
    seed,
    attacker: {
      atk: weapon.atk,
      hit: weapon.hit,
      dmgNormal: weapon.dmgNormal,
      dmgCrit: weapon.dmgCrit,
      rules: weapon.rules,
      wounded: attackerStats.wounded,
      woundsRemaining: attackerStats.remainingWounds,
    },
    defender: {
      atk: defenderWeapon.atk,
      hit: defenderWeapon.hit,
      dmgNormal: defenderWeapon.dmgNormal,
      dmgCrit: defenderWeapon.dmgCrit,
      rules: defenderWeapon.rules,
      wounded: defenderStats.wounded,
      woundsRemaining: defenderStats.remainingWounds,
    },
  });
  return {
    mode: "fight",
    attackerPlayerId: attacker.op.playerId,
    defenderPlayerId: defender.op.playerId,
    attackerOperativeId: attacker.op.id,
    defenderOperativeId: defender.op.id,
    weaponName: weapon.name,
    weaponRules: weapon.rules,
    seed,
    hitThreshold: result.attackerHitThreshold,
    critThreshold: result.attackerCritThreshold,
    saveThreshold: result.defenderHitThreshold,
    dmgNormal: weapon.dmgNormal,
    dmgCrit: weapon.dmgCrit,
    piercing: 0,
    inCover: false,
    obscured: false,
    attackDice: result.attackDice,
    defenseDice: result.defenseDice,
    hotRoll: null,
    meleePairs: result.meleePairs,
    resolvedDamage: result.resolvedDamage,
    hasCriticalBanner: result.hasCriticalBanner,
    status: "defense_ready",
  };
}
