import type { DiceDieResult, OperativeState } from "../types/game";
import {
  coverDice,
  defenseCount,
  parseWeaponRules,
  readDie,
  resolveShot,
  retainedCrits,
  type ParsedWeaponRules,
  type VantageCover,
} from "./kt24Rules";
import { validTarget } from "./officialRules";

/**
 * Pulgadas que el objetivo queda por debajo de quien dispara desde Vantage; 0 si no aplica.
 * El texto de la regla sale de Wahapedia (comunidad); el Core Rules Update Log oficial confirma
 * la salvación mejorada, que Buscar ligera puede anularla y que el Área la hereda.
 */
export type VantageDrop = 0 | 2 | 4;
type Order = OperativeState["orderState"];

const MAX_ACCURATE = 2;

const accurateFrom = (drop: VantageDrop, order: Order): number => (order === "engage" ? drop / 2 : 0);

/** Dos fuentes de Preciso cuentan como un solo Preciso 2. */
export function withVantage(rules: string[], drop: VantageDrop, order: Order): string[] {
  const gained = accurateFrom(drop, order);
  const own = parseWeaponRules(rules).accurate;
  if (gained === 0 || own >= MAX_ACCURATE) return rules;
  const others = rules.filter((rule) => parseWeaponRules([rule]).accurate === 0);
  return [...others, `Preciso ${own > 0 ? MAX_ACCURATE : gained}`];
}

/** Desde Vantage solo el terreno ligero deja de ocultar, y la app no sabe cuál es el de la mesa. */
export type CoverTerrain = "light" | "heavy";

export const needsCoverTerrain = (order: Order, inCover: boolean, rules: string[], drop: VantageDrop): boolean =>
  !validTarget(order, inCover) && drop > 0 && parseWeaponRules(rules).seek !== "full";

/** Con el terreno sin contestar se sigue tratando como oculto. */
export function isHiddenInCover(
  order: Order,
  inCover: boolean,
  rules: string[],
  drop: VantageDrop,
  terrain: CoverTerrain | null = null,
): boolean {
  if (validTarget(order, inCover)) return false;
  const { seek } = parseWeaponRules(rules);
  if (drop === 0) return !seek;
  return seek !== "full" && terrain !== "light" && (seek !== "light" || terrain === "heavy");
}

/** Salvación mejorada: el objetivo Oculto que solo se puede elegir gracias a Vantage. Buscar la anula. */
export function hasVantageCover(
  order: Order,
  inCover: boolean,
  rules: string[],
  drop: VantageDrop,
  terrain: CoverTerrain | null,
): boolean {
  const { seek, saturate } = parseWeaponRules(rules);
  return !validTarget(order, inCover) && drop > 0 && terrain === "light" && !seek && !saturate;
}

/**
 * La mejora que más protege al defensor con los dados de ataque ya retenidos: la de menor daño
 * esperado, sin contar más heridas de las que le quedan.
 */
export function bestVantageCover(options: {
  attackDice: DiceDieResult[];
  parsed: ParsedWeaponRules;
  save: number;
  stormShield: boolean;
  dmgNormal: number;
  dmgCrit: number;
  woundsRemaining: number;
}): VantageCover {
  const { attackDice, parsed, save, stormShield, dmgNormal, dmgCrit, woundsRemaining } = options;
  const count = defenseCount(parsed, retainedCrits(attackDice) > 0, stormShield);
  const expected = (improved: VantageCover): number => {
    let pools = [coverDice(save, improved).slice(0, count)];
    for (let i = pools[0].length; i < count; i++) {
      pools = pools.flatMap((pool) =>
        [1, 2, 3, 4, 5, 6].map((value) => [
          ...pool,
          { id: `def-${i}`, value, ...readDie(value, save, 6), cancelledBy: null },
        ]),
      );
    }
    const total = pools.reduce((sum, defenseDice) => {
      const shot = resolveShot({ attackDice, defenseDice, parsed, dmgNormal, dmgCrit });
      return sum + Math.min(shot.resolvedDamage, woundsRemaining);
    }, 0);
    return total / pools.length;
  };
  return expected("extra") < expected("crit") ? "extra" : "crit";
}
