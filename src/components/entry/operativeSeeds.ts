import { FACTIONS, getFactionById } from "../../data/factions";
import { defaultSquad, type Squad } from "../../data/rosterLimits";
import { resolveArmament, weaponOptionsOf } from "../../data/weaponOptions";
import { squadCopies, type WeaponChoices } from "../../lib/armament";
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
  "soldado-kasrkin": ["Soldado Tomás Rell"],
};

/** El artillero Kasrkin se llama por su arma: número de la primera arma de cada opción. */
const KASRKIN_GUNNER: Record<number, string> = { 1: "Lanzallamas", 2: "Lanzagranadas", 4: "Repetidor", 6: "Fusión", 7: "Plasma" };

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

export function buildOperativeSeedsForFaction(factionId: string, chosen?: Squad, choices?: WeaponChoices): OperativeSeedInput[] {
  const faction = getFactionById(factionId) ?? FACTIONS[0];
  if (!faction) return [];

  const pool = collectCleanPortraits(faction);
  const squad = chosen ?? defaultSquad(faction);
  const copies = squadCopies(faction, squad, choices);
  const armed = resolveArmament(faction.id, copies);
  const templates = new Map(faction.operatives.map((op, index) => [op.id, { op, index }]));
  const seen: Record<string, number> = {};

  return copies.flatMap(({ templateId }, sortOrder) => {
    const entry = templates.get(templateId);
    if (!entry) return [];
    const { op, index } = entry;
    const copy = seen[templateId] ?? 0;
    seen[templateId] = copy + 1;
    const name = formatOperativeSeedName(op);
    const option = armed[sortOrder];
    const weapons = typeof option === "number" ? weaponOptionsOf(faction.id, templateId)[option] : undefined;
    const gunner = templateId === "artillero-kasrkin" ? KASRKIN_GUNNER[weapons?.[0] ?? 0] : undefined;
    return [
      {
        templateId,
        customName: gunner
          ? `Artillero (${gunner})`
          : (KASRKIN_NAMES[templateId]?.[copy] ?? ((squad[templateId] ?? 0) > 1 ? `${name.slice(0, 57)} ${copy + 1}` : name)),
        role: op.role,
        maxWounds: op.wounds,
        baseApl: op.apl,
        portraitUrl: resolvePortrait(op, pool, index),
        sortOrder,
        ...(weapons ? { weapons } : {}),
      },
    ];
  });
}
