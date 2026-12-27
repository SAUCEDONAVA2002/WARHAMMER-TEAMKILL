import type { FactionData } from "../types/game";

/**
 * Composición de cada comando según su lista oficial (Wahapedia, kill-team3, consultada el 22 de
 * diciembre de 2026). El total de cada equipo es `teamSize`. Lo que no aparece aquí se lleva una vez.
 */
interface RosterRule {
  /** Solo uno de ellos puede ir en el comando. */
  leaders: string[];
  /** Al menos una de estas fichas va en el comando: su lugar no lo puede ocupar nadie más. */
  required?: string[];
  /** Sin tope propio: completan el comando. */
  repeatable?: string[];
  max?: Record<string, number>;
  /** Cuántas selecciones ocupa cada uno, si no es una. */
  weight?: Record<string, number>;
  /** Topes que comparten varias fichas. Cuentan miniaturas o, con `bySelections`, los lugares que ocupan. */
  shared?: Array<{ ids: string[]; max: number; bySelections?: true }>;
  /** Fichas obligatorias y cuántas lleva de cada una: su lugar no lo puede ocupar nadie más. */
  fixed?: Record<string, number>;
  /** Fichas que solo van si el comando también lleva otra. */
  needs?: Record<string, string>;
  /** Requisados: salen de un solo grupo y, con alguno dentro, las fichas de `once` van una vez. */
  requisition?: { groups: string[][]; once: string[] };
  /** Aparecen durante la partida: no se eligen al armar el comando. */
  inPlayOnly?: string[];
  /** Fichas obligatorias que la app todavía no tiene: ocupan su lugar en el total. */
  absent?: number;
  /** Escuadra inicial cuando no basta con una de cada ficha. */
  start?: Record<string, number>;
}

const RULES: Record<string, RosterRule> = {
  "angels-of-death": {
    leaders: ["aod-captain", "aod-assault-sgt", "angels-of-death-intercessor-sergeant"],
    repeatable: ["aod-intercessor-warrior", "aod-assault-warrior"],
  },
  battleclade: {
    leaders: ["bc-technoarcheologist"],
    repeatable: ["bc-combat-servitor"],
    max: { "bc-gun-servitor": 2 },
    fixed: { "bc-underseer": 1 },
  },
  "blades-of-khaine": {
    leaders: ["bok-dire-avenger-exarch", "bok-banshee-exarch", "bok-scorpion-exarch"],
    repeatable: ["bok-dire-avenger-warrior", "bok-banshee-warrior", "bok-scorpion-warrior"],
  },
  blooded: {
    leaders: ["bl-chieftain"],
    max: { "bl-gunner": 3 },
    weight: { "bl-enforcer": 2, "bl-ogryn": 2 },
    repeatable: ["bl-trooper"],
    shared: [
      { ids: ["bl-gunner", "bl-sharpshooter"], max: 3 },
      { ids: ["bl-brimstone-grenadier", "bl-butcher", "bl-commsman", "bl-corpseman", "bl-flenser", "bl-gunner", "bl-sharpshooter", "bl-thug", "bl-trench-sweeper"], max: 9 },
    ],
  },
  "brood-brothers": {
    leaders: ["bb-commander"],
    repeatable: ["brood-brothers-trooper"],
    max: { "bb-gunner": 3, "brood-brothers-psychic-familiar": 2 },
    weight: { "bb-magus": 2, "bb-primus": 2, "bb-patriarch": 3, "brood-brothers-psychic-familiar": 0.5 },
    shared: [
      { ids: ["bb-magus", "bb-primus", "bb-patriarch"], max: 1 },
      { ids: ["bb-gunner", "bb-sniper"], max: 3 },
      { ids: ["bb-magus", "bb-primus", "bb-patriarch", "brood-brothers-psychic-familiar"], max: 3, bySelections: true },
      {
        ids: [
          "bb-gunner",
          "bb-sapper",
          "bb-sniper",
          "bb-knife-fighter",
          "brood-brothers-agitator",
          "brood-brothers-iconward",
          "brood-brothers-medic",
          "brood-brothers-veteran",
          "brood-brothers-vox-operator",
        ],
        max: 9,
      },
    ],
  },
  "canoptek-circle": { leaders: ["canoptek-geomancer"], max: { "canoptek-tomb-crawler": 2, "canoptek-warrior": 3 } },
  "celestian-insidiants": {
    leaders: ["celestian-superior"],
    repeatable: ["celestian-insidiants-warrior"],
    max: { "celestian-insidiants-cremator": 2 },
  },
  "chaos-cult": {
    leaders: ["chaos-cult-demagogue"],
    max: { "chaos-cult-blessed-blade": 2, "chaos-cult-devotee": 9 },
    inPlayOnly: ["chaos-cult-mutant", "chaos-cult-torment"],
  },
  "corsair-voidscarred": { leaders: ["corsair-felarch"], repeatable: ["corsair-warrior"] },
  "death-korps": {
    leaders: ["death-korps-watchmaster"],
    repeatable: ["death-korps-trooper"],
    max: { "death-korps-gunner": 4 },
    shared: [{ ids: ["death-korps-bruiser", "death-korps-confidant", "death-korps-medic", "death-korps-sapper", "death-korps-sniper", "death-korps-gunner", "death-korps-spotter", "death-korps-veteran", "death-korps-vox-operator", "death-korps-zealot"], max: 9 }],
  },
  deathwatch: {
    leaders: ["sargento-vigia"],
    shared: [{ ids: ["bombardero", "deathwatch-breacher", "deathwatch-horde-slayer"], max: 1 }],
  },
  "elucidian-starstriders": { leaders: ["elucia-vhane"], max: { voidsman: 4 } },
  "exaction-squad": { leaders: ["proctor-exactant"], repeatable: ["vigilant"], max: { gunner: 2, subductor: 4 } },
  "exodite-dragon-masters": { leaders: ["clanblade"], max: { drakolithe: 2 } },
  "farstalker-kinband": { leaders: ["kill-broker"], repeatable: ["warrior"], max: { hound: 2 } },
  "fellgor-ravagers": { leaders: ["ironhorn"], repeatable: ["warrior"] },
  "gellerpox-infected": {
    leaders: ["gellerpox-vulgrar"],
    max: { "gellerpox-glitchling": 4, "gellerpox-mutant": 3, "gellerpox-cursemite": 4, "gellerpox-sludge-grub": 4, "gellerpox-eyestinger-swarm": 4 },
    weight: { "gellerpox-cursemite": 0, "gellerpox-sludge-grub": 0, "gellerpox-eyestinger-swarm": 0 },
    shared: [{ ids: ["gellerpox-cursemite", "gellerpox-sludge-grub", "gellerpox-eyestinger-swarm"], max: 4 }],
  },
  goremongers: { leaders: ["goremonger-blood-herald"], repeatable: ["goremonger-aspirant"] },
  "hand-of-the-archon": { leaders: ["hota-archsybarite"], repeatable: ["hota-agent"] },
  "hearthkyn-salvagers": { leaders: ["hearthkyn-theyn"], repeatable: ["hearthkyn-warrior"], max: { "hearthkyn-gunner": 3 } },
  "hernkyn-yaegirs": { leaders: ["yaegir-theyn"], repeatable: ["yaegir-warrior"] },
  "hierotek-circle": {
    leaders: ["hierotek-chronomancer", "hierotek-psychomancer", "hierotek-technomancer"],
    repeatable: ["hierotek-immortal-guardian", "hierotek-deathmark"],
    fixed: { "hierotek-plasmacyte-accelerator": 1, "hierotek-plasmacyte-reanimator": 1 },
  },
  "hunter-clade": {
    leaders: ["hunter-ruststalker-princeps", "hunter-infiltrator-princeps", "hunter-ranger-alpha", "hunter-vanguard-alpha"],
    repeatable: ["hunter-infiltrator-warrior", "hunter-ruststalker-warrior", "hunter-ranger-warrior", "hunter-vanguard-warrior"],
    max: { "hunter-ranger-gunner": 3, "hunter-vanguard-gunner": 3 },
    shared: [
      { ids: ["hunter-infiltrator-warrior", "hunter-ruststalker-warrior", "hunter-ranger-gunner", "hunter-vanguard-gunner"], max: 7 },
      { ids: ["hunter-ranger-gunner", "hunter-vanguard-gunner"], max: 3 },
      { ids: ["hunter-ranger-diktat", "hunter-vanguard-diktat"], max: 1 },
      { ids: ["hunter-ranger-surveyor", "hunter-vanguard-surveyor"], max: 1 },
      {
        ids: ["hunter-ruststalker-princeps", "hunter-infiltrator-princeps", "hunter-infiltrator-warrior", "hunter-ruststalker-warrior"],
        max: 5,
      },
    ],
  },
  "imperial-navy-breachers": {
    leaders: ["breachers-sergeant-at-arms"],
    repeatable: ["breachers-armsman"],
    max: { "breachers-gunner": 2 },
    weight: { "breachers-cat-unit": 0.5, "breachers-gheistskull": 0.5 },
    needs: { "breachers-cat-unit": "breachers-surveyor", "breachers-gheistskull": "breachers-void-jammer" },
  },
  "inquisitorial-agents": {
    leaders: ["inquisitorial-interrogator"],
    repeatable: ["inquisitorial-agents-prosecutor", "inquisitorial-agents-witchseeker", "inquisitorial-agents-vigilator", "inquisitorial-agents-scion-trooper"],
    max: { "inquisitorial-gun-servitor": 2, "inquisitorial-agents-scion-gunner": 2 },
    fixed: { "inquisitorial-tome-skull": 1 },
    shared: [{ ids: ["inquisitorial-agents-prosecutor", "inquisitorial-agents-witchseeker", "inquisitorial-agents-vigilator", "inquisitorial-agents-scion-medic", "inquisitorial-agents-scion-trooper", "inquisitorial-agents-scion-gunner", "inquisitorial-agents-scion-vox"], max: 5 }],
    requisition: {
      groups: [
        ["inquisitorial-agents-prosecutor", "inquisitorial-agents-witchseeker", "inquisitorial-agents-vigilator"],
        ["inquisitorial-agents-scion-medic", "inquisitorial-agents-scion-trooper", "inquisitorial-agents-scion-gunner", "inquisitorial-agents-scion-vox"],
      ],
      once: ["inquisitorial-gun-servitor"],
    },
    start: { "inquisitorial-agents-prosecutor": 0, "inquisitorial-agents-witchseeker": 0, "inquisitorial-agents-vigilator": 0, "inquisitorial-agents-scion-medic": 0, "inquisitorial-agents-scion-trooper": 0, "inquisitorial-agents-scion-gunner": 0, "inquisitorial-agents-scion-vox": 0 },
  },
  kasrkin: {
    leaders: ["sargento-kasrkin"],
    repeatable: ["soldado-kasrkin"],
    max: { "artillero-kasrkin": 4 },
    shared: [{ ids: ["artillero-kasrkin", "francotirador-kasrkin"], max: 4 }],
    start: { "artillero-kasrkin": 3 },
  },
  kommandos: { leaders: ["kommandos-boss-nob"], repeatable: ["kommandos-boy"], weight: { "kommandos-grot": 0.5, "kommandos-bomb-squig": 0.5 } },
  "legion-of-the-damned": { leaders: ["legion-of-the-damned-sergeant"], repeatable: ["legion-of-the-damned-spectral-legionnaire"] },
  legionaries: { leaders: ["legionaries-aspiring-champion", "legionaries-chosen"], repeatable: ["legionaries-warrior"] },
  mandrakes: { leaders: ["mandrakes-nightfiend"], repeatable: ["mandrakes-warrior"] },
  murderwing: { leaders: ["murderwing-chaos-lord"], repeatable: ["murderwing-raptor"] },
  "nemesis-claw": { leaders: ["nemesis-claw-visionary"], repeatable: ["nemesis-claw-warrior"] },
  "nobz-mob": {
    leaders: ["nobz-mob-killa-boss"],
    repeatable: ["nobz-mob-boss-nob"],
    fixed: { "nobz-mob-bomb-grot": 1, "nobz-mob-knife-grot": 1, "nobz-mob-gun-grot": 1 },
  },
  novitiates: { leaders: ["novitiates-superior"], repeatable: ["novitiates-militant"], max: { "novitiates-purgatus": 2 } },
  pathfinders: {
    leaders: ["pathfinders-shasui"],
    repeatable: ["pathfinders-shasla"],
    max: { "pathfinders-weapons-expert": 2 },
    weight: { "pathfinders-mb3-recon-drone": 2 },
  },
  "phobos-strike-team": {
    leaders: ["infiltrator-sergeant", "incursor-sergeant", "reiver-sergeant"],
    repeatable: ["infiltrator-warrior", "incursor-warrior", "reiver-warrior"],
  },
  "plague-marines": { leaders: ["champion"] },
  ratlings: {
    leaders: ["fixer"],
    repeatable: ["ratlings-sniper"],
    max: { bullgryn: 3, ogryn: 3 },
    shared: [{ ids: ["bullgryn", "ogryn"], max: 3 }],
  },
  raveners: { leaders: ["ravener-prime"], repeatable: ["ravener-warrior"] },
  sanctifiers: { leaders: ["confessor"], max: { missionary: 2, "sanctifiers-preacher": 4 }, fixed: { cherub: 1 } },
  "scout-squad": { leaders: ["sergeant"], repeatable: ["warrior"], max: { "heavy-gunner": 2 } },
  "spectre-squad": {
    leaders: ["veteran-sergeant"],
    repeatable: ["trooper"],
    fixed: { "spectre-squad-vox-relay-beacon": 1 },
  },
  "tempestus-aquilons": {
    leaders: ["tempestor"],
    repeatable: ["tempestus-aquilons-trooper"],
    fixed: { "tempestus-aquilons-servo-sentry": 1 },
  },
  "vespid-stingwings": { leaders: ["strain-leader"], repeatable: ["warrior"], fixed: { "oversight-drone": 1 } },
  "void-dancer-troupe": { leaders: ["lead-player"], repeatable: ["player-kiss", "player-caress", "player-neuro"] },
  warpcoven: {
    leaders: [],
    repeatable: ["warpcoven-rubrica-guerrero", "warpcoven-tzaangor-guerrero"],
    required: ["warpcoven-hechicero", "warpcoven-hechicero-tempyrion", "warpcoven-hechicero-fuego"],
    start: { "warpcoven-hechicero-tempyrion": 0, "warpcoven-hechicero-fuego": 0 },
    weight: { "warpcoven-tzaangor-campeon": 0.5, "warpcoven-tzaangor-guerrero": 0.5, "warpcoven-tzaangor-portaicono": 0.5, "warpcoven-tzaangor-cornista": 0.5 },
  },
  "wolf-scouts": {
    leaders: ["wolf-scouts-lider-manada"],
    repeatable: ["wolf-scouts-cazador"],
    fixed: { "wolf-scouts-lobo-fenrisiano": 1 },
  },
  "wrecka-krew": {
    leaders: ["wrecka-krew-nob-jefe"],
    repeatable: ["wrecka-krew-luchador", "wrecka-krew-artillero-kazatanques"],
    fixed: { "wrecka-krew-garrapato-bomba": 2 },
  },
  wyrmblade: {
    leaders: ["wyrmblade-neofito-lider"],
    repeatable: ["wyrmblade-neofito-guerrero"],
    max: { "wyrmblade-neofito-artillero": 2, "wyrmblade-neofito-pesado": 2 },
    weight: { "wyrmblade-kelermorph": 2, "wyrmblade-locus": 2, "wyrmblade-sanctus-francotirador": 2, "wyrmblade-sanctus-garra": 2 },
    shared: [
      { ids: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"], max: 2 },
    ],
  },
  "xv26-stealth-battlesuits": {
    leaders: ["xv26-shasvre"],
    repeatable: ["xv26-infiltrator"],
    fixed: { "xv26-stealth-battlesuits-gun-drone": 1, "xv26-stealth-battlesuits-marker-drone": 1 },
  },
};

/** Cuántos lleva de cada ficha. */
export type Squad = Readonly<Record<string, number>>;

const ruleOf = (faction: FactionData): RosterRule => RULES[faction.id] ?? { leaders: [] };

export const absentOperatives = (faction: FactionData): number => ruleOf(faction).absent ?? 0;

export const squadCapacity = (faction: FactionData): number => faction.teamSize - absentOperatives(faction);

/** Fichas entre las que el comando debe llevar una, si no lleva ninguna. */
export function missingRequired(faction: FactionData, squad: Squad): string[] {
  const required = ruleOf(faction).required ?? [];
  return required.some((id) => squad[id]) ? [] : required;
}

/** Fichas que piden las que ya van en el comando y no están. */
export function missingPartners(faction: FactionData, squad: Squad): string[] {
  return Object.entries(ruleOf(faction).needs ?? {}).flatMap(([id, partner]) => (squad[id] && !squad[partner] ? [partner] : []));
}

export const squadCount = (squad: Squad): number => Object.values(squad).reduce((sum, count) => sum + count, 0);

/** Selecciones ocupadas: no siempre coincide con el número de miniaturas. */
export function squadSelections(faction: FactionData, squad: Squad): number {
  const weight = ruleOf(faction).weight ?? {};
  return Object.entries(squad).reduce((sum, [id, count]) => sum + count * (weight[id] ?? 1), 0);
}

export const selectionWeight = (faction: FactionData, id: string): number => ruleOf(faction).weight?.[id] ?? 1;

export function operativeMax(faction: FactionData, id: string): number {
  const { repeatable, max, fixed, inPlayOnly } = ruleOf(faction);
  if (inPlayOnly?.includes(id)) return 0;
  return repeatable?.includes(id) ? Infinity : (max?.[id] ?? fixed?.[id] ?? 1);
}

/** Lugares que esperan a las fichas obligatorias que faltan en la escuadra. */
function reservedSelections(faction: FactionData, squad: Squad): number {
  const { fixed = {} } = ruleOf(faction);
  const [first] = missingRequired(faction, squad);
  const missing = first ? selectionWeight(faction, first) : 0;
  return Object.entries(fixed).reduce(
    (sum, [id, count]) => sum + Math.max(0, count - (squad[id] ?? 0)) * selectionWeight(faction, id),
    missing,
  );
}

export type AddBlock = "full" | "max" | "leader" | "shared" | "reserved" | "needs" | "requisition" | "inPlayOnly";

/** Por qué no cabe uno más; null si cabe. */
export function whyNotAdd(faction: FactionData, squad: Squad, id: string): AddBlock | null {
  const { leaders, shared = [], inPlayOnly, needs, requisition } = ruleOf(faction);
  const next = { ...squad, [id]: (squad[id] ?? 0) + 1 };
  const total = (ids: string[], bySelections = false) =>
    ids.reduce((sum, key) => sum + (next[key] ?? 0) * (bySelections ? selectionWeight(faction, key) : 1), 0);
  if (inPlayOnly?.includes(id)) return "inPlayOnly";
  if (next[id] > operativeMax(faction, id)) return "max";
  if (leaders.includes(id) && total(leaders) > 1) return "leader";
  if (shared.some(({ ids, max, bySelections }) => ids.includes(id) && total(ids, bySelections) > max)) return "shared";
  const partner = needs?.[id];
  if (partner && !squad[partner]) return "needs";
  const requisitioned = requisition?.groups.filter((group) => group.some((key) => next[key])).length ?? 0;
  if (requisitioned > 1 || (requisitioned === 1 && requisition?.once.some((key) => (next[key] ?? 0) > 1))) return "requisition";
  const used = squadSelections(faction, next);
  if (used > squadCapacity(faction)) return "full";
  return used + reservedSelections(faction, next) > squadCapacity(faction) ? "reserved" : null;
}

export const leaderToReplace = (faction: FactionData, squad: Squad): string | undefined =>
  ruleOf(faction).leaders.find((id) => squad[id]);

/** Escuadra legal de arranque: las obligatorias, un líder, una de cada ficha y soldados repetidos hasta completar. */
export function defaultSquad(faction: FactionData): Squad {
  const { start = {}, fixed = {} } = ruleOf(faction);
  const ids = faction.operatives.map((op) => op.id);
  const squad: Record<string, number> = {};
  const add = (id: string): boolean => {
    if (whyNotAdd(faction, squad, id)) return false;
    squad[id] = (squad[id] ?? 0) + 1;
    return true;
  };
  for (const [id, count] of Object.entries(fixed)) {
    for (let i = 0; i < count; i += 1) add(id);
  }
  for (const id of ids) {
    if (selectionWeight(faction, id) === 0 || fixed[id]) continue;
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
