import type { OperativeTemplate } from "../types/game";

type Base = Pick<OperativeTemplate, "baseMm" | "baseOval" | "baseNote">;

/** Largo y ancho de la peana en mm; iguales si es redonda. */
export const baseSides = ({ baseMm, baseOval }: Base): [long: number, wide: number] => baseOval ?? [baseMm, baseMm];

export function baseLabel(base: Base): string {
  const [long, wide] = baseSides(base);
  const size = long === wide ? `${long} mm` : `${long} × ${wide} mm, ovalada`;
  return base.baseNote ? `${size} (${base.baseNote})` : size;
}
