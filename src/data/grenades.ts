/**
 * Granadas del equipo universal (PDF "Universal Equipment", errata de noviembre de 2026), granadas de plaga y
 * reglas propias de cada ficha, cotejadas con los PDF de reglas de equipo que cita docs/reglas.
 */
export type GrenadeKind = "frag" | "krak" | "blight" | "smoke" | "stun";

export const GRENADE_KINDS: readonly GrenadeKind[] = ["frag", "krak", "blight", "smoke", "stun"];

export const GRENADE_NAMES: Record<GrenadeKind, string> = {
  frag: "Granada frag",
  krak: "Granada krak",
  blight: "Granada de plaga",
  smoke: "Granada de humo",
  stun: "Granada aturdidora",
};

export interface GrenadeProfile {
  atk: number;
  hit: number;
  dmgNormal: number;
  dmgCrit: number;
  rules: readonly string[];
}

/** Las que se lanzan como arma a distancia. Humo y aturdidora son acciones de 1 PA. */
export const GRENADE_PROFILES: Partial<Record<GrenadeKind, GrenadeProfile>> = {
  frag: { atk: 4, hit: 4, dmgNormal: 2, dmgCrit: 4, rules: ['Alcance 6"', 'Área 2"', "Saturación"] },
  krak: { atk: 4, hit: 4, dmgNormal: 4, dmgCrit: 5, rules: ['Alcance 6"', "Penetración 1", "Saturación"] },
  blight: { atk: 4, hit: 4, dmgNormal: 2, dmgCrit: 4, rules: ['Alcance 6"', 'Área 2"', "Saturación", "Severo", "Veneno*"] },
};

export const UTILITY_GRENADE_TEXT: Partial<Record<GrenadeKind, string>> = {
  smoke:
    'Coloca un marcador a 6" o menos (visible, o sobre terreno elevado de algo visible): humo de 1" de radio sin límite de altura. Quien está completamente dentro queda oscurecido para quienes estén a más de 2", y viceversa. En la siguiente fase de estrategia tira 1D3 y retíralo tras ese número de activaciones o al acabar el punto de inflexión. No con enemigos en su zona de control.',
  stun: 'Elige un enemigo visible a 6" o menos. Él y cada otro agente a 1" o menos de él tiran 1D6: con 3+ (2+ si es blanco válido) restan 1 a su LPA hasta el final de su próxima activación. No con enemigos en su zona de control.',
};

export interface GrenadeSplit {
  id: string;
  name: string;
  grenades: Partial<Record<GrenadeKind, number>>;
}

/** Quien elige el equipo decide el reparto de sus dos granadas. */
export const GRENADE_SPLITS: Readonly<Record<string, readonly GrenadeSplit[]>> = {
  "ue-explosive-grenades": [
    { id: "frag-2", name: "2 frag", grenades: { frag: 2 } },
    { id: "frag-krak", name: "1 frag y 1 krak", grenades: { frag: 1, krak: 1 } },
    { id: "krak-2", name: "2 krak", grenades: { krak: 2 } },
  ],
  "ps-additional-utility-grenades": [
    { id: "smoke-4", name: "4 de humo", grenades: { smoke: 4 } },
    { id: "smoke-3-stun-1", name: "3 de humo y 1 aturdidora", grenades: { smoke: 3, stun: 1 } },
    { id: "smoke-2-stun-2", name: "2 de humo y 2 aturdidoras", grenades: { smoke: 2, stun: 2 } },
    { id: "smoke-1-stun-3", name: "1 de humo y 3 aturdidoras", grenades: { smoke: 1, stun: 3 } },
    { id: "stun-4", name: "4 aturdidoras", grenades: { stun: 4 } },
  ],
  "ue-utility-grenades": [
    { id: "smoke-2", name: "2 de humo", grenades: { smoke: 2 } },
    { id: "smoke-stun", name: "1 de humo y 1 aturdidora", grenades: { smoke: 1, stun: 1 } },
    { id: "stun-2", name: "2 aturdidoras", grenades: { stun: 2 } },
  ],
};

/** Equipo de facción que da granadas sin reparto. */
export const FIXED_GRENADES: Readonly<Record<string, Partial<Record<GrenadeKind, number>>>> = {
  "pm-blight-grenades": { blight: 2 },
};

export interface Grenadier {
  /** Las usa sin gastar usos del equipo, aunque nadie las haya elegido. */
  free: readonly GrenadeKind[];
  /** Con las explosivas, el Impacto mejora en 1. */
  betterHit?: boolean;
  /** Sus granadas de plaga ganan Tóxica. */
  toxic?: boolean;
  notice?: string;
}

const EXPLOSIVE: Grenadier = { free: ["frag", "krak"], betterHit: true };
const ALL_UNIVERSAL: Grenadier = { free: ["frag", "krak", "smoke", "stun"], betterHit: true };

/** Por equipo y ficha: hay fichas de equipos distintos con el mismo id. */
export const GRENADIERS: Readonly<Record<string, Readonly<Record<string, Grenadier>>>> = {
  "angels-of-death": { "aod-grenadier": EXPLOSIVE },
  "brood-brothers": { "bb-sapper": EXPLOSIVE },
  "fellgor-ravagers": {
    toxhorn: {
      free: ["stun"],
      notice: "Bomba de viruela: si el enemigo saca 3+ en la prueba, además sufre daño igual a la mitad del dado, redondeando arriba.",
    },
  },
  blooded: { "bl-brimstone-grenadier": EXPLOSIVE },
  "hearthkyn-salvagers": { "hearthkyn-grenadier": ALL_UNIVERSAL },
  "imperial-navy-breachers": { "breachers-grenadier": { free: ["frag", "krak", "stun"], betterHit: true } },
  "nobz-mob": {
    "nobz-mob-bomb-grot": {
      free: ["frag", "krak"],
      notice: "Palos explosivos: pierde esta regla tras disparar la bolsa de bombas. Compruébalo en la mesa.",
    },
  },
  pathfinders: { "pathfinders-assault-grenadier": EXPLOSIVE },
  "plague-marines": { bombardier: { free: ["blight", "krak"], betterHit: true, toxic: true } },
  "spectre-squad": { grenadier: { free: ["frag", "krak", "smoke"], betterHit: true } },
  "tempestus-aquilons": { grenadier: ALL_UNIVERSAL },
  "xv26-stealth-battlesuits": { "xv26-liberator": ALL_UNIVERSAL },
};

/** Ficha que, una vez por punto de inflexión cada una, lanza humo y aturdidora sin gastar usos. */
export const ONCE_PER_ROUND_THROWERS: Readonly<Record<string, string>> = {
  kasrkin: "soldado-kasrkin",
  "inquisitorial-agents": "inquisitorial-agents-scion-trooper",
  kommandos: "kommandos-boy",
  "scout-squad": "warrior",
};

/** Fichas que solo usan las armas de su ficha ("weapons"), no hacen acciones únicas ("actions") o ambas cosas. */
export const GRENADE_BANS: Readonly<Record<string, Readonly<Record<string, "weapons" | "actions" | "all">>>> = {
  "brood-brothers": { "bb-patriarch": "all", "brood-brothers-psychic-familiar": "all" },
  "chaos-cult": { "chaos-cult-mutant": "actions", "chaos-cult-torment": "all" },
  "elucidian-starstriders": { canid: "all" },
  "exaction-squad": { "cyber-mastiff": "all" },
  "exodite-dragon-masters": { drakolithe: "all" },
  "farstalker-kinband": { hound: "all" },
  "gellerpox-infected": { "gellerpox-glitchling": "all" },
  "hierotek-circle": { "hierotek-plasmacyte-accelerator": "all", "hierotek-plasmacyte-reanimator": "all" },
  "imperial-navy-breachers": { "breachers-cat-unit": "all", "breachers-gheistskull": "all" },
  "inquisitorial-agents": { "inquisitorial-agents-autosavant": "all", "inquisitorial-agents-mystic": "weapons" },
  kommandos: { "kommandos-bomb-squig": "all" },
  "nobz-mob": { "nobz-mob-klaw-boss": "all" },
  pathfinders: {
    "pathfinders-mb3-recon-drone": "all",
    "pathfinders-mv1-gun-drone": "all",
    "pathfinders-mv4-shield-drone": "all",
    "pathfinders-mv7-marker-drone": "all",
    "pathfinders-mv31-pulse-accelerator-drone": "all",
    "pathfinders-mv33-grav-inhibitor-drone": "all",
  },
  ratlings: { battlemutt: "all" },
  sanctifiers: { cherub: "all" },
  "spectre-squad": { "spectre-squad-vox-relay-beacon": "all" },
  "tempestus-aquilons": { "tempestus-aquilons-servo-sentry": "all" },
  "vespid-stingwings": { "oversight-drone": "all" },
  "wolf-scouts": { "wolf-scouts-lobo-fenrisiano": "all" },
  "wrecka-krew": { "wrecka-krew-garrapato-bomba": "all" },
  "xv26-stealth-battlesuits": {
    "xv26-stealth-battlesuits-gun-drone": "all",
    "xv26-stealth-battlesuits-marker-drone": "all",
  },
};
