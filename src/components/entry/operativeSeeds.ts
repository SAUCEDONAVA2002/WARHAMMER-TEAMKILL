import { FACTIONS, getFactionById } from "../../data/factions";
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

const KASRKIN_SQUAD: ReadonlyArray<{ templateId: string; customName: string }> = [
  { templateId: "sargento-kasrkin", customName: "Sargento Kolson Reeve" },
  { templateId: "medico-combate-kasrkin", customName: "Médico Darío Venn" },
  { templateId: "demoliciones-kasrkin", customName: "Demoliciones Marta Kade" },
  { templateId: "explorador-kasrkin", customName: "Explorador Lena Voss" },
  { templateId: "francotirador-kasrkin", customName: "Francotirador Pavel Orsk" },
  { templateId: "vocosoldado-kasrkin", customName: "Vocosoldado Ana Mirek" },
  { templateId: "artillero-kasrkin", customName: "Artillero (Plasma)" },
  { templateId: "artillero-kasrkin", customName: "Artillero (Fusión)" },
  { templateId: "artillero-kasrkin", customName: "Artillero (Lanzagranadas)" },
  { templateId: "soldado-kasrkin", customName: "Soldado Tomás Rell" },
];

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

export function buildOperativeSeedsForFaction(factionId: string): OperativeSeedInput[] {
  const faction = getFactionById(factionId) ?? FACTIONS[0];
  if (!faction) return [];

  const pool = collectCleanPortraits(faction);
  const toSeed = (op: OperativeTemplate, index: number, customName?: string): OperativeSeedInput => ({
    templateId: op.id,
    customName: customName ?? formatOperativeSeedName(op),
    role: op.role,
    maxWounds: op.wounds,
    baseApl: op.apl,
    portraitUrl: resolvePortrait(op, pool, index),
    sortOrder: index,
  });

  if (faction.id === "kasrkin" && faction.operatives.length < 10) {
    const byId = new Map(faction.operatives.map((op) => [op.id, op]));
    const squad = KASRKIN_SQUAD.flatMap(({ templateId, customName }, index) => {
      const op = byId.get(templateId);
      return op ? [toSeed(op, index, customName)] : [];
    });
    if (squad.length === KASRKIN_SQUAD.length) return squad;
  }

  return faction.operatives.map((op, index) => toSeed(op, index));
}
