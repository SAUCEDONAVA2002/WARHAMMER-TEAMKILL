import { FACTIONS, getFactionById } from "../../data/factions";
import { defaultSquad, type Squad } from "../../data/rosterLimits";
import type { OperativeSeedInput } from "../../lib/backend";
import type { FactionData, OperativeTemplate } from "../../types/game";
import { isCleanPortraitUrl } from "./entryData";

const GENERIC_PLACEHOLDER_CODENAMES = new Set([
  "Comandante de Celda",
  "Vanguardia Alfa",
  "Apoyo Pesado",
  "Ojo Avanzado",
  "Operativo Táctico",
]);

/** Nombres propios de la escuadra Kasrkin, por orden de aparición de cada ficha. */
const KASRKIN_NAMES: Record<string, string[]> = {
  "sargento-kasrkin": ["Sargento Kolson Reeve"],
  "medico-combate-kasrkin": ["Médico Darío Venn"],
  "demoliciones-kasrkin": ["Demoliciones Marta Kade"],
  "explorador-kasrkin": ["Explorador Lena Voss"],
  "francotirador-kasrkin": ["Francotirador Pavel Orsk"],
  "vocosoldado-kasrkin": ["Vocosoldado Ana Mirek"],
  "artillero-kasrkin": ["Artillero (Plasma)", "Artillero (Fusión)", "Artillero (Lanzagranadas)"],
  "soldado-kasrkin": ["Soldado Tomás Rell"],
};

function formatOperativeSeedName(operative: OperativeTemplate): string {
  const codename = operative.codename?.trim() ?? "";
  if (
    codename &&
    codename !== operative.name &&
    codename !== operative.role &&
    !GENERIC_PLACEHOLDER_CODENAMES.has(codename) &&
    !operative.name.includes(codename)
  ) {
    return `${operative.name} (${codename})`.slice(0, 60);
  }
  return operative.name.slice(0, 60);
}

function collectCleanPortraits(faction: FactionData): string[] {
  const urls = [...faction.operatives.map((op) => op.portraitUrl), ...faction.heroImages];
  return [...new Set(urls.filter(isCleanPortraitUrl))];
}

function resolvePortrait(operative: OperativeTemplate, pool: string[], index: number): string {
  if (isCleanPortraitUrl(operative.portraitUrl)) return operative.portraitUrl.trim();
  // Retrato vacío a propósito (recorte defectuoso): no tomar la figura de otro agente.
  if (operative.portraitUrl === "" || pool.length === 0) return "";
  return pool[index % pool.length] ?? "";
}

export function buildOperativeSeedsForFaction(factionId: string, chosen?: Squad): OperativeSeedInput[] {
  const faction = getFactionById(factionId) ?? FACTIONS[0];
  if (!faction) return [];

  const pool = collectCleanPortraits(faction);
  const squad = chosen ?? defaultSquad(faction);
  return faction.operatives
    .flatMap((op, index) => {
      const copies = squad[op.id] ?? 0;
      const name = formatOperativeSeedName(op);
      return Array.from({ length: copies }, (_, copy) => ({
        templateId: op.id,
        customName: KASRKIN_NAMES[op.id]?.[copy] ?? (copies > 1 ? `${name.slice(0, 57)} ${copy + 1}` : name),
        role: op.role,
        maxWounds: op.wounds,
        baseApl: op.apl,
        portraitUrl: resolvePortrait(op, pool, index),
      }));
    })
    .map((seed, sortOrder) => ({ ...seed, sortOrder }));
}
