import type { OperativeState } from "../types/game";
import { parseWeaponRules } from "./kt24Rules";
import { validTarget } from "./officialRules";

/**
 * Pulgadas que el objetivo queda por debajo de quien dispara desde Vantage; 0 si no aplica.
 * La regla sale de Wahapedia (comunidad), sin cotejar con el libro.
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

/** Buscador y Vantage impiden que un agente Oculto use la cobertura para no ser elegido. */
export const isHiddenInCover = (order: Order, inCover: boolean, rules: string[], drop: VantageDrop): boolean =>
  !validTarget(order, inCover) && drop === 0 && !parseWeaponRules(rules).seek;
