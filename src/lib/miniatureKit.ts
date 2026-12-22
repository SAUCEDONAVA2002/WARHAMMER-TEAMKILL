import type { OperativeTemplate } from "../types/game";

/** Orden de las ranuras de color que llevan pintadas los vértices de los GLB. */
export const PAINT_SLOTS = [
  "armor",
  "armor2",
  "trim",
  "metal",
  "cloth",
  "cloth2",
  "leather",
  "skin",
  "hair",
  "bone",
  "glow",
] as const;

export type PaintSlot = (typeof PAINT_SLOTS)[number];
export type MiniaturePalette = Record<PaintSlot, string>;

export interface KitPiece {
  /** Ruta dentro de public/models, sin extensión. */
  file: string;
  /** Mallas que se usan del archivo. Sin lista se usan todas. */
  parts?: string[];
  /** Anclaje de la pieza padre donde se coloca. */
  anchor?: string;
  /** Índice de la pieza padre dentro del kit. Por defecto, el cuerpo. */
  parent?: number;
  scale?: number;
  yawDeg?: number;
}

export interface MiniatureKit {
  pieces: KitPiece[];
  colors: MiniaturePalette;
  scale: number;
}

export function modelUrl(file: string): string {
  return `/models/${file}.glb`;
}

export function getMiniatureKit(operative: OperativeTemplate): MiniatureKit {
  void operative;
  return {
    pieces: [
      { file: "cuerpos/marine", parts: ["cuerpo", "hombreras", "mochila", "cabeza_casco", "brazo_d_rifle", "brazo_i_rifle"] },
      { file: "equipo/bolter", anchor: "mano_d_rifle" },
    ],
    colors: { armor: "#2456b8", armor2: "#1b2a4a", trim: "#c79a3c", metal: "#5c6168", cloth: "#d8c79c", cloth2: "#6b1f1f", leather: "#4a2f1f", skin: "#c98f6b", hair: "#3a2618", bone: "#d9cda8", glow: "#5ad8ff" },
    scale: 1,
  };
}
