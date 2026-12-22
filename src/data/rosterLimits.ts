import type { FactionData } from "../types/game";

/**
 * Composición de cada comando según su lista oficial (Wahapedia, kill-team3, consultada el 22 de
 * diciembre de 2026). El total de cada equipo es `teamSize`. Lo que no aparece aquí se lleva una vez.
 */
interface RosterRule {
  /** Solo uno de ellos puede ir en el comando. */
  leaders: string[];
  /** Sin tope propio: completan el comando. */
  repeatable?: string[];
  max?: Record<string, number>;
  /** Cuántas selecciones ocupa cada uno, si no es una. */
  weight?: Record<string, number>;
  /** Topes que comparten varias fichas. */
  shared?: Array<{ ids: string[]; max: number }>;
  /** Fichas obligatorias que la app todavía no tiene: ocupan su lugar en el total. */
  absent?: number;
  /** Escuadra inicial cuando no basta con una de cada ficha. */
  start?: Record<string, number>;
}

const RULES: Record<string, RosterRule> = {
  "angels-of-death": { leaders: ["aod-captain", "aod-assault-sgt"], repeatable: ["aod-intercessor-warrior", "aod-assault-warrior"] },
  battleclade: { leaders: ["bc-technoarcheologist"], repeatable: ["bc-combat-servitor"], max: { "bc-gun-servitor": 2 } },
  "blades-of-khaine": {
    leaders: ["bok-dire-avenger-exarch", "bok-banshee-exarch", "bok-scorpion-exarch"],
    repeatable: ["bok-dire-avenger-warrior", "bok-banshee-warrior", "bok-scorpion-warrior"],
  },
  blooded: {
    leaders: ["bl-chieftain"],
    max: { "bl-gunner": 3 },
    weight: { "bl-enforcer": 2, "bl-ogryn": 2 },
    shared: [{ ids: ["bl-gunner", "bl-sharpshooter"], max: 3 }],
  },
  "brood-brothers": {
    leaders: ["bb-commander"],
    max: { "bb-gunner": 3 },
    weight: { "bb-magus": 2, "bb-primus": 2, "bb-patriarch": 3 },
    shared: [
      { ids: ["bb-magus", "bb-primus", "bb-patriarch"], max: 1 },
      { ids: ["bb-gunner", "bb-sniper"], max: 3 },
    ],
  },
  "canoptek-circle": { leaders: ["canoptek-geomancer"], max: { "canoptek-tomb-crawler": 2, "canoptek-warrior": 3 } },
  "celestian-insidiants": { leaders: ["celestian-superior"] },
  "chaos-cult": { leaders: ["chaos-cult-demagogue"], max: { "chaos-cult-blessed-blade": 2, "chaos-cult-devotee": 9 } },
  "corsair-voidscarred": { leaders: ["corsair-felarch"] },
  "death-korps": { leaders: ["death-korps-watchmaster"], repeatable: ["death-korps-trooper"], max: { "death-korps-gunner": 4 } },
  deathwatch: { leaders: ["sargento-vigia"] },
  "elucidian-starstriders": { leaders: ["elucia-vhane"], max: { voidsman: 4 } },
  "exaction-squad": { leaders: ["proctor-exactant"], repeatable: ["vigilant"], max: { gunner: 2, subductor: 4 } },
  "exodite-dragon-masters": { leaders: ["clanblade"], max: { drakolithe: 2 } },
  "farstalker-kinband": { leaders: ["kill-broker"], repeatable: ["warrior"], max: { hound: 2 } },
  "fellgor-ravagers": { leaders: ["ironhorn"] },
  "gellerpox-infected": {
    leaders: ["gellerpox-vulgrar"],
    max: { "gellerpox-glitchling": 4, "gellerpox-mutant": 3, "gellerpox-cursemite": 4, "gellerpox-sludge-grub": 4 },
    weight: { "gellerpox-cursemite": 0, "gellerpox-sludge-grub": 0 },
    shared: [{ ids: ["gellerpox-cursemite", "gellerpox-sludge-grub"], max: 4 }],
  },
  goremongers: { leaders: ["goremonger-blood-herald"], repeatable: ["goremonger-aspirant"] },
  "hand-of-the-archon": { leaders: ["hota-archsybarite"], repeatable: ["hota-agent"] },
  "hearthkyn-salvagers": { leaders: ["hearthkyn-theyn"], max: { "hearthkyn-gunner": 3 } },
  "hernkyn-yaegirs": { leaders: ["yaegir-theyn"], repeatable: ["yaegir-warrior"] },
  "hierotek-circle": {
    leaders: ["hierotek-chronomancer", "hierotek-psychomancer", "hierotek-technomancer"],
    repeatable: ["hierotek-immortal-guardian"],
    absent: 2,
  },
  "hunter-clade": {
    leaders: ["hunter-ruststalker-princeps", "hunter-infiltrator-princeps", "hunter-ranger-alpha"],
    repeatable: ["hunter-infiltrator-warrior", "hunter-ruststalker-warrior"],
    max: { "hunter-ranger-gunner": 3 },
    shared: [
      { ids: ["hunter-infiltrator-warrior", "hunter-ruststalker-warrior", "hunter-ranger-gunner"], max: 7 },
      {
        ids: ["hunter-ruststalker-princeps", "hunter-infiltrator-princeps", "hunter-infiltrator-warrior", "hunter-ruststalker-warrior"],
        max: 5,
      },
    ],
  },
  "imperial-navy-breachers": { leaders: ["breachers-sergeant-at-arms"], repeatable: ["breachers-armsman"], max: { "breachers-gunner": 2 } },
  "inquisitorial-agents": { leaders: ["inquisitorial-interrogator"], max: { "inquisitorial-gun-servitor": 2 } },
  kasrkin: {
    leaders: ["sargento-kasrkin"],
    repeatable: ["soldado-kasrkin"],
    max: { "artillero-kasrkin": 4 },
    shared: [{ ids: ["artillero-kasrkin", "francotirador-kasrkin"], max: 4 }],
    start: { "artillero-kasrkin": 3 },
  },
  kommandos: { leaders: ["kommandos-boss-nob"], weight: { "kommandos-grot": 0.5 } },
  legionaries: { leaders: ["legionaries-aspiring-champion", "legionaries-chosen"], repeatable: ["legionaries-warrior"] },
  mandrakes: { leaders: ["mandrakes-nightfiend"], repeatable: ["mandrakes-warrior"] },
  "nemesis-claw": { leaders: ["nemesis-claw-visionary"], repeatable: ["nemesis-claw-warrior"] },
  novitiates: { leaders: ["novitiates-superior"], repeatable: ["novitiates-militant"], max: { "novitiates-purgatus": 2 } },
  pathfinders: { leaders: ["pathfinders-shasui"], max: { "pathfinders-weapons-expert": 2 } },
  "phobos-strike-team": { leaders: ["infiltrator-sergeant", "incursor-sergeant", "reiver-sergeant"] },
  "plague-marines": { leaders: ["champion"] },
  ratlings: { leaders: ["fixer"], max: { bullgryn: 3, ogryn: 3 }, shared: [{ ids: ["bullgryn", "ogryn"], max: 3 }] },
  raveners: { leaders: ["ravener-prime"], repeatable: ["ravener-warrior"] },
  sanctifiers: { leaders: ["confessor"], max: { missionary: 2 } },
  "scout-squad": { leaders: ["sergeant"], repeatable: ["warrior"], max: { "heavy-gunner": 2 } },
  "spectre-squad": { leaders: ["veteran-sergeant"], repeatable: ["trooper"], absent: 1 },
  "tempestus-aquilons": { leaders: ["tempestor"], absent: 1 },
  "vespid-stingwings": { leaders: ["strain-leader"], repeatable: ["warrior"] },
  "void-dancer-troupe": { leaders: ["lead-player"], repeatable: ["player-kiss", "player-caress"] },
  warpcoven: {
    leaders: [],
    repeatable: ["warpcoven-rubrica-guerrero", "warpcoven-tzaangor-guerrero"],
    max: { "warpcoven-hechicero": 3 },
    weight: { "warpcoven-tzaangor-campeon": 0.5, "warpcoven-tzaangor-guerrero": 0.5, "warpcoven-tzaangor-portaicono": 0.5 },
  },
  "wolf-scouts": { leaders: ["wolf-scouts-lider-manada"], repeatable: ["wolf-scouts-cazador"] },
  "wrecka-krew": {
    leaders: ["wrecka-krew-nob-jefe"],
    repeatable: ["wrecka-krew-luchador", "wrecka-krew-artillero-kazatanques"],
    max: { "wrecka-krew-garrapato-bomba": 2 },
    start: { "wrecka-krew-garrapato-bomba": 2 },
  },
  wyrmblade: {
    leaders: [],
    max: { "wyrmblade-neofito-artillero": 2 },
    weight: { "wyrmblade-kelermorph": 2, "wyrmblade-locus": 2, "wyrmblade-sanctus-francotirador": 2, "wyrmblade-sanctus-garra": 2 },
    shared: [
      { ids: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"], max: 2 },
    ],
    absent: 1,
  },
  "xv26-stealth-battlesuits": { leaders: ["xv26-shasvre"], repeatable: ["xv26-infiltrator"], absent: 2 },
};

/** Cuántos lleva de cada ficha. */
export type Squad = Readonly<Record<string, number>>;

const ruleOf = (faction: FactionData): RosterRule => RULES[faction.id] ?? { leaders: [] };

export const absentOperatives = (faction: FactionData): number => ruleOf(faction).absent ?? 0;

export const squadCapacity = (faction: FactionData): number => faction.teamSize - absentOperatives(faction);

export const squadCount = (squad: Squad): number => Object.values(squad).reduce((sum, count) => sum + count, 0);

/** Selecciones ocupadas: no siempre coincide con el número de miniaturas. */
export function squadSelections(faction: FactionData, squad: Squad): number {
  const weight = ruleOf(faction).weight ?? {};
  return Object.entries(squad).reduce((sum, [id, count]) => sum + count * (weight[id] ?? 1), 0);
}

export const selectionWeight = (faction: FactionData, id: string): number => ruleOf(faction).weight?.[id] ?? 1;

export function operativeMax(faction: FactionData, id: string): number {
  const { repeatable, max } = ruleOf(faction);
  return repeatable?.includes(id) ? Infinity : (max?.[id] ?? 1);
}

export type AddBlock = "full" | "max" | "leader" | "shared";

/** Por qué no cabe uno más; null si cabe. */
export function whyNotAdd(faction: FactionData, squad: Squad, id: string): AddBlock | null {
  const { leaders, shared = [] } = ruleOf(faction);
  const total = (ids: string[]) => ids.reduce((sum, key) => sum + (squad[key] ?? 0), 0);
  if ((squad[id] ?? 0) >= operativeMax(faction, id)) return "max";
  if (leaders.includes(id) && total(leaders) >= 1) return "leader";
  if (shared.some(({ ids, max }) => ids.includes(id) && total(ids) >= max)) return "shared";
  return squadSelections(faction, squad) + selectionWeight(faction, id) > squadCapacity(faction) ? "full" : null;
}

export const leaderToReplace = (faction: FactionData, squad: Squad): string | undefined =>
  ruleOf(faction).leaders.find((id) => squad[id]);

/** Escuadra legal de arranque: un líder, una de cada ficha y soldados repetidos hasta completar. */
export function defaultSquad(faction: FactionData): Squad {
  const { start = {} } = ruleOf(faction);
  const ids = faction.operatives.map((op) => op.id);
  const squad: Record<string, number> = {};
  const add = (id: string): boolean => {
    if (whyNotAdd(faction, squad, id)) return false;
    squad[id] = (squad[id] ?? 0) + 1;
    return true;
  };
  for (const id of ids) {
    if (selectionWeight(faction, id) === 0) continue;
    for (let i = 0; i < (start[id] ?? 1); i += 1) add(id);
  }
  for (const canRepeat of [(id: string) => operativeMax(faction, id) !== Infinity, () => true]) {
    let hasGrown = true;
    while (hasGrown) {
      hasGrown = false;
      for (const id of ids) {
        if (selectionWeight(faction, id) > 0 && squad[id] && canRepeat(id) && add(id)) hasGrown = true;
      }
    }
  }
  return squad;
}
