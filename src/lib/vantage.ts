import type { OperativeState } from "../types/game";
import { parseWeaponRules } from "./kt24Rules";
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
