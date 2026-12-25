import { FACTION_MAP } from "./factions";

/**
 * Lo que las reglas propias de un equipo dejan repetir como mucho en una misma tirada, sumando las que
 * pueden coincidir: dados sueltos y grupos de dados con un mismo resultado. "any" es sin tope.
 * Sale de las páginas oficiales (Wahapedia, kill-team3, consultadas el 22 de diciembre de 2026) y cuenta
 * las reglas que dan Equilibrado, Incesante o Implacable y las que dan Repetición de mando por 0 PM.
 * La app no comprueba las condiciones de cada regla: las decide quien juega.
 */
export type TeamReroll = "any" | { single: number; sameResult: number };

const ONE: TeamReroll = { single: 1, sameResult: 0 };
const TWO: TeamReroll = { single: 2, sameResult: 0 };
const SAME: TeamReroll = { single: 0, sameResult: 1 };
const SAME_AND_ONE: TeamReroll = { single: 1, sameResult: 1 };
const SAME_AND_TWO: TeamReroll = { single: 2, sameResult: 1 };

/** null: el equipo no tiene ninguna regla para repetir esos dados. */
const TEAM_REROLLS: Readonly<Record<string, Record<"attack" | "defense", TeamReroll | null>>> = {
  "angels-of-death": { attack: ONE, defense: null },
  battleclade: { attack: SAME_AND_ONE, defense: null },
  "blades-of-khaine": { attack: SAME_AND_ONE, defense: SAME },
  blooded: { attack: "any", defense: "any" },
  "brood-brothers": { attack: "any", defense: null },
  "canoptek-circle": { attack: SAME, defense: SAME },
  "celestian-insidiants": { attack: "any", defense: TWO },
  "chaos-cult": { attack: null, defense: ONE },
  "corsair-voidscarred": { attack: "any", defense: TWO },
  "death-korps": { attack: "any", defense: "any" },
  deathwatch: { attack: "any", defense: ONE },
  "elucidian-starstriders": { attack: "any", defense: ONE },
  "exaction-squad": { attack: "any", defense: ONE },
  "exodite-dragon-masters": { attack: "any", defense: null },
  "farstalker-kinband": { attack: "any", defense: null },
  "fellgor-ravagers": { attack: "any", defense: null },
  "gellerpox-infected": { attack: ONE, defense: ONE },
  goremongers: { attack: "any", defense: "any" },
  "hand-of-the-archon": { attack: "any", defense: { single: 1, sameResult: 2 } },
  "hearthkyn-salvagers": { attack: "any", defense: ONE },
  "hernkyn-yaegirs": { attack: SAME_AND_ONE, defense: ONE },
  "hierotek-circle": { attack: SAME_AND_ONE, defense: null },
  "hunter-clade": { attack: SAME, defense: null },
  "imperial-navy-breachers": { attack: SAME, defense: SAME_AND_TWO },
  "inquisitorial-agents": { attack: "any", defense: SAME_AND_TWO },
  kasrkin: { attack: "any", defense: TWO },
  kommandos: { attack: ONE, defense: null },
  "legion-of-the-damned": { attack: "any", defense: null },
  legionaries: { attack: SAME_AND_ONE, defense: null },
  mandrakes: { attack: ONE, defense: null },
  murderwing: { attack: ONE, defense: ONE },
  "nemesis-claw": { attack: "any", defense: null },
  "nobz-mob": { attack: ONE, defense: "any" },
  novitiates: { attack: SAME_AND_ONE, defense: ONE },
  pathfinders: { attack: ONE, defense: null },
  "phobos-strike-team": { attack: TWO, defense: ONE },
  "plague-marines": { attack: SAME, defense: null },
  ratlings: { attack: TWO, defense: null },
  raveners: { attack: SAME_AND_ONE, defense: SAME_AND_ONE },
  sanctifiers: { attack: "any", defense: SAME },
  "scout-squad": { attack: "any", defense: ONE },
  "spectre-squad": { attack: "any", defense: null },
  "tempestus-aquilons": { attack: "any", defense: TWO },
  "vespid-stingwings": { attack: SAME_AND_TWO, defense: null },
  "void-dancer-troupe": { attack: TWO, defense: TWO },
  warpcoven: { attack: SAME_AND_ONE, defense: "any" },
  "wolf-scouts": { attack: "any", defense: TWO },
  "wrecka-krew": { attack: ONE, defense: ONE },
  wyrmblade: { attack: "any", defense: null },
  "xv26-stealth-battlesuits": { attack: ONE, defense: null },
};

/** No toleréis al xenos (Vigías) solo da Implacable contra Xenos: contra el resto quedan Incesante y Equilibrado. */
export function teamReroll(factionId: string, dice: "attack" | "defense", rivalFactionId?: string): TeamReroll | null {
  const rival = rivalFactionId ? FACTION_MAP[rivalFactionId]?.allegiance : undefined;
  if (factionId === "deathwatch" && dice === "attack" && rival && rival !== "Xenos") return SAME_AND_ONE;
  const team = TEAM_REROLLS[factionId];
  return team ? team[dice] : "any";
}

/** `results`: lo que había salido en cada dado que se repite, contando los ya repetidos en esta tirada. */
export function teamRerollFits(team: TeamReroll, results: number[]): boolean {
  if (team === "any") return true;
  const groups = [1, 2, 3, 4, 5, 6].map((value) => results.filter((result) => result === value).length);
  const loose = groups.sort((a, b) => b - a).slice(team.sameResult);
  return loose.reduce((sum, size) => sum + size, 0) <= team.single;
}

export function teamRerollText(team: TeamReroll): string {
  if (team === "any") return "Repite solo los dados que permita la regla que uses.";
  const parts: string[] = [];
  if (team.sameResult > 0) {
    parts.push(`los dados de ${team.sameResult === 1 ? "un mismo resultado" : `${team.sameResult} resultados`}`);
  }
  if (team.single > 0) {
    parts.push(`${team.single} ${team.single === 1 ? "dado" : "dados"}${team.sameResult > 0 ? " más" : ""}`);
  }
  return `En cada tirada, las reglas de este equipo repiten como mucho ${parts.join(" y ")}.`;
}
