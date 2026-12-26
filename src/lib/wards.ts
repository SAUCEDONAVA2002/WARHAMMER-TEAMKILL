import type { DamageWard, WardHit } from "../types/game";
import { seededRollD6 } from "./kt24Rules";

/** Un dado que va a hacer daño a quien lleva las defensas. */
export interface Blow {
  damage: number;
  isCrit: boolean;
  /** Daño Normal del arma, por si el crítico pasa a hacer ese. */
  normal: number;
}

function cutOf({ by, floor = 0 }: DamageWard, { damage, isCrit, normal }: Blow): number {
  const cut = by === "all" ? damage : by === "half" ? Math.floor(damage / 2) : by === "normal" ? (isCrit ? damage - normal : 0) : by;
  return Math.max(0, Math.min(cut, damage - floor));
}

/** Pasa el daño por cada defensa, en orden. `roll` da el D6 de las que tiran. */
export function softenBlow(
  blow: Blow,
  wards: readonly DamageWard[],
  spent: ReadonlySet<string>,
  roll: (ward: DamageWard) => number,
): { damage: number; hits: WardHit[] } {
  let left = blow;
  const hits: WardHit[] = [];
  for (const ward of wards) {
    if (left.damage < ward.from || left.damage > (ward.to ?? Infinity) || (left.isCrit && !ward.crits) || (ward.once && spent.has(ward.name))) continue;
    const cut = cutOf(ward, left);
    if (cut === 0) continue;
    if (ward.roll === undefined) hits.push({ name: ward.name, by: cut });
    else {
      const die = roll(ward);
      hits.push({ name: ward.name, by: die >= ward.roll ? cut : 0, roll: die });
    }
    left = { ...left, damage: left.damage - hits[hits.length - 1].by, isCrit: left.isCrit && ward.by !== "normal" };
  }
  return { damage: left.damage, hits };
}

/** El D6 de esa defensa contra ese dado. Sale de la semilla: repasar la tirada da lo mismo. */
export const wardRoll = (seed: string, dieId: string, { name }: DamageWard): number =>
  seededRollD6(`${seed}:ward:${dieId}:${name}`, 1)[0];

const noRoll = (): number => 0;

/** El daño seguro: sin contar las defensas que tiran un dado. */
export const sureDamage = (blow: Blow, wards: readonly DamageWard[], spent: ReadonlySet<string> = new Set()): number =>
  softenBlow(blow, wards, spent, noRoll).damage;

/** Las que solo valen una vez y ya frenaron algo. */
export const spentWards = (hits: readonly WardHit[]): Set<string> => new Set(hits.filter(({ by }) => by > 0).map(({ name }) => name));

export const wardText = ({ name, by, roll }: WardHit): string =>
  `${name}${roll === undefined ? "" : `, sale ${roll}`}: ${by > 0 ? `${by} de daño menos` : "sin efecto"}`;
