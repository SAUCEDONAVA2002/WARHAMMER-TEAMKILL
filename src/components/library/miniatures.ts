import type { FactionData } from "../../types/game";

/** Solo recortes de figuritas: nunca láminas de facción ni hojas de reglas. */
export function isCleanMiniatureUrl(src: string | undefined | null): src is string {
  const trimmed = src?.trim();
  if (!trimmed || trimmed.includes("/factions/") || trimmed.includes("reglas-breves")) return false;
  return trimmed.startsWith("/operatives/") || trimmed.startsWith("/deathwatch/");
}

export function getCleanMiniatures(faction: FactionData): string[] {
  const sources = [...faction.operatives.map((op) => op.portraitUrl), ...faction.heroImages];
  return [...new Set(sources.filter(isCleanMiniatureUrl))];
}

export function getLeadMiniature(faction: FactionData): string | null {
  return getCleanMiniatures(faction)[0] ?? null;
}
