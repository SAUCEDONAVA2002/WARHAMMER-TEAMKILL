import type { FactionPloy, OperativeState } from "../types/game";

/** Regla que deja usar un ardid por 0 PM. */
export interface PloyWaiver {
  /** Con este nombre se apunta cada uso: las que lo comparten gastan el mismo límite. */
  id: string;
  factionId: string;
  name: string;
  /** Ardides a los que vale. Sin lista, todos los de su tipo. */
  ploys?: readonly string[];
  kind?: FactionPloy["kind"];
  /** Opción del ardid a la que vale. */
  choice?: string;
  gear?: string;
  /** Agente propio que debe seguir en pie. */
  by?: string;
  /** Vale solo si el ardid se usa sobre ese agente. */
  self?: true;
  /** Condición que la app no ve: la confirma quien usa el ardid. */
  ask?: string;
  limit?: { per: "round" | "battle"; times?: number };
  /** Cuántos ardides se eligen antes de la batalla. Queda elegido el que se usa gratis por primera vez. */
  picks?: (team: readonly OperativeState[]) => number;
  /** Lo que se pregunta cuando ya consta que es el elegido. Sin él, sale gratis sin preguntar. */
  askAgain?: string;
}

const DOCTRINE = "angels-of-death-strat-1";
const CHOSEN_WITH_TEAM = "Si lo elegiste a 0 PM al formar el comando";

const doctrinalWar = (by: string, choice: string): PloyWaiver => ({
  id: `${by}-${choice}`,
  factionId: "angels-of-death",
  name: "Guerra doctrinal",
  ploys: [DOCTRINE],
  choice,
  by,
  limit: { per: "battle" },
});

const HEROIC_LEADER = {
  id: "aod-captain-leader",
  factionId: "angels-of-death",
  name: "Líder heroico",
  by: "aod-captain",
  limit: { per: "round" },
} as const;

/** Lugares del comando que ya ocupan los agentes que se eligen en vez de un ardid gratis. */
const freePicks =
  (slots: Readonly<Record<string, number>>) =>
  (team: readonly OperativeState[]): number =>
    Math.max(0, team.reduce((left, { templateId }) => left - (slots[templateId] ?? 0), 3));

export const PLOY_WAIVERS: readonly PloyWaiver[] = [
  doctrinalWar("aod-assault-sgt", "assault"),
  doctrinalWar("aod-assault-sgt", "tactical"),
  doctrinalWar("angels-of-death-intercessor-sergeant", "devastator"),
  doctrinalWar("angels-of-death-intercessor-sergeant", "tactical"),
  {
    ...HEROIC_LEADER,
    ploys: ["angels-of-death-fire-6", "angels-of-death-fire-7", "angels-of-death-fire-8"],
    self: true,
    ask: "Si lo usas sobre el Capitán",
  },
  { ...HEROIC_LEADER, ploys: ["angels-of-death-fire-5"], ask: "Si el Capitán está fuera del control enemigo" },
  {
    id: "bl-chaos-sigil",
    factionId: "blooded",
    name: "Sigilo del Caos",
    ploys: ["blooded-fire-8"],
    gear: "bl-chaos-sigil",
  },
  {
    id: "hc-extremis-mind-link",
    factionId: "hunter-clade",
    name: "Vínculo mental extremis",
    ploys: ["hunter-clade-fire-3"],
    gear: "hc-extremis-mind-link",
    ask: "Si activas a los dos a la vez",
    limit: { per: "battle" },
  },
  {
    id: "fr-brass-wild-rage",
    factionId: "fellgor-ravagers",
    name: "Adornos de latón",
    ploys: ["fellgor-ravagers-fire-4"],
    gear: "fr-brass-adornments",
    limit: { per: "battle" },
  },
  {
    id: "fr-brass-fury",
    factionId: "fellgor-ravagers",
    name: "Adornos de latón",
    ploys: ["fellgor-ravagers-fire-7"],
    gear: "fr-brass-adornments",
    limit: { per: "battle" },
  },
  {
    id: "aod-chapter-reliquaries",
    factionId: "angels-of-death",
    name: "Relicarios del Capítulo",
    ploys: ["angels-of-death-fire-6"],
    gear: "aod-chapter-reliquaries",
    ask: "Si lo usa un agente En guardia",
  },
  ...(["strategy", "firefight"] as const).map((kind): PloyWaiver => ({
    id: `dw-sergeant-${kind}`,
    factionId: "deathwatch",
    name: "Mando estratégico",
    kind,
    by: "sargento-vigia",
    limit: { per: "battle" },
  })),
  {
    id: "dw-auspex-triangulation",
    factionId: "deathwatch",
    name: "Triangulación Auspex",
    ploys: ["dw-fire-auspex"],
    by: "disruptor",
    ask: "Si el Disruptor ve al blanco y está fuera del control enemigo",
  },
  {
    id: "pm-icon-of-contagion",
    factionId: "plague-marines",
    name: "Icono del Contagio",
    ploys: ["plague-marines-strat-1"],
    by: "icon-bearer",
    ask: "Si el Portador del icono está en territorio enemigo",
  },
  {
    id: "bb-bodyguard",
    factionId: "brood-brothers",
    name: "Guardaespaldas",
    ploys: ["brood-brothers-fire-6"],
    by: "brood-brothers-veteran",
    ask: "Si recibe el ataque el Veterano",
  },
  {
    id: "bb-free-ploys",
    factionId: "brood-brothers",
    name: "Ardid elegido con el comando",
    ask: CHOSEN_WITH_TEAM,
    picks: freePicks({ "bb-patriarch": 3, "bb-magus": 2, "bb-primus": 2 }),
  },
  {
    id: "rat-free-ploys",
    factionId: "ratlings",
    name: "Ardid elegido con el comando",
    ask: CHOSEN_WITH_TEAM,
    picks: freePicks({ bullgryn: 1, ogryn: 1 }),
  },
  {
    id: "cc-awakened-obelisk-nodes",
    factionId: "canoptek-circle",
    name: "Nodos obelisco despiertos",
    ploys: ["canoptek-circle-fire-7"],
    gear: "cc-awakened-obelisk-nodes",
    ask: "Si te quedan usos del 1D3",
    limit: { per: "battle", times: 3 },
  },
  {
    id: "ci-holy-example",
    factionId: "celestian-insidiants",
    name: "Ejemplo sagrado",
    kind: "firefight",
    by: "celestian-superior",
    ask: "Si la Superior es INSPIRANDO y lo usas sobre ella",
    limit: { per: "round" },
  },
  {
    id: "ci-accusing-exorcist",
    factionId: "celestian-insidiants",
    name: "Exorcista acusadora",
    ploys: ["celestian-insidiants-strat-1"],
    by: "celestian-denuncia",
    ask: 'Si es INSPIRANDO y lo elegido está visible o a 6" o menos de ella',
  },
  {
    id: "sc-tactical-vox-link",
    factionId: "scout-squad",
    name: "Enlace vox táctico",
    ploys: ["scout-squad-fire-5", "scout-squad-fire-7"],
    gear: "sc-tactical-vox-link",
    by: "sergeant",
    limit: { per: "round" },
  },
  {
    id: "ta-tempestus-veteran",
    factionId: "tempestus-aquilons",
    name: "Veterano Tempestus",
    kind: "firefight",
    by: "tempestor",
    self: true,
    ask: "Si lo usas sobre el Tempestor",
    limit: { per: "battle" },
  },
  {
    id: "vs-commune",
    factionId: "vespid-stingwings",
    name: "Comulgar",
    kind: "strategy",
    by: "strain-leader",
    picks: () => 1,
    ask: "Si es el elegido para Comulgar y el Líder está fuera del control enemigo",
    askAgain: "Si el Líder está fuera del control enemigo",
  },
  {
    id: "wk-glyphs",
    factionId: "wrecka-krew",
    name: "Glifos",
    ploys: ["wrecka-krew-strat-1", "wrecka-krew-strat-3"],
    gear: "wk-glyphs",
    picks: () => 1,
    ask: "Si es el elegido con Glifos",
    askAgain: "Si tienes algún punto Wrecka",
  },
];

/** Ardides que suman 1 PM por cada uso anterior en la batalla. */
export const RISING_PLOYS: ReadonlySet<string> = new Set(["inquisitorial-agents-strat-1", "nemesis-claw-fire-5"]);

/** Precio según lo que se conteste al usarlo. A 0 PM el ardid no llegó a usarse. */
export const CHOICE_COSTS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  "inquisitorial-agents-fire-5": { strategy: 2 },
  "nemesis-claw-fire-5": { failed: 0 },
};
