import type { ResolvedEffects } from "../../../lib/autoEffects";
import type { CreateCombatRollInput } from "../../../lib/backend";
import { hitOf } from "../../../lib/effectDraft";
import { getEffectiveStats } from "../../../lib/kt24Rules";
import { hasVantageCover, withVantage, type CoverTerrain, type VantageDrop } from "../../../lib/vantage";
import type { CombatSetup, CombatSpread, OperativeState, OperativeTemplate, WeaponProfile } from "../../../types/game";

export interface Fighter {
  op: OperativeState;
  template: OperativeTemplate;
}

interface Attack {
  attacker: Fighter;
  defender: Fighter;
  weapon: WeaponProfile;
  physical: boolean;
  /** Ardides, tácticas, equipo y reglas propias que la app aplica a los dos lados. */
  resolved?: ResolvedEffects;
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

const sheetHit = ({ op, template }: Fighter, weapon: WeaponProfile): number =>
  weapon.hit + getEffectiveStats(template, op).hitModifier;

/** Se busca por su texto y no por el nombre: hay armas y habilidades llamadas "escudo" que no tocan Penetración. */
const worsensPiercing = ({ template }: Fighter): boolean =>
  template.rules.some((rule) => /empeora en 1 .*Penetración/i.test(rule.description));

function effectsOf(resolved: ResolvedEffects | undefined): CombatSetup["effects"] {
  if (!resolved) return undefined;
  const { attacker, defender } = resolved;
  const effects = {
    ...(Object.keys(attacker.effects).length > 0 ? { attacker: attacker.effects } : {}),
    ...(Object.keys(defender.effects).length > 0 ? { defender: defender.effects } : {}),
  };
  return Object.keys(effects).length > 0 ? effects : undefined;
}

function base({ attacker, defender, weapon: sheet, physical, resolved }: Attack) {
  const weapon = resolved?.attacker.weapon ?? sheet;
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
    hitThreshold: resolved ? hitOf(resolved.attacker) : sheetHit(attacker, weapon),
    dmgNormal: weapon.dmgNormal,
    dmgCrit: weapon.dmgCrit,
    effects: effectsOf(resolved),
  };
}

export function buildShooting({
  inCover,
  obscured,
  vantage = 0,
  coverTerrain = null,
  vantageCover,
  spread,
  ...attack
}: Attack & {
  inCover: boolean;
  obscured: boolean;
  vantage?: VantageDrop;
  coverTerrain?: CoverTerrain | null;
  /** Solo en los blancos secundarios de Área: heredan la del principal. */
  vantageCover?: boolean;
  spread?: CombatSpread;
}): CreateCombatRollInput {
  const { resolved } = attack;
  const rules = (resolved?.attacker.weapon ?? attack.weapon).rules;
  return {
    ...base(attack),
    weaponRules: withVantage(rules, vantage, attack.defender.op.orderState),
    mode: "shoot",
    saveThreshold: resolved?.defender.save ?? attack.defender.template.save,
    inCover,
    obscured: resolved?.obscured ?? obscured,
    vantageCover:
      vantageCover ?? hasVantageCover(attack.defender.op.orderState, inCover, rules, vantage, coverTerrain),
    spread,
    stormShield: worsensPiercing(attack.defender) || Boolean(resolved?.softerPiercing),
  };
}

export function buildFight({
  defenderWeapon: sheet,
  ...attack
}: Attack & { defenderWeapon: WeaponProfile }): CreateCombatRollInput {
  const { resolved } = attack;
  const defenderWeapon = resolved?.defender.weapon ?? sheet;
  return {
    ...base(attack),
    mode: "fight",
    saveThreshold: resolved ? hitOf(resolved.defender) : sheetHit(attack.defender, defenderWeapon),
    reply: {
      name: defenderWeapon.name,
      attacks: defenderWeapon.atk,
      dmgNormal: defenderWeapon.dmgNormal,
      dmgCrit: defenderWeapon.dmgCrit,
      rules: defenderWeapon.rules,
    },
  };
}
