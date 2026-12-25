import type { CreateCombatRollInput } from "../../../lib/backend";
import { getEffectiveStats } from "../../../lib/kt24Rules";
import { withVantage, type VantageDrop } from "../../../lib/vantage";
import type { CombatSpread, OperativeState, OperativeTemplate, WeaponProfile } from "../../../types/game";

export interface Fighter {
  op: OperativeState;
  template: OperativeTemplate;
}

interface Attack {
  attacker: Fighter;
  defender: Fighter;
  weapon: WeaponProfile;
  physical: boolean;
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

const hitOf = ({ op, template }: Fighter, weapon: WeaponProfile): number =>
  weapon.hit + getEffectiveStats(template, op).hitModifier;

/** Se busca por su texto y no por el nombre: hay armas y habilidades llamadas "escudo" que no tocan Penetración. */
const worsensPiercing = ({ template }: Fighter): boolean =>
  template.rules.some((rule) => /empeora en 1 .*Penetración/i.test(rule.description));

function base({ attacker, defender, weapon, physical }: Attack) {
  return {
    physical,
    attackerPlayerId: attacker.op.playerId,
    defenderPlayerId: defender.op.playerId,
    attackerOperativeId: attacker.op.id,
    defenderOperativeId: defender.op.id,
    weaponName: weapon.name,
    weaponRules: weapon.rules,
    grenade: weapon.grenade,
    attacks: weapon.atk,
    hitThreshold: hitOf(attacker, weapon),
    dmgNormal: weapon.dmgNormal,
    dmgCrit: weapon.dmgCrit,
  };
}

export function buildShooting({
  inCover,
  obscured,
  vantage = 0,
  spread,
  ...attack
}: Attack & { inCover: boolean; obscured: boolean; vantage?: VantageDrop; spread?: CombatSpread }): CreateCombatRollInput {
  return {
    ...base(attack),
    weaponRules: withVantage(attack.weapon.rules, vantage, attack.defender.op.orderState),
    mode: "shoot",
    saveThreshold: attack.defender.template.save,
    inCover,
    obscured,
    spread,
    stormShield: worsensPiercing(attack.defender),
  };
}

export function buildFight({
  defenderWeapon,
  ...attack
}: Attack & { defenderWeapon: WeaponProfile }): CreateCombatRollInput {
  return {
    ...base(attack),
    mode: "fight",
    saveThreshold: hitOf(attack.defender, defenderWeapon),
    reply: {
      name: defenderWeapon.name,
      attacks: defenderWeapon.atk,
      dmgNormal: defenderWeapon.dmgNormal,
      dmgCrit: defenderWeapon.dmgCrit,
      rules: defenderWeapon.rules,
    },
  };
}
