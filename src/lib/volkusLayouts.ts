import type { VolkusKind } from "./volkus";

type LayoutPiece = readonly [kind: VolkusKind, frame: number, quarterTurns: number, cx: number, cy: number];

/** Cada pieza se mide en el marco del jugador `frame`. Con 4 va una caja: la otra la repite girada 180°. */
export interface VolkusLayout {
  objective: readonly [x: number, y: number];
  pieces: readonly LayoutPiece[];
}

/**
 * Halladas con una búsqueda larga fuera de la app y medidas con `evaluateMap` y `openShare`.
 * Con 2 y con 4 ninguna zona ve a otra y la mayor diferencia entre jugadores es de 20 % o menos. Con 3 aún no
 * hay ninguna que cumpla: quedan abiertas menos de 1 % de las líneas y la diferencia llega a 37 %.
 */
export const VOLKUS_LAYOUTS: Readonly<Record<2 | 3 | 4, readonly VolkusLayout[]>> = {
  2: [
    {
      objective: [-8, -1],
      pieces: [
        ["strongholdB", 1, 0, 7, -5],
        ["strongholdA", 0, 1, 8, -5],
        ["largeRuinD", 0, 2, -0.125, -4.125],
        ["largeRuinC", 1, 2, -2.75, -4.875],
        ["smallRuinE", 1, 2, -8.25, -8.625],
        ["smallRuinF", 0, 0, -5.625, -9.25],
        ["heavyRubbleG", 0, 0, -3.5, -2.5],
        ["heavyRubbleH", 1, 2, -1.625, -9.5],
        ["lightRubbleK", 0, 2, -8, -3.625],
        ["lightRubbleJ", 1, 3, -10.625, -2.75],
        ["lightRubbleI", 0, 0, 1.25, -9],
      ],
    },
    {
      objective: [-7, -5],
      pieces: [
        ["strongholdB", 0, 0, 7, -4],
        ["strongholdA", 1, 1, 8, -4],
        ["largeRuinD", 0, 2, -2.125, -4.125],
        ["largeRuinC", 1, 2, -0.75, -4.875],
        ["smallRuinF", 1, 2, -0.625, -10.25],
        ["smallRuinE", 0, 0, -1.25, -9.625],
        ["heavyRubbleG", 0, 0, -4.5, -2.5],
        ["heavyRubbleH", 1, 3, -7.5, -8.625],
        ["lightRubbleK", 0, 1, 7.375, -4],
        ["lightRubbleJ", 1, 0, 5.25, -10.625],
        ["lightRubbleI", 0, 3, -10, -4.25],
      ],
    },
    {
      objective: [-7, -3],
      pieces: [
        ["strongholdB", 0, 0, 7, -5],
        ["strongholdA", 1, 1, 8, -7],
        ["largeRuinD", 1, 0, -0.125, -6.125],
        ["largeRuinC", 0, 2, -2.75, -6.875],
        ["smallRuinF", 1, 2, 5.375, -0.25],
        ["smallRuinE", 1, 0, -8.25, -9.625],
        ["heavyRubbleH", 1, 0, 1.375, -9.5],
        ["heavyRubbleG", 1, 2, -3.5, -1.5],
        ["lightRubbleJ", 0, 0, 7.25, -4.625],
        ["lightRubbleK", 1, 0, -10, -3.625],
        ["lightRubbleI", 0, 0, -6.25, -8],
      ],
    },
  ],
  3: [
    {
      objective: [-5, -7],
      pieces: [
        ["strongholdA", 0, 3, -5, -6],
        ["strongholdB", 2, 2, -4, -6],
        ["largeRuinC", 0, 2, 7.25, -6.125],
        ["largeRuinD", 1, 2, -1.125, -7.875],
        ["smallRuinE", 2, 0, 4.75, -8.375],
        ["smallRuinF", 1, 2, 6.375, -7.75],
        ["heavyRubbleG", 0, 0, -11.5, -4.5],
        ["heavyRubbleH", 1, 2, -0.375, -3.5],
        ["lightRubbleI", 0, 3, 1, -3.75],
        ["lightRubbleJ", 0, 1, 2.375, -9.25],
        ["lightRubbleK", 0, 1, 5.375, -9],
      ],
    },
    {
      objective: [-5, -5],
      pieces: [
        ["strongholdA", 0, 3, -5, -6],
        ["strongholdB", 2, 2, -4, -6],
        ["largeRuinC", 0, 0, 4.25, -8.125],
        ["largeRuinD", 1, 2, -0.125, -6.875],
        ["smallRuinE", 1, 0, -7.75, -7.375],
        ["smallRuinF", 2, 2, 5.375, -9.75],
        ["heavyRubbleG", 0, 1, 5.5, -6.5],
        ["heavyRubbleH", 1, 2, 11.375, -6.5],
        ["lightRubbleI", 1, 3, -1, -4.75],
        ["lightRubbleJ", 0, 0, 1.25, -2.375],
        ["lightRubbleK", 2, 0, 11, -7.375],
      ],
    },
  ],
  4: [
    {
      objective: [-9, -6],
      pieces: [
        ["strongholdB", 0, 3, -5, -16],
        ["strongholdA", 1, 1, -4, -9],
        ["largeRuinC", 0, 2, -11.75, -0.875],
        ["largeRuinD", 0, 1, -3.125, -6.125],
        ["smallRuinE", 1, 1, -1.625, -19.25],
        ["smallRuinF", 1, 1, -14.25, -6.625],
        ["heavyRubbleH", 1, 1, -3.5, -1.625],
        ["heavyRubbleG", 1, 3, -5.5, -20.5],
        ["lightRubbleJ", 0, 2, -4.75, -14.625],
        ["lightRubbleK", 1, 1, -7.625, -16],
        ["lightRubbleI", 0, 3, -14, -3.25],
      ],
    },
  ],
};
