/**
 * Equipos sin ninguna regla propia para repetir dados, según sus páginas oficiales (Wahapedia,
 * kill-team3, consultadas el 22 de diciembre de 2026). A los demás se les ofrece "Otra regla de mi
 * equipo": la app no comprueba las condiciones de cada regla, las decide quien juega.
 */
const NO_ATTACK_REROLL = new Set(["chaos-cult"]);

const NO_DEFENSE_REROLL = new Set([
  "angels-of-death",
  "battleclade",
  "brood-brothers",
  "exodite-dragon-masters",
  "farstalker-kinband",
  "fellgor-ravagers",
  "hierotek-circle",
  "hunter-clade",
  "kommandos",
  "legionaries",
  "mandrakes",
  "nemesis-claw",
  "pathfinders",
  "plague-marines",
  "ratlings",
  "spectre-squad",
  "vespid-stingwings",
  "wyrmblade",
  "xv26-stealth-battlesuits",
]);

export function teamCanReroll(factionId: string, dice: "attack" | "defense"): boolean {
  return !(dice === "attack" ? NO_ATTACK_REROLL : NO_DEFENSE_REROLL).has(factionId);
}
