import { TOKEN_BY_ID, TOKENS, type TokenDef } from "../data/tokens";
import type { CombatRollState, OperativeState, PlayerRecord, RoomSnapshot } from "../types/game";
import { replyDamage } from "./combatStages";
import type { CombatSide } from "./fight";
import { getRemainingWounds, isWounded, parseWeaponRules, retainedCrits } from "./kt24Rules";
import { combatSetup, DICE_OF, rulesOf, usedPowers } from "./powers";
import { canCarry, isReadyCarrier, isUndying, ownerCanUse, tokenEntry, type TokenChange } from "./tokens";

type Table = Pick<RoomSnapshot, "players" | "operatives" | "room" | "loadouts">;

/** Lo que un lado le hizo al otro. */
interface Blows {
  damage: number;
  /** Dados que hicieron daño. */
  strikes: number;
  /** Lo que se puede ignorar de una vez sin contar los críticos: el disparo entero o el mayor golpe. */
  soakable: number;
  /** Con dados de verdad la app no sabe si hubo críticos. */
  critHurt: boolean | null;
  critKept: boolean | null;
}

interface Fighter {
  op: OperativeState;
  owner: Pick<PlayerRecord, "id" | "factionId">;
  weapon: { name: string; rules: string[] };
  blows: Blows;
}

export interface TokenQuestion extends TokenChange {
  ask: string;
}

export interface CombatTokens {
  changes: TokenChange[];
  /** Las que dependen de algo que la app no vio. Las confirma su dueño. */
  unsure: TokenQuestion[];
}

const NO_BLOWS: Blows = { damage: 0, strikes: 0, soakable: 0, critHurt: false, critKept: false };

function shotBlows(combat: CombatRollState): Pick<Blows, "strikes" | "soakable"> & { crit: boolean } {
  const { attackDice, dmgNormal, dmgCrit, weaponRules } = combat;
  const left = (die: (typeof attackDice)[number]) =>
    (die.isCrit ? dmgCrit : dmgNormal) - (die.wards ?? []).reduce((sum, { by }) => sum + by, 0);
  const hits = attackDice.filter((die) => die.isSuccess && !die.cancelledBy && left(die) > 0);
  return {
    strikes: hits.length,
    soakable: hits.filter((die) => !die.isCrit).reduce((sum, die) => sum + left(die), 0),
    crit: hits.some((die) => die.isCrit) || (parseWeaponRules(weaponRules).devastating > 0 && retainedCrits(attackDice) > 0),
  };
}

function meleeBlows(combat: CombatRollState, side: CombatSide): Pick<Blows, "strikes" | "soakable"> & { crit: boolean } {
  const crits = new Set(combat[DICE_OF[side]].filter((die) => die.isCrit).map(({ id }) => id));
  const steps = (combat.meleePairs ?? []).filter(
    (step) => step.actor === side && (step.action === "strike" || step.action === "devastate") && step.damageDealt > 0,
  );
  return {
    strikes: steps.filter(({ action }) => action === "strike").length,
    soakable: Math.max(0, ...steps.filter(({ dieId }) => !crits.has(dieId)).map(({ damageDealt }) => damageDealt)),
    crit: steps.some(({ dieId }) => crits.has(dieId)),
  };
}

/** Lo que un lado le hizo al otro en esa tirada. */
export function blowsOf(combat: CombatRollState, side: CombatSide): Blows {
  if (combat.mode === "shoot" && side === "defender") return NO_BLOWS;
  const damage = side === "attacker" ? combat.resolvedDamage : replyDamage(combat);
  if (combatSetup(combat).physical) {
    return { damage, strikes: damage > 0 ? 1 : 0, soakable: damage, critHurt: damage > 0 ? null : false, critKept: null };
  }
  const { crit, ...blows } = combat.mode === "shoot" ? shotBlows(combat) : meleeBlows(combat, side);
  return { damage, ...blows, critHurt: damage > 0 && crit, critKept: retainedCrits(combat[DICE_OF[side]]) > 0 };
}

/** Las que llevaba antes de esta tirada. */
const heldBefore = (op: OperativeState, id: string, ownerId: string, combatId: string): number =>
  (op.tokens ?? [])
    .filter((token) => token.id === id && token.playerId === ownerId)
    .reduce((sum, token) => sum + token.count - (token.combatId === combatId ? 1 : 0), 0);

const stops = (dice: CombatRollState["attackDice"], steps: CombatRollState["meleePairs"], ward: string): boolean =>
  [...dice, ...(steps ?? [])].some((hit) => hit.wards?.some(({ name, by }) => name === ward && by > 0));

const falls = ({ op }: Fighter, { blows }: Fighter): boolean =>
  !isUndying(op) && getRemainingWounds(op.maxWounds, op.damage) <= blows.damage;

/** Fichas que pone o gasta una tirada al resolverse. `table` es la sala antes de aplicar el daño. */
export function combatTokens(combat: CombatRollState, { players, operatives, room, loadouts }: Table): CombatTokens {
  const found: CombatTokens = { changes: [], unsure: [] };
  const fighterOf = (side: CombatSide): Fighter | null => {
    const id = side === "attacker" ? combat.attackerOperativeId : combat.defenderOperativeId;
    const op = operatives.find((item) => item.id === id);
    const owner = players.find((player) => player.id === op?.playerId);
    const name = side === "attacker" ? combat.weaponName : (combatSetup(combat).reply?.name ?? "");
    return op && owner ? { op, owner, weapon: { name, rules: rulesOf(combat, side) }, blows: blowsOf(combat, side) } : null;
  };
  const attacker = fighterOf("attacker");
  const defender = fighterOf("defender");
  if (!attacker || !defender) return found;

  const secondary = (combatSetup(combat).spread?.doneIds.length ?? 1) > 1;
  const melee = combat.mode === "fight";

  for (const side of ["attacker", "defender"] as const) {
    const [me, foe] = side === "attacker" ? [attacker, defender] : [defender, attacker];
    const enemies = me.owner.id !== foe.owner.id;
    const before = (fighter: Fighter, def: TokenDef) => heldBefore(fighter.op, def.id, me.owner.id, combat.id);

    const change = (def: TokenDef, carrier: Fighter, by: number, ask?: string) => {
      const entry: TokenChange = {
        def,
        ownerId: me.owner.id,
        carrier: carrier.op,
        actorId: me.owner.id,
        by,
        ready: def.undying ? !carrier.op.activated : carrier === defender && isReadyCarrier(carrier.op, room),
        combatId: combat.id,
      };
      if (ask) found.unsure.push({ ...entry, ask });
      else found.changes.push(entry);
    };

    /** Cuántas gana, y sobre quién; null si depende de un crítico que la app no vio. */
    const gained = ({ gain }: TokenDef): { carrier: Fighter; by: number | null } => {
      const none = { carrier: foe, by: 0 };
      if (!gain) return none;
      if (gain.acting && side !== "attacker") return none;
      if (gain.onlyFor && !gain.onlyFor.includes(me.op.templateId)) return none;
      if (gain.weapon && !gain.weapon.test(me.weapon.name)) return none;
      const { rule, victim } = gain;
      if (rule && !me.weapon.rules.some((item) => rule.test(item))) return none;
      if (gain.gear && !loadouts?.revealed?.[me.owner.id]?.equipment.includes(gain.gear)) return none;
      const shot = melee || side === "attacker";
      const kills = enemies && falls(foe, me);
      const when = (happens: boolean | null) => (happens === null ? null : Number(happens));
      switch (gain.on) {
        case "damage":
          return { carrier: foe, by: when(me.blows.damage > 0) };
        case "crit":
          return { carrier: foe, by: when(me.blows.critHurt) };
        case "retained":
          return { carrier: foe, by: when(me.blows.critKept) };
        case "alive":
          return { carrier: foe, by: when(shot) };
        case "killer":
          return { carrier: foe, by: when(enemies && falls(me, foe)) };
        case "kill":
          return {
            carrier: me,
            by: when(kills && foe.op.maxWounds >= (gain.minWounds ?? 0) && (!victim || heldBefore(foe.op, victim, me.owner.id, combat.id) > 0)),
          };
        case "pain": {
          const { maxWounds, damage } = foe.op;
          const hurts = enemies && !isWounded(maxWounds, damage) && isWounded(maxWounds, damage + me.blows.damage);
          return { carrier: me, by: side !== "attacker" ? 0 : kills ? (maxWounds >= 12 ? 2 : 1) : when(hurts) };
        }
        case "fray":
          return { carrier: me, by: 1 };
        case "dying":
          return { carrier: me, by: when(falls(me, foe)) };
        case "ward":
          return { carrier: me, by: when(stops(combat[DICE_OF[side === "attacker" ? "defender" : "attacker"]], combat.meleePairs, gain.ward ?? "")) };
      }
    };

    const questionOf = ({ name, gain }: TokenDef, carrier: Fighter, by: number | null): string | undefined => {
      if (by === null) {
        const did = gain?.on === "crit" ? "¿Algún crítico le hizo daño a" : "¿Retuviste algún crítico al atacar a";
        return `${did} ${carrier.op.customName}? Entonces gana ${name}.`;
      }
      if (gain?.ask && (gain.ask.when === "always" || !melee)) return gain.ask.text;
      return gain?.on === "pain" && secondary ? `¿${carrier.op.customName} no había ganado ${name} en esta acción?` : undefined;
    };

    for (const def of TOKENS) {
      if (!ownerCanUse(def, me.owner.factionId)) continue;
      const { carrier, by } = gained(def);
      const rival = carrier === me ? foe : me;
      const full = before(carrier, def) >= (def.max ?? 1) && !def.ends;
      const elsewhere = def.gain?.ask && def.single && operatives.some((op) => heldBefore(op, def.id, me.owner.id, combat.id) > 0);
      const survives = def.undying || !falls(carrier, rival);
      if (by !== 0 && !full && !elsewhere && survives && canCarry(def, me.owner.id, carrier.op)) {
        change(def, carrier, by ?? 1, questionOf(def, carrier, by));
      }
      lose(def);
    }

    function lose(def: TokenDef): void {
      const { loss, name } = def;
      const holds = (fighter: Fighter) => canCarry(def, me.owner.id, fighter.op) && before(fighter, def) > 0;
      if (def.undying && holds(me) && foe.blows.damage > 0) {
        const left = melee && combat[DICE_OF[side === "attacker" ? "defender" : "attacker"]].filter((die) => die.isSuccess && !die.cancelledBy).length > foe.blows.strikes;
        const dies = foe.blows.critHurt || foe.blows.strikes > 1;
        if (dies) change(def, me, -1);
        else if (foe.blows.critHurt === null || left) {
          change(def, me, -1, `¿${me.op.customName} recibió un crítico, o dos golpes? Entonces pierde ${name} y cae.`);
        }
      }
      if (!loss) return;
      if (loss.power && usedPowers(combat, side).some(({ id }) => id === loss.power)) {
        const carrier = def.on === "friend" ? me : foe;
        const dice = combat[DICE_OF[side]].filter(({ rerollPower }) => rerollPower === loss.power).length;
        if (holds(carrier)) change(def, carrier, -Math.min(before(carrier, def), Math.max(1, dice)));
      }
      if (loss.ward && holds(me) && stops(combat[DICE_OF[side === "attacker" ? "defender" : "attacker"]], combat.meleePairs, loss.ward)) change(def, me, -1);
      const { rule, weapon } = loss;
      if (rule && holds(foe) && me.weapon.rules.some((item) => rule.test(item))) change(def, foe, -1);
      if (weapon && side === "attacker" && weapon.test(me.weapon.name) && holds(me)) {
        const { blast, torrent } = parseWeaponRules(me.weapon.rules);
        change(def, me, -1, blast + torrent > 0 ? `¿${me.op.customName} ya resolvió el disparo contra todos sus blancos? Entonces pierde ${name}.` : undefined);
      }
    }
  }
  return found;
}

export interface Soak {
  def: TokenDef;
  /** Lo que recibió, y lo más que puede ignorar. */
  damage: number;
  most: number;
}

/** Ficha con la que ese lado puede ignorar parte de lo que acaba de recibir. Vale solo si ya la llevaba. */
export function soakFor(combat: CombatRollState, side: CombatSide, op: OperativeState): Soak | null {
  const { damage, soakable } = blowsOf(combat, side === "attacker" ? "defender" : "attacker");
  const token = op.tokens?.find((item) => TOKEN_BY_ID.get(item.id)?.soaks && item.playerId === op.playerId && item.combatId !== combat.id);
  const def = token && TOKEN_BY_ID.get(token.id);
  return def && soakable > 0 ? { def, damage, most: soakable } : null;
}

export const combatTokenEntries = (combat: CombatRollState, table: Table) => combatTokens(combat, table).changes.map(tokenEntry);
