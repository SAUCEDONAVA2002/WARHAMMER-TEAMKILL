import { TOKENS, type TokenDef } from "../data/tokens";
import type { CombatRollState, OperativeState, RoomSnapshot } from "../types/game";
import { replyDamage } from "./combatStages";
import type { CombatSide } from "./fight";
import { getRemainingWounds, parseWeaponRules, retainedCrits } from "./kt24Rules";
import { combatSetup, DICE_OF, rulesOf } from "./powers";
import { isReadyCarrier, tokenEntry, tokensFor, type TokenChange } from "./tokens";

type Table = Pick<RoomSnapshot, "players" | "operatives" | "room">;

/** Lo que un lado le hizo al otro. */
interface Blows {
  damage: number;
  /** Con dados de verdad la app no sabe si hubo críticos. */
  critHurt: boolean | null;
  critKept: boolean | null;
}

function shotCritHurt({ attackDice, dmgCrit, weaponRules }: CombatRollState): boolean {
  if (parseWeaponRules(weaponRules).devastating > 0 && retainedCrits(attackDice) > 0) return true;
  return attackDice.some(
    (die) => die.isSuccess && die.isCrit && !die.cancelledBy && dmgCrit > (die.wards ?? []).reduce((sum, { by }) => sum + by, 0),
  );
}

function meleeCritHurt(combat: CombatRollState, side: CombatSide): boolean {
  const crits = new Set(combat[DICE_OF[side]].filter((die) => die.isCrit).map(({ id }) => id));
  return (combat.meleePairs ?? []).some(
    (step) => step.actor === side && (step.action === "strike" || step.action === "devastate") && step.damageDealt > 0 && crits.has(step.dieId),
  );
}

function blowsOf(combat: CombatRollState, side: CombatSide): Blows {
  const damage = side === "attacker" ? combat.resolvedDamage : replyDamage(combat);
  if (combatSetup(combat).physical) return { damage, critHurt: damage > 0 ? null : false, critKept: null };
  const critHurt = combat.mode === "shoot" ? side === "attacker" && shotCritHurt(combat) : meleeCritHurt(combat, side);
  return { damage, critHurt: damage > 0 && critHurt, critKept: retainedCrits(combat[DICE_OF[side]]) > 0 };
}

/** Si la regla la pone; null si depende de un crítico que la app no vio. */
function earns({ gain }: TokenDef, by: OperativeState, side: CombatSide, weapon: { name: string; rules: string[] }, blows: Blows): boolean | null {
  if (!gain || (!gain.rule && !gain.weapon && !gain.onlyFor && !gain.acting)) return false;
  if (gain.acting && side !== "attacker") return false;
  if (gain.onlyFor && !gain.onlyFor.includes(by.templateId)) return false;
  if (gain.weapon && !gain.weapon.test(weapon.name)) return false;
  const { rule } = gain;
  if (rule && !weapon.rules.some((item) => rule.test(item))) return false;
  if (gain.on === "alive") return true;
  if (gain.on === "damage") return blows.damage > 0;
  return gain.on === "crit" ? blows.critHurt : blows.critKept;
}

export interface CombatTokens {
  changes: TokenChange[];
  /** Con dados de verdad: las que se ganan solo si hubo un crítico. Las confirma su dueño. */
  unsure: TokenChange[];
}

/** Fichas que pone una tirada al resolverse. `table` es la sala antes de aplicar el daño. */
export function combatTokens(combat: CombatRollState, { players, operatives, room }: Table): CombatTokens {
  const found: CombatTokens = { changes: [], unsure: [] };
  for (const side of ["attacker", "defender"] as const) {
    if (combat.mode === "shoot" && side === "defender") continue;
    const [byId, onId] =
      side === "attacker"
        ? [combat.attackerOperativeId, combat.defenderOperativeId]
        : [combat.defenderOperativeId, combat.attackerOperativeId];
    const by = operatives.find(({ id }) => id === byId);
    const carrier = operatives.find(({ id }) => id === onId);
    const owner = players.find(({ id }) => id === by?.playerId);
    if (!by || !carrier || !owner) continue;
    const blows = blowsOf(combat, side);
    if (getRemainingWounds(carrier.maxWounds, carrier.damage) <= blows.damage) continue;
    const weapon = {
      name: side === "attacker" ? combat.weaponName : (combatSetup(combat).reply?.name ?? ""),
      rules: rulesOf(combat, side),
    };
    for (const def of tokensFor(owner, carrier)) {
      const earned = earns(def, by, side, weapon, blows);
      if (earned === false) continue;
      const change = {
        def,
        ownerId: owner.id,
        carrier,
        actorId: owner.id,
        by: 1,
        ready: side === "attacker" && isReadyCarrier(carrier, room),
        combatId: combat.id,
      };
      (earned ? found.changes : found.unsure).push(change);
    }
  }
  return found;
}

export const combatTokenEntries = (combat: CombatRollState, table: Table) => combatTokens(combat, table).changes.map(tokenEntry);
