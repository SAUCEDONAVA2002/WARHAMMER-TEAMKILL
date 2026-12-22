import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { openOwnSurface, openSharedSurface, type DiceSurface } from "./diceSurface";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CombatRollState, DiceDieResult } from "../types/game";

export type DiceTheme = "bone" | "orange" | "green" | "purple" | "blue" | "red" | "amber";

export interface DiceThemeMeta {
  id: DiceTheme;
  label: string;
  swatchHex: string;
  accentHex: string;
}

interface DiceThemePalette extends DiceThemeMeta {
  bodyCenterHex: string;
  bodyMidHex: string;
  bodyEdgeHex: string;
  trimStrokeRgba: string;
  trimHighlightRgba: string;
  fleckDarkRgba: string;
  fleckLightRgba: string;
  pipFillHex: string;
  pipInnerShadowRgba: string;
  pipDepthGradientTopRgba: string;
  pipRimHighlightRgba: string;
  pipOutlineRgba: string;
  skullRingOuterHex: string;
  skullRingInnerHex: string;
  skullGradTopHex: string;
  skullGradMidHex: string;
  skullGradBotHex: string;
  skullOutlineHex: string;
  skullEyeGlowHex: string;
  skullTeethHex: string;
  skullCheekRgba: string;
}

const NO_INITIATIVE_PLAYERS: InitiativeDiceEntry[] = [];
const NO_DICE: DiceDieResult[] = [];

export const DICE_THEME_ORDER: readonly DiceTheme[] = [
  "bone",
  "orange",
  "green",
  "purple",
  "blue",
  "red",
  "amber",
];

const DICE_THEME_PALETTES: Record<DiceTheme, DiceThemePalette> = {
  bone: {
    id: "bone",
    label: "Hueso Warhammer",
    swatchHex: "#f3ead2",
    accentHex: "#f3ead2",
    bodyCenterHex: "#faf4e4",
    bodyMidHex: "#f3ead2",
    bodyEdgeHex: "#d6c59f",
    trimStrokeRgba: "rgba(92, 74, 52, 0.36)",
    trimHighlightRgba: "rgba(255, 252, 244, 0.48)",
    fleckDarkRgba: "rgba(85, 68, 48, 0.09)",
    fleckLightRgba: "rgba(255, 252, 240, 0.22)",
    pipFillHex: "#18130e",
    pipInnerShadowRgba: "rgba(0, 0, 0, 0.72)",
    pipDepthGradientTopRgba: "rgba(0, 0, 0, 0.44)",
    pipRimHighlightRgba: "rgba(255, 250, 238, 0.56)",
    pipOutlineRgba: "rgba(74, 58, 40, 0.55)",
    skullRingOuterHex: "#b92c32",
    skullRingInnerHex: "#c9962c",
    skullGradTopHex: "#ffd875",
    skullGradMidHex: "#d49b35",
    skullGradBotHex: "#9c262b",
    skullOutlineHex: "#18130e",
    skullEyeGlowHex: "#ff4040",
    skullTeethHex: "#ede2c9",
    skullCheekRgba: "rgba(185, 44, 50, 0.45)",
  },
  orange: {
    id: "orange",
    label: "Naranja Imperial",
    swatchHex: "#c94612",
    accentHex: "#ff8a4d",
    bodyCenterHex: "#e05b24",
    bodyMidHex: "#c94612",
    bodyEdgeHex: "#8f2c07",
    trimStrokeRgba: "rgba(52, 16, 4, 0.44)",
    trimHighlightRgba: "rgba(255, 198, 145, 0.28)",
    fleckDarkRgba: "rgba(56, 16, 4, 0.14)",
    fleckLightRgba: "rgba(255, 194, 138, 0.14)",
    pipFillHex: "#fff7e6",
    pipInnerShadowRgba: "rgba(42, 12, 3, 0.72)",
    pipDepthGradientTopRgba: "rgba(58, 18, 4, 0.34)",
    pipRimHighlightRgba: "rgba(255, 224, 180, 0.42)",
    pipOutlineRgba: "rgba(52, 15, 4, 0.8)",
    skullRingOuterHex: "#ffd875",
    skullRingInnerHex: "#fff7e6",
    skullGradTopHex: "#fff7e6",
    skullGradMidHex: "#f2cd7c",
    skullGradBotHex: "#c9922c",
    skullOutlineHex: "#2a0c03",
    skullEyeGlowHex: "#ff6e3a",
    skullTeethHex: "#fff7e6",
    skullCheekRgba: "rgba(154, 48, 12, 0.42)",
  },
  green: {
    id: "green",
    label: "Verde Táctico",
    swatchHex: "#286e34",
    accentHex: "#a3d97e",
    bodyCenterHex: "#348742",
    bodyMidHex: "#286e34",
    bodyEdgeHex: "#17451f",
    trimStrokeRgba: "rgba(8, 28, 12, 0.46)",
    trimHighlightRgba: "rgba(182, 238, 188, 0.24)",
    fleckDarkRgba: "rgba(10, 32, 14, 0.16)",
    fleckLightRgba: "rgba(180, 235, 165, 0.12)",
    pipFillHex: "#f5faef",
    pipInnerShadowRgba: "rgba(8, 28, 12, 0.74)",
    pipDepthGradientTopRgba: "rgba(10, 34, 15, 0.36)",
    pipRimHighlightRgba: "rgba(215, 248, 200, 0.38)",
    pipOutlineRgba: "rgba(9, 30, 13, 0.82)",
    skullRingOuterHex: "#e8c464",
    skullRingInnerHex: "#f5faef",
    skullGradTopHex: "#f5faef",
    skullGradMidHex: "#e6cf84",
    skullGradBotHex: "#a8832c",
    skullOutlineHex: "#0b2410",
    skullEyeGlowHex: "#ffb340",
    skullTeethHex: "#f5faef",
    skullCheekRgba: "rgba(20, 62, 28, 0.44)",
  },
  purple: {
    id: "purple",
    label: "Morado Disformidad",
    swatchHex: "#5c3391",
    accentHex: "#c99bff",
    bodyCenterHex: "#7143ad",
    bodyMidHex: "#5c3391",
    bodyEdgeHex: "#391b61",
    trimStrokeRgba: "rgba(24, 8, 44, 0.48)",
    trimHighlightRgba: "rgba(224, 198, 255, 0.26)",
    fleckDarkRgba: "rgba(22, 8, 42, 0.16)",
    fleckLightRgba: "rgba(225, 198, 255, 0.14)",
    pipFillHex: "#f8f2ff",
    pipInnerShadowRgba: "rgba(24, 8, 46, 0.74)",
    pipDepthGradientTopRgba: "rgba(30, 10, 56, 0.36)",
    pipRimHighlightRgba: "rgba(232, 210, 255, 0.38)",
    pipOutlineRgba: "rgba(24, 8, 46, 0.82)",
    skullRingOuterHex: "#f0c869",
    skullRingInnerHex: "#f8f2ff",
    skullGradTopHex: "#f8f2ff",
    skullGradMidHex: "#ebd392",
    skullGradBotHex: "#ae8230",
    skullOutlineHex: "#1c0836",
    skullEyeGlowHex: "#ff4f9a",
    skullTeethHex: "#f8f2ff",
    skullCheekRgba: "rgba(56, 22, 98, 0.45)",
  },
  blue: {
    id: "blue",
    label: "Azul Cobalto",
    swatchHex: "#2f80ed",
    accentHex: "#8fc1ff",
    bodyCenterHex: "#3f8df2",
    bodyMidHex: "#2a72d4",
    bodyEdgeHex: "#123f82",
    trimStrokeRgba: "rgba(8, 26, 62, 0.46)",
    trimHighlightRgba: "rgba(196, 222, 255, 0.26)",
    fleckDarkRgba: "rgba(8, 26, 62, 0.15)",
    fleckLightRgba: "rgba(196, 222, 255, 0.13)",
    pipFillHex: "#f3f8ff",
    pipInnerShadowRgba: "rgba(8, 26, 62, 0.74)",
    pipDepthGradientTopRgba: "rgba(8, 26, 62, 0.36)",
    pipRimHighlightRgba: "rgba(196, 222, 255, 0.4)",
    pipOutlineRgba: "rgba(8, 26, 62, 0.82)",
    skullRingOuterHex: "#f0c869",
    skullRingInnerHex: "#f3f8ff",
    skullGradTopHex: "#f3f8ff",
    skullGradMidHex: "#ebd392",
    skullGradBotHex: "#ae8230",
    skullOutlineHex: "#123f82",
    skullEyeGlowHex: "#ffb340",
    skullTeethHex: "#f3f8ff",
    skullCheekRgba: "rgba(8, 26, 62, 0.44)",
  },
  red: {
    id: "red",
    label: "Rojo Carmesí",
    swatchHex: "#b92c32",
    accentHex: "#ff8a8e",
    bodyCenterHex: "#cc3a40",
    bodyMidHex: "#ab272d",
    bodyEdgeHex: "#5f1015",
    trimStrokeRgba: "rgba(44, 6, 9, 0.46)",
    trimHighlightRgba: "rgba(255, 200, 200, 0.26)",
    fleckDarkRgba: "rgba(44, 6, 9, 0.15)",
    fleckLightRgba: "rgba(255, 200, 200, 0.13)",
    pipFillHex: "#fff4f0",
    pipInnerShadowRgba: "rgba(44, 6, 9, 0.74)",
    pipDepthGradientTopRgba: "rgba(44, 6, 9, 0.36)",
    pipRimHighlightRgba: "rgba(255, 200, 200, 0.4)",
    pipOutlineRgba: "rgba(44, 6, 9, 0.82)",
    skullRingOuterHex: "#ffd875",
    skullRingInnerHex: "#fff4f0",
    skullGradTopHex: "#fff4f0",
    skullGradMidHex: "#ebd392",
    skullGradBotHex: "#ae8230",
    skullOutlineHex: "#5f1015",
    skullEyeGlowHex: "#ffb340",
    skullTeethHex: "#fff4f0",
    skullCheekRgba: "rgba(44, 6, 9, 0.44)",
  },
  amber: {
    id: "amber",
    label: "Ámbar",
    swatchHex: "#d9822b",
    accentHex: "#ffc27a",
    bodyCenterHex: "#ee9a40",
    bodyMidHex: "#d47d26",
    bodyEdgeHex: "#85480c",
    trimStrokeRgba: "rgba(56, 28, 4, 0.46)",
    trimHighlightRgba: "rgba(255, 226, 184, 0.26)",
    fleckDarkRgba: "rgba(56, 28, 4, 0.15)",
    fleckLightRgba: "rgba(255, 226, 184, 0.13)",
    pipFillHex: "#fffaf0",
    pipInnerShadowRgba: "rgba(56, 28, 4, 0.74)",
    pipDepthGradientTopRgba: "rgba(56, 28, 4, 0.36)",
    pipRimHighlightRgba: "rgba(255, 226, 184, 0.4)",
    pipOutlineRgba: "rgba(56, 28, 4, 0.82)",
    skullRingOuterHex: "#fff1c9",
    skullRingInnerHex: "#fffaf0",
    skullGradTopHex: "#fffaf0",
    skullGradMidHex: "#ebd392",
    skullGradBotHex: "#ae8230",
    skullOutlineHex: "#85480c",
    skullEyeGlowHex: "#ff5a3a",
    skullTeethHex: "#fffaf0",
    skullCheekRgba: "rgba(56, 28, 4, 0.44)",
  },
};

export const DICE_THEMES: Readonly<Record<DiceTheme, DiceThemeMeta>> = DICE_THEME_PALETTES;

export function slotToDiceTheme(slot?: number | null): DiceTheme {
  if (typeof slot !== "number" || !Number.isFinite(slot)) return "bone";
  const idx = ((Math.max(1, Math.floor(slot)) - 1) % DICE_THEME_ORDER.length + DICE_THEME_ORDER.length) % DICE_THEME_ORDER.length;
  return DICE_THEME_ORDER[idx];
}

export function colorHexToDiceTheme(colorHex?: string | null): DiceTheme | null {
  if (!colorHex) return null;
  const cleaned = colorHex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;

  const r = Number.parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = Number.parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = Number.parseInt(cleaned.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  if (l >= 0.72 && delta < 0.35) return "bone";
  if (delta < 0.08) return "bone";

  let hue = 0;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  hue = Math.round(hue * 60);
  if (hue < 0) hue += 360;

  if (hue >= 75 && hue <= 165) return "green";
  if (hue >= 245 && hue <= 320) return "purple";
  if (hue > 185 && hue < 245) return "blue";
  if (hue >= 46 && hue <= 74) return "bone";
  if (hue >= 24 && hue < 46) return "amber";
  if (hue < 8 || hue >= 345) return "red";
  if (hue < 24) return "orange";
  return null;
}

export function pickDistinctDiceTheme(excluded: ReadonlySet<DiceTheme>, preferred?: DiceTheme | null): DiceTheme {
  if (preferred && !excluded.has(preferred)) return preferred;
  for (const theme of DICE_THEME_ORDER) {
    if (!excluded.has(theme)) return theme;
  }
  return DICE_THEME_ORDER[0];
}

export function resolveCombatThemes(options: {
  attackerDiceTheme?: DiceTheme;
  defenderDiceTheme?: DiceTheme;
  attackerSlot?: number;
  defenderSlot?: number;
  attackerColor?: string;
  defenderColor?: string;
}): { attackerTheme: DiceTheme; defenderTheme: DiceTheme } {
  const resolveSingle = (
    explicitTheme: DiceTheme | undefined,
    slot: number | undefined,
    color: string | undefined,
    fallback: DiceTheme,
  ): DiceTheme => {
    if (explicitTheme) return explicitTheme;
    const byColor = colorHexToDiceTheme(color);
    if (byColor) return byColor;
    if (slot !== undefined) return slotToDiceTheme(slot);
    return fallback;
  };

  const attackerTheme = resolveSingle(
    options.attackerDiceTheme,
    options.attackerSlot,
    options.attackerColor,
    "bone",
  );

  const rawDefender = resolveSingle(
    options.defenderDiceTheme,
    options.defenderSlot,
    options.defenderColor,
    "orange",
  );

  const excluded = new Set<DiceTheme>([attackerTheme]);
  const slotFallback =
    options.defenderSlot !== undefined ? slotToDiceTheme(options.defenderSlot) : null;
  const defenderTheme =
    rawDefender !== attackerTheme
      ? rawDefender
      : pickDistinctDiceTheme(excluded, slotFallback);

  return { attackerTheme, defenderTheme };
}

export interface InitiativeDiceEntry {
  id: string;
  displayName: string;
  colorHex: string;
  roll: number | null;
  slot?: number;
  diceTheme?: DiceTheme;
}

export interface WarhammerDice3DProps {
  mode?: "combat" | "initiative";
  dice?: DiceDieResult[];
  defenseDice?: DiceDieResult[];
  hotRoll?: CombatRollState["hotRoll"];
  hasCriticalBanner?: "attack" | "defense" | null;
  initiativePlayers?: InitiativeDiceEntry[];
  attackerDiceTheme?: DiceTheme;
  defenderDiceTheme?: DiceTheme;
  attackerSlot?: number;
  defenderSlot?: number;
  attackerColor?: string;
  defenderColor?: string;
  label?: string;
  seed?: string;
  rollKey?: string | number;
  compact?: boolean;
  /** Solo los dados, sin marco ni leyenda: ocupa el alto y ancho de quien lo contiene. */
  bare?: boolean;
  onRollComplete?: () => void;
}

interface DieVisualDescriptor {
  id: string;
  group: "attack" | "defense" | "hot" | "initiative";
  theme: DiceTheme;
  value: number;
  outcome: "crit" | "success" | "fail" | "cancelled" | "hot-fail" | "hot-safe" | "initiative";
  accentHex?: string;
  targetX: number;
  targetZ: number;
  size: number;
}

interface AnimatedDieHandle {
  descriptor: DieVisualDescriptor;
  pivot: THREE.Group;
  cubeMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  faceMaterials: THREE.MeshStandardMaterial[];
  startX: number;
  startY: number;
  startZ: number;
  targetYaw: number;
  spinTurnsX: number;
  spinTurnsY: number;
  spinTurnsZ: number;
  duration: number;
  delay: number;
  targetRx: number;
  targetRz: number;
}

function hashUnit(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function getTargetEulerForFace(value: number): { rx: number; rz: number } {
  // Material index layout on BoxGeometry / RoundedBoxGeometry:
  // 0: +X -> 3, 1: -X -> 4, 2: +Y -> 6, 3: -Y -> 1, 4: +Z -> 2, 5: -Z -> 5
  switch (value) {
    case 1:
      return { rx: Math.PI, rz: 0 };
    case 2:
      return { rx: -Math.PI / 2, rz: 0 };
    case 3:
      return { rx: 0, rz: Math.PI / 2 };
    case 4:
      return { rx: 0, rz: -Math.PI / 2 };
    case 5:
      return { rx: Math.PI / 2, rz: 0 };
    case 6:
    default:
      return { rx: 0, rz: 0 };
  }
}

function strokeRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
  ctx.stroke();
}

function drawWarhammerSkull(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: DiceThemePalette,
): void {
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();

  ctx.strokeStyle = palette.skullRingOuterHex;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.325, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = palette.skullRingInnerHex;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.292, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = palette.skullRingOuterHex;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const sx = cx + Math.cos(a) * size * 0.325;
    const sy = cy + Math.sin(a) * size * 0.325;
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const grad = ctx.createRadialGradient(cx - 10, cy - 22, 6, cx, cy, 56);
  grad.addColorStop(0, palette.skullGradTopHex);
  grad.addColorStop(0.55, palette.skullGradMidHex);
  grad.addColorStop(1, palette.skullGradBotHex);

  ctx.fillStyle = grad;
  ctx.strokeStyle = palette.skullOutlineHex;
  ctx.lineWidth = 4.5;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(cx - 33, cy + 4);
  ctx.bezierCurveTo(cx - 40, cy - 34, cx - 21, cy - 49, cx, cy - 49);
  ctx.bezierCurveTo(cx + 21, cy - 49, cx + 40, cy - 34, cx + 33, cy + 4);
  ctx.lineTo(cx + 25, cy + 16);
  ctx.lineTo(cx + 21, cy + 40);
  ctx.lineTo(cx - 21, cy + 40);
  ctx.lineTo(cx - 25, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.skullCheekRgba;
  ctx.beginPath();
  ctx.arc(cx - 21, cy + 12, 6.5, 0, Math.PI * 2);
  ctx.arc(cx + 21, cy + 12, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.skullOutlineHex;
  ctx.beginPath();
  ctx.ellipse(cx - 14.5, cy - 7.5, 9.5, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 14.5, cy - 7.5, 9.5, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.skullEyeGlowHex;
  ctx.beginPath();
  ctx.arc(cx - 14.5, cy - 7.5, 3, 0, Math.PI * 2);
  ctx.arc(cx + 14.5, cy - 7.5, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.skullOutlineHex;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 1);
  ctx.lineTo(cx - 6, cy + 13.5);
  ctx.lineTo(cx + 6, cy + 13.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.skullTeethHex;
  ctx.fillRect(cx - 16, cy + 22, 32, 14);
  ctx.strokeStyle = palette.skullOutlineHex;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(cx - 16, cy + 22, 32, 14);

  for (let i = -1; i <= 1; i += 1) {
    const tx = cx + i * 8;
    ctx.beginPath();
    ctx.moveTo(tx, cy + 22);
    ctx.lineTo(tx, cy + 36);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 29);
  ctx.lineTo(cx + 16, cy + 29);
  ctx.stroke();

  ctx.restore();
}

function getPipPositions(value: number, size: number): Array<[number, number]> {
  const c = size * 0.5;
  const lo = size * 0.285;
  const hi = size * 0.715;

  switch (value) {
    case 1:
      return [[c, c]];
    case 2:
      return [
        [lo, lo],
        [hi, hi],
      ];
    case 3:
      return [
        [lo, lo],
        [c, c],
        [hi, hi],
      ];
    case 4:
      return [
        [lo, lo],
        [hi, lo],
        [lo, hi],
        [hi, hi],
      ];
    case 5:
      return [
        [lo, lo],
        [hi, lo],
        [c, c],
        [lo, hi],
        [hi, hi],
      ];
    default:
      return [];
  }
}

function createDieFaceTexturePair(
  value: number,
  theme: DiceTheme,
): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const palette = DICE_THEME_PALETTES[theme];

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  if (ctx && bctx) {
    const bgGrad = ctx.createRadialGradient(
      size * 0.46,
      size * 0.44,
      14,
      size * 0.5,
      size * 0.5,
      size * 0.72,
    );
    bgGrad.addColorStop(0, palette.bodyCenterHex);
    bgGrad.addColorStop(0.62, palette.bodyMidHex);
    bgGrad.addColorStop(1, palette.bodyEdgeHex);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 36; i += 1) {
      const fx = hashUnit(`fleck-x-${theme}-${value}-${i}`) * size;
      const fy = hashUnit(`fleck-y-${theme}-${value}-${i}`) * size;
      const fr = 0.8 + hashUnit(`fleck-r-${theme}-${value}-${i}`) * 1.4;
      ctx.fillStyle = i % 2 === 0 ? palette.fleckDarkRgba : palette.fleckLightRgba;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Engraved inner face rim seated inside the rounded box bevel
    ctx.strokeStyle = palette.trimStrokeRgba;
    ctx.lineWidth = 3;
    strokeRoundedRect(ctx, 31, 31, size - 62, size - 62, 14);

    ctx.strokeStyle = palette.trimHighlightRgba;
    ctx.lineWidth = 1.5;
    strokeRoundedRect(ctx, 33.5, 33.5, size - 67, size - 67, 12);

    bctx.fillStyle = "#ebebeb";
    bctx.fillRect(0, 0, size, size);
    bctx.strokeStyle = "#b8b8b8";
    bctx.lineWidth = 28;
    bctx.strokeRect(0, 0, size, size);
    bctx.strokeStyle = "#989898";
    bctx.lineWidth = 3;
    strokeRoundedRect(bctx, 31, 31, size - 62, size - 62, 14);

    if (value === 6) {
      drawWarhammerSkull(ctx, size, palette);
      bctx.strokeStyle = "#484848";
      bctx.lineWidth = 7;
      bctx.beginPath();
      bctx.arc(size / 2, size / 2, size * 0.325, 0, Math.PI * 2);
      bctx.stroke();
      bctx.fillStyle = "#ffffff";
      bctx.beginPath();
      bctx.arc(size / 2, size / 2 - 5, 34, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = "#181818";
      bctx.beginPath();
      bctx.arc(size / 2 - 14.5, size / 2 - 7.5, 9, 0, Math.PI * 2);
      bctx.arc(size / 2 + 14.5, size / 2 - 7.5, 9, 0, Math.PI * 2);
      bctx.fill();
    } else {
      const pips = getPipPositions(value, size);
      const radius = value === 1 ? 25 : 19;
      for (const [px, py] of pips) {
        // Outer catchlight lip along the bottom rim of the engraved pit
        ctx.strokeStyle = palette.pipRimHighlightRgba;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(px, py, radius + 1.4, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.clip();

        ctx.fillStyle = palette.pipFillHex;
        ctx.fillRect(px - radius - 2, py - radius - 2, radius * 2 + 4, radius * 2 + 4);

        const depthGrad = ctx.createLinearGradient(px, py - radius, px, py + radius * 0.45);
        depthGrad.addColorStop(0, palette.pipDepthGradientTopRgba);
        depthGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = depthGrad;
        ctx.fillRect(px - radius - 2, py - radius - 2, radius * 2 + 4, radius * 2 + 4);

        // Top crescent cast shadow inside the sunken pip
        ctx.strokeStyle = palette.pipInnerShadowRgba;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(px, py + 3.2, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = palette.pipOutlineRgba;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.stroke();

        const pitBump = bctx.createRadialGradient(px, py, radius * 0.25, px, py, radius + 1);
        pitBump.addColorStop(0, "#101010");
        pitBump.addColorStop(0.75, "#1a1a1a");
        pitBump.addColorStop(1, "#707070");
        bctx.fillStyle = pitBump;
        bctx.beginPath();
        bctx.arc(px, py, radius + 1, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { colorMap, bumpMap };
}

function disposeMaterialSafely(material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    material.map?.dispose();
    material.bumpMap?.dispose();
    material.emissiveMap?.dispose();
    material.roughnessMap?.dispose();
    material.metalnessMap?.dispose();
    material.alphaMap?.dispose();
  } else if (material instanceof THREE.MeshBasicMaterial) {
    material.map?.dispose();
    material.alphaMap?.dispose();
  }
  material.dispose();
}

function getOutcomeColors(
  outcome: DieVisualDescriptor["outcome"],
  theme: DiceTheme,
  accentHex?: string,
): {
  tint: string;
  emissive: string;
  emissiveIntensity: number;
  haloColor: string;
  haloOpacity: number;
} {
  switch (outcome) {
    case "crit":
      return {
        tint: "#ffffff",
        emissive: "#c87b08",
        emissiveIntensity: 0.24,
        haloColor: "#ffb340",
        haloOpacity: 0.94,
      };
    case "success":
      return {
        tint: "#ffffff",
        emissive: "#1f6b28",
        emissiveIntensity: 0.14,
        haloColor: "#a3d97e",
        haloOpacity: 0.86,
      };
    case "cancelled":
      return {
        tint: "#a89890",
        emissive: "#61171a",
        emissiveIntensity: 0.16,
        haloColor: "#b92c32",
        haloOpacity: 0.72,
      };
    case "hot-fail":
      return {
        tint: "#ffd4d0",
        emissive: "#d9211d",
        emissiveIntensity: 0.48,
        haloColor: "#ff3b30",
        haloOpacity: 0.95,
      };
    case "hot-safe":
      return {
        tint: "#ffffff",
        emissive: "#1f5a26",
        emissiveIntensity: 0.14,
        haloColor: "#a3d97e",
        haloOpacity: 0.65,
      };
    case "initiative":
      return {
        tint: "#ffffff",
        emissive: DICE_THEME_PALETTES[theme].accentHex,
        emissiveIntensity: 0.1,
        haloColor: accentHex ?? DICE_THEME_PALETTES[theme].accentHex,
        haloOpacity: 0.85,
      };
    case "fail":
    default:
      return {
        tint: "#8e857d",
        emissive: "#000000",
        emissiveIntensity: 0,
        haloColor: "#3e352d",
        haloOpacity: 0.22,
      };
  }
}

export function WarhammerDice3D({
  mode = "combat",
  dice = NO_DICE,
  defenseDice = NO_DICE,
  hotRoll = null,
  hasCriticalBanner,
  initiativePlayers = NO_INITIATIVE_PLAYERS,
  attackerDiceTheme,
  defenderDiceTheme,
  attackerSlot,
  defenderSlot,
  attackerColor,
  defenderColor,
  label,
  seed = "kt24-roll",
  rollKey,
  compact = false,
  bare = false,
  onRollComplete,
}: WarhammerDice3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onRollCompleteRef = useRef(onRollComplete);
  onRollCompleteRef.current = onRollComplete;

  const [settled, setSettled] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const combatThemes = useMemo(
    () =>
      resolveCombatThemes({
        attackerDiceTheme,
        defenderDiceTheme,
        attackerSlot,
        defenderSlot,
        attackerColor,
        defenderColor,
      }),
    [
      attackerColor,
      attackerDiceTheme,
      attackerSlot,
      defenderColor,
      defenderDiceTheme,
      defenderSlot,
    ],
  );

  const initiativeThemesByPlayerId = useMemo(() => {
    const map = new Map<string, DiceTheme>();
    const used = new Set<DiceTheme>();

    initiativePlayers.forEach((player, idx) => {
      let preferred: DiceTheme | null = player.diceTheme ?? null;
      if (!preferred && player.slot !== undefined) {
        preferred = slotToDiceTheme(player.slot);
      }
      if (!preferred) {
        preferred = colorHexToDiceTheme(player.colorHex);
      }
      if (!preferred) {
        preferred = DICE_THEME_ORDER[idx % DICE_THEME_ORDER.length];
      }

      const assigned = used.has(preferred)
        ? pickDistinctDiceTheme(used, slotToDiceTheme(player.slot ?? idx + 1))
        : preferred;
      used.add(assigned);
      map.set(player.id, assigned);
    });

    return map;
  }, [initiativePlayers]);

  const derivedBanner = useMemo<"attack" | "defense" | null>(() => {
    if (hasCriticalBanner !== undefined) return hasCriticalBanner;
    if (mode !== "combat") return null;

    const hasUncancelledAtkCrit = dice.some((d) => d.isCrit && !d.cancelledBy);
    const hasDefCritCancel = dice.some((d) => {
      if (!d.cancelledBy) return false;
      const ids = d.cancelledBy.split(",");
      return ids.some((id) => defenseDice.find((dd) => dd.id === id)?.isCrit);
    });

    if (hasDefCritCancel && !hasUncancelledAtkCrit) return "defense";
    if (hasUncancelledAtkCrit) return "attack";
    if (hasDefCritCancel) return "defense";
    return null;
  }, [defenseDice, dice, hasCriticalBanner, mode]);

  const cancellationPairs = useMemo(() => {
    if (mode !== "combat" || defenseDice.length === 0) return [];

    const pairs: Array<{
      id: string;
      cancellerSide: "defense" | "attack";
      targetDie: DiceDieResult;
      targetIndex: number;
      cancellerItems: Array<{ die: DiceDieResult; index: number }>;
    }> = [];

    dice.forEach((atkDie, atkIdx) => {
      if (!atkDie.cancelledBy) return;
      const defIds = atkDie.cancelledBy.split(",").filter(Boolean);
      const matched: Array<{ die: DiceDieResult; index: number }> = [];
      for (const defId of defIds) {
        const defIdx = defenseDice.findIndex((d) => d.id === defId);
        if (defIdx >= 0) {
          matched.push({ die: defenseDice[defIdx], index: defIdx });
        }
      }
      if (matched.length > 0) {
        pairs.push({
          id: `atk-${atkDie.id}`,
          cancellerSide: "defense",
          targetDie: atkDie,
          targetIndex: atkIdx,
          cancellerItems: matched,
        });
      }
    });

    defenseDice.forEach((defDie, defIdx) => {
      if (!defDie.cancelledBy) return;
      const atkIds = defDie.cancelledBy.split(",").filter(Boolean);
      const matched: Array<{ die: DiceDieResult; index: number }> = [];
      for (const atkId of atkIds) {
        const atkIdx = dice.findIndex((d) => d.id === atkId);
        if (atkIdx >= 0) {
          matched.push({ die: dice[atkIdx], index: atkIdx });
        }
      }
      if (matched.length > 0) {
        pairs.push({
          id: `def-${defDie.id}`,
          cancellerSide: "attack",
          targetDie: defDie,
          targetIndex: defIdx,
          cancellerItems: matched,
        });
      }
    });

    return pairs;
  }, [defenseDice, dice, mode]);

  const usedDefenseIds = useMemo(() => {
    const used = new Set<string>();
    for (const atkDie of dice) {
      if (!atkDie.cancelledBy) continue;
      for (const id of atkDie.cancelledBy.split(",")) {
        if (id) used.add(id);
      }
    }
    return used;
  }, [dice]);

  const descriptors = useMemo<DieVisualDescriptor[]>(() => {
    if (mode === "initiative") {
      const active = initiativePlayers.filter((p) => p.roll !== null);
      const total = active.length;
      const spacing = total <= 2 ? 2.45 : total === 3 ? 2.0 : 1.7;
      return active.map((player, idx) => ({
        id: `init-${player.id}`,
        group: "initiative",
        theme: initiativeThemesByPlayerId.get(player.id) ?? slotToDiceTheme(idx + 1),
        value: Math.min(6, Math.max(1, player.roll ?? 1)),
        outcome: "initiative",
        accentHex: player.colorHex,
        targetX: (idx - (total - 1) / 2) * spacing,
        targetZ: 0,
        size: 1.32,
      }));
    }

    const list: DieVisualDescriptor[] = [];
    const chunkRows = <T,>(items: T[]): T[][] => {
      if (items.length === 0) return [];
      if (items.length <= 5) return [items];
      if (items.length <= 10) {
        const first = Math.ceil(items.length / 2);
        return [items.slice(0, first), items.slice(first)];
      }
      const rows: T[][] = [];
      for (let i = 0; i < items.length; i += 5) {
        rows.push(items.slice(i, i + 5));
      }
      return rows;
    };
    const atkRows = chunkRows(dice);
    const defRows = chunkRows(defenseDice);
    const maxPerRow = Math.max(0, ...atkRows.map((r) => r.length), ...defRows.map((r) => r.length));
    const hotOnOwnRow = Boolean(hotRoll) && maxPerRow >= 5;
    const rowCount = atkRows.length + defRows.length + (hotOnOwnRow ? 1 : 0);
    const totalDice = dice.length + defenseDice.length + (hotRoll ? 1 : 0);
    const dieSize = totalDice >= 8 || rowCount >= 3 ? 0.76 : 0.88;
    const spacing = dieSize * 1.3;
    const rowGap = dieSize * 1.46;
    const firstZ = -((rowCount - 1) / 2) * rowGap;
    const hotShift = hotRoll && !hotOnOwnRow ? spacing * 0.55 : 0;

    const outcomeOf = (d: DiceDieResult): DieVisualDescriptor["outcome"] => {
      if (d.cancelledBy) return "cancelled";
      if (d.isCrit) return "crit";
      if (d.isSuccess) return "success";
      return "fail";
    };

    let rowIndex = 0;
    const pushRows = (
      rows: DiceDieResult[][],
      group: "attack" | "defense",
      theme: DiceTheme,
    ) => {
      for (const row of rows) {
        const z = firstZ + rowIndex * rowGap;
        row.forEach((d, idx) => {
          list.push({
            id: d.id,
            group,
            theme,
            value: d.value,
            outcome: outcomeOf(d),
            targetX: (idx - (row.length - 1) / 2) * spacing - hotShift,
            targetZ: z,
            size: dieSize,
          });
        });
        rowIndex += 1;
      }
    };
    pushRows(atkRows, "attack", combatThemes.attackerTheme);
    pushRows(defRows, "defense", combatThemes.defenderTheme);

    if (hotRoll) {
      const widest = Math.max(1, maxPerRow);
      list.push({
        id: "hot-roll-die",
        group: "hot",
        theme: combatThemes.attackerTheme,
        value: hotRoll.dieValue,
        outcome: hotRoll.triggered ? "hot-fail" : "hot-safe",
        targetX: hotOnOwnRow ? 0 : ((widest - 1) / 2) * spacing + spacing * 1.05 - hotShift,
        targetZ: hotOnOwnRow ? firstZ + rowIndex * rowGap : firstZ + ((rowCount - 1) / 2) * rowGap,
        size: dieSize * 0.96,
      });
    }

    return list;
  }, [
    combatThemes.attackerTheme,
    combatThemes.defenderTheme,
    defenseDice,
    dice,
    hotRoll,
    initiativePlayers,
    initiativeThemesByPlayerId,
    mode,
  ]);

  const signature = useMemo(
    () =>
      JSON.stringify({
        mode,
        rollKey: rollKey ?? seed,
        descriptors: descriptors.map((d) => [d.id, d.theme, d.value, d.outcome, d.targetX, d.targetZ]),
      }),
    [descriptors, mode, rollKey, seed],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (descriptors.length === 0) {
      setSettled(true);
      return;
    }

    setSettled(prefersReducedMotion);
    setWebglError(false);

    let surface: DiceSurface;
    try {
      surface = bare ? openSharedSurface() : openOwnSurface();
    } catch {
      setWebglError(true);
      setSettled(true);
      return;
    }

    const minWidth = bare ? 64 : 240;
    const minHeight = bare ? 64 : 160;
    const width = Math.max(minWidth, container.clientWidth);
    const height = Math.max(minHeight, container.clientHeight);
    surface.resize(width, height);

    container.innerHTML = "";
    container.appendChild(surface.element);

    const scene = new THREE.Scene();

    // Invisible containment bounds keep every thrown die strictly inside the framed tray
    let minTargetX = Infinity;
    let maxTargetX = -Infinity;
    let minTargetZ = Infinity;
    let maxTargetZ = -Infinity;
    for (const d of descriptors) {
      minTargetX = Math.min(minTargetX, d.targetX);
      maxTargetX = Math.max(maxTargetX, d.targetX);
      minTargetZ = Math.min(minTargetZ, d.targetZ);
      maxTargetZ = Math.max(maxTargetZ, d.targetZ);
    }
    const wallMargin = bare ? 3 : 0.16;
    const wallMinX = minTargetX - wallMargin;
    const wallMaxX = maxTargetX + wallMargin;
    const wallMinZ = minTargetZ - 0.16;
    const wallMaxZ = maxTargetZ + 0.16;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    const fitCamera = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const cx = (minTargetX + maxTargetX) / 2;
      const cz = (minTargetZ + maxTargetZ) / 2;
      const dirY = 0.86;
      const dirZ = 0.510294;
      const probe = new THREE.Vector3();
      const fits = (dist: number): boolean => {
        camera.position.set(cx, 0.25 + dist * dirY, cz + dist * dirZ);
        camera.lookAt(cx, 0.25, cz);
        camera.updateMatrixWorld(true);
        for (const d of descriptors) {
          const r = d.size * 0.8;
          const startSpotX = clamp(d.targetX * 0.78, wallMinX, wallMaxX);
          const startSpotZ = clamp(d.targetZ * 0.82 + 0.35, wallMinZ, wallMaxZ);
          const spots: Array<[number, number, number]> = [
            [d.targetX, 0.4, d.targetZ],
          ];
          if (!bare) spots.push([startSpotX, 1.95, startSpotZ]);
          for (const [sx, sy, sz] of spots) {
            for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
              probe.set(sx + ox, sy, sz + oz).project(camera);
              if (Math.abs(probe.x) > 0.9 || Math.abs(probe.y) > 0.9) return false;
            }
          }
        }
        return true;
      };
      // Uno o dos dados sueltos llenarían el encuadre y se cortarían al caer.
      const closest = mode === "combat" ? 5 : 3;
      let dist = bare ? closest : mode === "initiative" ? 7.4 : 7.8;
      while (dist < 40 && !fits(dist)) dist += 0.3;
      fits(dist);
    };
    fitCamera(width, height);

    const ambient = new THREE.AmbientLight(0xfff5e6, 0.96);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff3dc, 1.85);
    keyLight.position.set(3.5, 9, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff9b66, 0.72);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xd9e8ff, 0.34);
    fillLight.position.set(4, 3.2, -5);
    scene.add(fillLight);

    const trayGeo = new THREE.PlaneGeometry(24, 18);
    const trayMat = bare
      ? new THREE.ShadowMaterial({ opacity: 0.5 })
      : new THREE.MeshStandardMaterial({ color: 0x221c18, roughness: 0.92, metalness: 0.08 });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.rotation.x = -Math.PI / 2;
    trayMesh.receiveShadow = true;
    scene.add(trayMesh);

    const facePairs = new Map<string, { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }>();
    const activeThemes = new Set(descriptors.map((d) => d.theme));
    for (const theme of activeThemes) {
      for (let f = 1; f <= 6; f += 1) {
        facePairs.set(`${theme}:${f}`, createDieFaceTexturePair(f, theme));
      }
    }
    const faceOrder = [3, 4, 6, 1, 2, 5]; // +X, -X, +Y, -Y, +Z, -Z

    const handles: AnimatedDieHandle[] = [];
    const handleById = new Map<string, AnimatedDieHandle>();

    for (let i = 0; i < descriptors.length; i += 1) {
      const desc = descriptors[i];
      const boxGeo = new RoundedBoxGeometry(
        desc.size,
        desc.size,
        desc.size,
        3,
        desc.size * 0.13,
      );
      const faceMaterials = faceOrder.map((faceVal) => {
        const pair = facePairs.get(`${desc.theme}:${faceVal}`);
        return new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pair?.colorMap ?? null,
          bumpMap: pair?.bumpMap ?? null,
          bumpScale: 0.036,
          roughness: 0.36,
          metalness: 0.08,
        });
      });

      const cubeMesh = new THREE.Mesh(boxGeo, faceMaterials);
      cubeMesh.castShadow = true;
      cubeMesh.receiveShadow = true;

      const pivot = new THREE.Group();
      pivot.add(cubeMesh);
      scene.add(pivot);

      const haloGeo = new THREE.RingGeometry(desc.size * 0.53, desc.size * 0.69, 36);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x3e352d,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.set(desc.targetX, 0.015, desc.targetZ);
      scene.add(haloMesh);

      const { rx, rz } = getTargetEulerForFace(desc.value);
      const r1 = hashUnit(`${seed}:${desc.id}:a`);
      const r2 = hashUnit(`${seed}:${desc.id}:b`);
      const r3 = hashUnit(`${seed}:${desc.id}:c`);

      const handle: AnimatedDieHandle = {
        descriptor: desc,
        pivot,
        cubeMesh,
        haloMesh,
        faceMaterials,
        startX: bare
          ? desc.targetX + (r1 < 0.5 ? -1 : 1) * 2.2
          : clamp(desc.targetX * 0.78 + (r1 - 0.5) * 0.28, wallMinX, wallMaxX),
        startY: bare ? 2.9 : 1.65 + r2 * 0.25,
        startZ: clamp(desc.targetZ * 0.82 + 0.35 + (r3 - 0.5) * 0.18, wallMinZ, wallMaxZ),
        targetYaw: (r1 - 0.5) * 0.42,
        spinTurnsX: 1 + Math.floor(r2 * 2),
        spinTurnsY: 1 + Math.floor(r3 * 2),
        spinTurnsZ: 1 + Math.floor(r1 * 2),
        duration: 0.74 + (i % 4) * 0.06,
        delay: Math.min(i * 0.035, 0.22),
        targetRx: rx,
        targetRz: rz,
      };
      handles.push(handle);
      handleById.set(desc.id, handle);
    }

    const cancelBeams: THREE.Mesh[] = [];
    if (mode === "combat") {
      for (const pair of cancellationPairs) {
        const targetHandle = handleById.get(pair.targetDie.id);
        if (!targetHandle) continue;
        for (const item of pair.cancellerItems) {
          const sourceHandle = handleById.get(item.die.id);
          if (!sourceHandle) continue;
          const dx = targetHandle.descriptor.targetX - sourceHandle.descriptor.targetX;
          const dz = targetHandle.descriptor.targetZ - sourceHandle.descriptor.targetZ;
          const len = Math.hypot(dx, dz);
          if (len < 0.05) continue;

          const beamGeo = new THREE.BoxGeometry(len, 0.016, 0.045);
          const beamMat = new THREE.MeshBasicMaterial({
            color: item.die.isCrit ? 0xffb340 : 0xa3d97e,
            transparent: true,
            opacity: prefersReducedMotion ? 0.75 : 0,
          });
          const beamMesh = new THREE.Mesh(beamGeo, beamMat);
          beamMesh.position.set(
            (sourceHandle.descriptor.targetX + targetHandle.descriptor.targetX) / 2,
            0.02,
            (sourceHandle.descriptor.targetZ + targetHandle.descriptor.targetZ) / 2,
          );
          beamMesh.rotation.y = -Math.atan2(dz, dx);
          scene.add(beamMesh);
          cancelBeams.push(beamMesh);
        }
      }
    }

    const applyVisualResolution = (handle: AnimatedDieHandle, pulsePhase: number) => {
      const outcomeStyle = getOutcomeColors(
        handle.descriptor.outcome,
        handle.descriptor.theme,
        handle.descriptor.accentHex,
      );
      const isHotTriggered = handle.descriptor.outcome === "hot-fail";
      const pulseFactor = isHotTriggered
        ? 0.55 + 0.45 * Math.sin(pulsePhase * 10)
        : 1;

      for (const mat of handle.faceMaterials) {
        mat.color.set(outcomeStyle.tint);
        mat.emissive.set(outcomeStyle.emissive);
        mat.emissiveIntensity = outcomeStyle.emissiveIntensity * pulseFactor;
      }

      if (handle.haloMesh.material instanceof THREE.MeshBasicMaterial) {
        handle.haloMesh.material.color.set(outcomeStyle.haloColor);
        handle.haloMesh.material.opacity = outcomeStyle.haloOpacity * pulseFactor;
      }
    };

    if (prefersReducedMotion) {
      for (const handle of handles) {
        handle.pivot.position.set(
          handle.descriptor.targetX,
          handle.descriptor.size / 2,
          handle.descriptor.targetZ,
        );
        handle.pivot.rotation.set(0, handle.targetYaw, 0);
        handle.cubeMesh.rotation.set(handle.targetRx, 0, handle.targetRz);
        applyVisualResolution(handle, 0);
      }
      surface.render(scene, camera);
      onRollCompleteRef.current?.();
    }

    let rafId = 0;
    let disposed = false;
    let announcedComplete = prefersReducedMotion;
    const startMs = performance.now();

    const hasHotBlink = handles.some((h) => h.descriptor.outcome === "hot-fail");

    const tick = (nowMs: number) => {
      if (disposed) return;

      const elapsed = (nowMs - startMs) / 1000;
      let allDone = true;

      for (const handle of handles) {
        const localTime = Math.max(0, elapsed - handle.delay);
        const t = Math.min(1, localTime / handle.duration);
        const floorY = handle.descriptor.size / 2;

        if (t < 1) {
          allDone = false;
          const easeOut = 1 - Math.pow(1 - t, 3);
          const curX = clamp(
            handle.startX + (handle.descriptor.targetX - handle.startX) * easeOut,
            wallMinX,
            wallMaxX,
          );
          const curZ = clamp(
            handle.startZ + (handle.descriptor.targetZ - handle.startZ) * easeOut,
            wallMinZ,
            wallMaxZ,
          );

          let curY = floorY;
          if (t < 0.54) {
            const dropT = t / 0.54;
            curY = handle.startY - (handle.startY - floorY) * (dropT * dropT);
          } else if (t < 0.8) {
            const b1 = (t - 0.54) / 0.26;
            curY = floorY + Math.sin(b1 * Math.PI) * 0.52;
          } else {
            const b2 = (t - 0.8) / 0.2;
            curY = floorY + Math.sin(b2 * Math.PI) * 0.14;
          }

          handle.pivot.position.set(curX, curY, curZ);
          handle.pivot.rotation.set(0, handle.targetYaw * easeOut, 0);

          const rem = 1 - easeOut;
          handle.cubeMesh.rotation.set(
            handle.targetRx + handle.spinTurnsX * Math.PI * 2 * rem,
            handle.spinTurnsY * Math.PI * 2 * rem,
            handle.targetRz + handle.spinTurnsZ * Math.PI * 2 * rem,
          );
        } else {
          handle.pivot.position.set(
            handle.descriptor.targetX,
            floorY,
            handle.descriptor.targetZ,
          );
          handle.pivot.rotation.set(0, handle.targetYaw, 0);
          handle.cubeMesh.rotation.set(handle.targetRx, 0, handle.targetRz);
          applyVisualResolution(handle, elapsed);
        }
      }

      surface.render(scene, camera);

      if (allDone && !announcedComplete) {
        announcedComplete = true;
        for (const beam of cancelBeams) {
          if (beam.material instanceof THREE.MeshBasicMaterial) {
            beam.material.opacity = 0.78;
          }
        }
        surface.render(scene, camera);
        setSettled(true);
        onRollCompleteRef.current?.();
      }

      if (!allDone || (hasHotBlink && !prefersReducedMotion)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(minWidth, Math.floor(entry.contentRect.width));
      const h = Math.max(minHeight, Math.floor(entry.contentRect.height));
      fitCamera(w, h);
      surface.resize(w, h);
      surface.render(scene, camera);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            disposeMaterialSafely(mat);
          }
        }
      });

      for (const pair of facePairs.values()) {
        pair.colorMap.dispose();
        pair.bumpMap.dispose();
      }
      facePairs.clear();

      surface.release();
      if (surface.element.parentNode === container) {
        container.removeChild(surface.element);
      }
    };
  }, [bare, cancellationPairs, defenseDice.length, descriptors, mode, prefersReducedMotion, seed, signature]);

  const viewportHeightClass = compact
    ? "h-44 sm:h-52"
    : mode === "initiative"
      ? "h-52 sm:h-64"
      : defenseDice.length > 0
        ? "h-56 sm:h-68"
        : "h-48 sm:h-56";

  const highestInitiative = useMemo(() => {
    if (mode !== "initiative") return null;
    const rolled = initiativePlayers.filter((p) => p.roll !== null);
    if (rolled.length === 0) return null;
    const maxVal = Math.max(...rolled.map((p) => p.roll ?? 0));
    const winners = rolled.filter((p) => (p.roll ?? 0) === maxVal);
    return { maxVal, tied: winners.length > 1, winnerIds: new Set(winners.map((w) => w.id)) };
  }, [initiativePlayers, mode]);

  if (bare) {
    return (
      <div aria-hidden="true" className="relative h-full w-full">
        <div ref={containerRef} className="h-full w-full" />
        {webglError ? (
          <span className="font-sheet absolute inset-0 flex items-center justify-center gap-2 text-7xl font-black">
            {descriptors.map((d) => d.value).join(" ")}
          </span>
        ) : null}
      </div>
    );
  }

  const atkThemeMeta = DICE_THEMES[combatThemes.attackerTheme];
  const defThemeMeta = DICE_THEMES[combatThemes.defenderTheme];

  return (
    <div
      className="relative overflow-hidden rounded-lg border bg-[var(--surface)]"
      style={{ borderColor: "var(--border)" }}
    >
      {label && (
        <div
          className="flex items-center justify-between border-b px-3 py-2 text-xs font-semibold tracking-wide uppercase"
          style={{ borderColor: "var(--border)", color: "var(--dim)" }}
        >
          <span>{label}</span>
          {mode === "combat" && (
            <span className="tabular-nums text-[var(--text)]">
              {dice.length}D6{defenseDice.length > 0 ? ` vs ${defenseDice.length}D6` : ""}
            </span>
          )}
        </div>
      )}

      <div className={`relative w-full ${viewportHeightClass} bg-[var(--bg)]`}>
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-hidden={!webglError}
        />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-[var(--dim)]">
            Vista 3D no disponible en este dispositivo; resultados abajo.
          </div>
        )}

        {settled && derivedBanner && (
          <div
            className={`pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 ${
              prefersReducedMotion ? "" : "animate-crit-banner"
            }`}
            role="status"
            aria-live="polite"
          >
            {derivedBanner === "attack" ? (
              <div
                className="font-sheet rounded border-2 px-5 py-1.5 text-center text-base font-black tracking-widest uppercase shadow-xl sm:text-lg"
                style={{
                  background: "rgba(20, 14, 7, 0.94)",
                  borderColor: "#ffb340",
                  color: "#ffb340",
                  boxShadow: "0 0 24px rgba(255, 179, 64, 0.45)",
                }}
              >
                ¡ÉXITO CRÍTICO!
              </div>
            ) : (
              <div
                className="font-sheet rounded border-2 px-5 py-1.5 text-center text-base font-black tracking-widest uppercase shadow-xl sm:text-lg"
                style={{
                  background: "rgba(10, 22, 14, 0.95)",
                  borderColor: "#ffb340",
                  color: "#a3d97e",
                  boxShadow: "0 0 24px rgba(163, 217, 126, 0.4)",
                }}
              >
                ¡DEFENSA CRÍTICA!
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="space-y-2.5 border-t px-3 py-2.5 text-xs"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        aria-live="polite"
      >
        {mode === "initiative" ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {initiativePlayers.map((player, idx) => {
              const isLeader = highestInitiative?.winnerIds.has(player.id) ?? false;
              const dieTheme =
                initiativeThemesByPlayerId.get(player.id) ?? slotToDiceTheme(idx + 1);
              const dieMeta = DICE_THEMES[dieTheme];
              return (
                <div
                  key={player.id}
                  className="flex items-center gap-2 rounded border px-2.5 py-1.5"
                  style={{
                    borderColor: isLeader && !highestInitiative?.tied ? "var(--amber)" : "var(--border)",
                    background: "var(--surface-2)",
                  }}
                >
                  <span
                    className="inline-block h-3 w-3 shrink-0 rounded-[3px] border border-black/50"
                    style={{ background: dieMeta.swatchHex }}
                    title={`Dado ${dieMeta.label}`}
                  />
                  <span className="font-semibold text-[var(--text)]">{player.displayName}</span>
                  <span className="tabular-nums font-bold text-[var(--amber)]">
                    {player.roll !== null ? `D6: ${player.roll}` : "Pendiente"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {dice.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  <span
                    className="inline-block h-3 w-3 rounded-[3px] border border-black/50"
                    style={{ background: atkThemeMeta.swatchHex }}
                    title={`Dado ${atkThemeMeta.label}`}
                  />
                  Ataque:
                </span>
                {dice.map((die, idx) => {
                  const isCancelled = Boolean(die.cancelledBy);
                  const baseStyle = isCancelled
                    ? {
                        borderColor: "var(--danger)",
                        color: "var(--danger-text)",
                        background: "rgba(185, 44, 50, 0.14)",
                      }
                    : die.isCrit
                      ? {
                          borderColor: "var(--amber)",
                          color: "var(--amber)",
                          background: "rgba(255, 179, 64, 0.14)",
                        }
                      : die.isSuccess
                        ? {
                            borderColor: "var(--life)",
                            color: "var(--life)",
                            background: "rgba(163, 217, 126, 0.12)",
                          }
                        : {
                            borderColor: "var(--border)",
                            color: "var(--dim)",
                            background: "var(--surface-2)",
                            opacity: 0.65,
                          };

                  return (
                    <span
                      key={die.id}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 tabular-nums font-bold ${
                        isCancelled ? "line-through" : ""
                      }`}
                      style={baseStyle}
                      title={
                        isCancelled
                          ? `Ataque #${idx + 1} cancelado`
                          : die.isCrit
                            ? "Crítico"
                            : die.isSuccess
                              ? "Éxito"
                              : "Fallo"
                      }
                    >
                      <span>A{idx + 1}:</span>
                      <span>{die.value === 6 ? "6 (Calavera)" : die.value}</span>
                      {die.autoRetained && <span className="text-[10px]">AUTO</span>}
                    </span>
                  );
                })}
              </div>
            )}

            {defenseDice.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  <span
                    className="inline-block h-3 w-3 rounded-[3px] border border-black/50"
                    style={{ background: defThemeMeta.swatchHex }}
                    title={`Dado ${defThemeMeta.label}`}
                  />
                  Defensa:
                </span>
                {defenseDice.map((die, idx) => {
                  const used = usedDefenseIds.has(die.id);
                  const isCancelled = Boolean(die.cancelledBy);
                  const style = isCancelled
                    ? {
                        borderColor: "var(--danger)",
                        color: "var(--danger-text)",
                        background: "rgba(185, 44, 50, 0.14)",
                      }
                    : die.isCrit
                      ? {
                          borderColor: "var(--amber)",
                          color: "var(--amber)",
                          background: "rgba(255, 179, 64, 0.14)",
                        }
                      : die.isSuccess
                        ? {
                            borderColor: "var(--life)",
                            color: "var(--life)",
                            background: "rgba(163, 217, 126, 0.12)",
                          }
                        : {
                            borderColor: "var(--border)",
                            color: "var(--dim)",
                            background: "var(--surface-2)",
                            opacity: 0.65,
                          };

                  return (
                    <span
                      key={die.id}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 tabular-nums font-bold ${
                        isCancelled ? "line-through" : ""
                      }`}
                      style={style}
                    >
                      <span>D{idx + 1}:</span>
                      <span>{die.value === 6 ? "6 (Calavera)" : die.value}</span>
                      {die.autoRetained && <span className="text-[10px]">COB</span>}
                      {used && <span className="text-[10px] text-[var(--text)]">BLOQ</span>}
                    </span>
                  );
                })}
              </div>
            )}

            {cancellationPairs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="mr-1 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  Cancelaciones:
                </span>
                {cancellationPairs.map((pair) => {
                  const sourcePrefix = pair.cancellerSide === "defense" ? "D" : "A";
                  const targetPrefix = pair.cancellerSide === "defense" ? "A" : "D";
                  return (
                    <span
                      key={pair.id}
                      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        borderColor: "var(--border)",
                        background: "var(--surface-2)",
                        color: "var(--text)",
                      }}
                    >
                      <span style={{ color: "var(--life)" }}>
                        {pair.cancellerItems
                          .map((item) => `${sourcePrefix}${item.index + 1}(${item.die.value})`)
                          .join(" + ")}
                      </span>
                      <span aria-hidden="true" style={{ color: "var(--dim)" }}>
                        cancela
                      </span>
                      <span style={{ color: "var(--danger-text)" }}>
                        {targetPrefix}
                        {pair.targetIndex + 1}({pair.targetDie.value}
                        {pair.targetDie.isCrit ? " Crit" : ""})
                      </span>
                    </span>
                  );
                })}
              </div>
            )}

            {hotRoll && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${
                  hotRoll.triggered ? "animate-hot-blink" : ""
                }`}
                style={{
                  borderColor: hotRoll.triggered ? "#ff3b30" : "var(--life)",
                  background: hotRoll.triggered
                    ? "rgba(185, 44, 50, 0.22)"
                    : "rgba(46, 125, 50, 0.16)",
                }}
              >
                <span
                  className="font-bold uppercase tracking-wide"
                  style={{
                    color: hotRoll.triggered ? "var(--danger-text)" : "var(--life)",
                  }}
                >
                  Sobrecalentamiento (1D6 vs {hotRoll.threshold}+): {hotRoll.dieValue}
                </span>
                <span className="tabular-nums font-bold text-[var(--text)]">
                  {hotRoll.triggered
                    ? `FALLO: -${hotRoll.selfDamage}H al atacante`
                    : "Estable (0 daño propio)"}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
