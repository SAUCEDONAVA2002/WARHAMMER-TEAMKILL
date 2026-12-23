import type { OperativeTemplate } from "../types/game";

/** Orden de las ranuras de color que llevan pintadas los vértices de los GLB. */
export const PAINT_SLOTS = [
  "armor",
  "armor2",
  "trim",
  "metal",
  "cloth",
  "cloth2",
  "leather",
  "skin",
  "hair",
  "bone",
  "glow",
] as const;

export type PaintSlot = (typeof PAINT_SLOTS)[number];
export type MiniaturePalette = Record<PaintSlot, string>;

export interface KitPiece {
  /** Ruta dentro de public/models, sin extensión. */
  file: string;
  /** Mallas que se usan del archivo. Sin lista se usan todas. */
  parts?: string[];
  /** Anclaje de la pieza padre donde se coloca. */
  anchor?: string;
  /** Anclaje propio alrededor del cual gira `yawDeg`. */
  pivot?: string;
  /** Índice de la pieza padre dentro del kit. Por defecto, el cuerpo. */
  parent?: number;
  scale?: number;
  yawDeg?: number;
  colors?: Partial<MiniaturePalette>;
}

export type MiniatureFamily =
  | "marine"
  | "ligero"
  | "soldado"
  | "tunica"
  | "orko"
  | "esbelto"
  | "tau"
  | "xv26"
  | "necron"
  | "canoptek"
  | "kin"
  | "mecanicus"
  | "bestia"
  | "bruto"
  | "kroot"
  | "vespid"
  | "ravener"
  | "perro"
  | "draco"
  | "bichos";

export interface MiniatureKit {
  family: MiniatureFamily;
  pieces: KitPiece[];
  colors: MiniaturePalette;
  scale: number;
}

interface FamilySpec {
  /** Mallas que lleva toda figura de la familia. */
  base: string[];
  /** Escala de las armas respecto al tamaño con que se modelaron. */
  gearScale: number;
  /** Las familias con brazos sueltos los eligen según el arma. */
  arms: boolean;
}

/**
 * `right` y `left` se escriben "postura:equipo". Las posturas rifle, apunta y dos
 * ocupan las dos manos y anulan `left`.
 */
interface Look {
  family: MiniatureFamily;
  parts?: string[];
  head?: string[];
  right?: string;
  left?: string;
  back?: string[];
  crown?: string[];
  scale?: number;
  yaw?: number;
  colors?: Partial<MiniaturePalette>;
  rider?: Omit<Look, "family" | "rider" | "scale" | "yaw">;
}

interface Command extends Look {
  colors: Partial<MiniaturePalette>;
  ops: Record<string, Partial<Look>>;
}

const FAMILIES: Record<MiniatureFamily, FamilySpec> = {
  marine: { base: ["cuerpo"], gearScale: 1, arms: true },
  ligero: { base: ["cuerpo"], gearScale: 1, arms: true },
  soldado: { base: ["cuerpo"], gearScale: 0.8, arms: true },
  tunica: { base: ["cuerpo"], gearScale: 0.8, arms: true },
  orko: { base: ["cuerpo"], gearScale: 0.98, arms: true },
  esbelto: { base: ["piernas", "torso"], gearScale: 0.78, arms: true },
  tau: { base: ["cuerpo"], gearScale: 0.8, arms: true },
  xv26: { base: ["cuerpo", "brazo_i"], gearScale: 1, arms: false },
  necron: { base: ["cuerpo"], gearScale: 0.88, arms: true },
  canoptek: { base: [], gearScale: 1, arms: false },
  kin: { base: ["cuerpo"], gearScale: 0.84, arms: true },
  mecanicus: { base: ["cuerpo"], gearScale: 0.8, arms: true },
  bestia: { base: ["cuerpo"], gearScale: 0.88, arms: true },
  bruto: { base: ["cuerpo"], gearScale: 1.08, arms: true },
  kroot: { base: ["cuerpo"], gearScale: 0.82, arms: true },
  vespid: { base: ["cuerpo"], gearScale: 0.88, arms: true },
  ravener: { base: ["cuerpo", "garras"], gearScale: 1, arms: false },
  perro: { base: [], gearScale: 1, arms: false },
  draco: { base: ["cuerpo"], gearScale: 1, arms: false },
  bichos: { base: [], gearScale: 1, arms: false },
};

const BASE_PALETTE: MiniaturePalette = {
  armor: "#6b7077",
  armor2: "#34383f",
  trim: "#c2963f",
  metal: "#7b8087",
  cloth: "#8a7a5c",
  cloth2: "#54483a",
  leather: "#5a3b28",
  skin: "#cf9670",
  hair: "#3f2a1c",
  bone: "#dccfa9",
  glow: "#6fe0ff",
};

const TWO_HANDED = new Set(["rifle", "apunta", "dos"]);
const AIM_HEAD_YAW = 52;
/** Los cuadrúpedos y monturas se ven mejor de tres cuartos que de frente. */
const BEAST_YAW = 48;

const MARINE_PARTS = ["hombreras", "mochila"];
const CHAOS_PARTS = ["hombreras", "mochila_caos", "faldon"];
const SISTER_PARTS = ["piernas_falda", "hombreras", "mochila"];
const ROBE_PARTS = ["piernas_tunica", "esclavina"];
const SKITARII_PARTS = ["piernas_skitarii"];
const SICARIAN_PARTS = ["piernas_sicario"];
const BEASTMAN_PARTS = ["piernas", "taparrabos", "hombreras", "melena"];
const CRYPTEK_PARTS = ["piernas_criptek", "hombreras"];

const TZAANGOR: Partial<Look> = {
  family: "bestia",
  parts: ["piernas", "taparrabos"],
  head: ["pico", "cuernos_arriba"],
  colors: { skin: "#2f9fc6", hair: "#6c56a8", cloth: "#8d5a9a", cloth2: "#5b3f70" },
};

const AVENGER: Partial<MiniaturePalette> = {
  armor: "#2a5fb8",
  armor2: "#f0ece0",
  cloth: "#f0ece0",
  cloth2: "#1c2f55",
  hair: "#f0ece0",
};
const BANSHEE: Partial<MiniaturePalette> = {
  armor: "#efe5cf",
  armor2: "#e6d9bd",
  cloth: "#2f7a4c",
  cloth2: "#b9ab8d",
  hair: "#b8392a",
};
const SCORPION: Partial<MiniaturePalette> = {
  armor: "#2f9a3a",
  armor2: "#1f6a2a",
  trim: "#e6bd2f",
  cloth: "#e0c14a",
  cloth2: "#1d4a26",
  hair: "#1f6a2a",
};

const EXODITE_RIDER: Omit<Look, "family"> = {
  parts: ["hombreras"],
  head: ["yelmo_alto"],
  colors: {
    armor: "#eee4d0",
    armor2: "#d8c8a8",
    cloth: "#7d3f34",
    cloth2: "#6a3430",
    trim: "#c9853f",
    hair: "#b8392a",
  },
};

const SERVITOR_COLORS: Partial<MiniaturePalette> = {
  cloth: "#3a3a3e",
  cloth2: "#2d2d32",
  skin: "#c2a190",
};

/** Cada comando describe a su tropa común; `ops` ajusta lo que la foto de cada operativo muestra distinto. */
const COMMANDS: Record<string, Command> = {
  "imperial-navy-breachers": {
    family: "soldado",
    parts: ["placas", "abrigo"],
    head: ["visor"],
    right: "rifle:escopeta",
    colors: { armor: "#c09a72", armor2: "#4a3a30", trim: "#8f5c33", cloth: "#2f5670", cloth2: "#27445a", glow: "#ff5a3c" },
    ops: {
      "op-01": { head: ["calva", "pelo_corto"], right: "alto:espada_sierra", left: "frente:pistola_ligera", colors: { hair: "#c9a052" } },
      "op-02": { head: ["calva", "pelo_corto"], colors: { skin: "#6e4630", hair: "#1d1512" } },
      "op-03": { right: "dos:hacha_grande" },
      "op-04": { right: "frente:escopeta", left: "escudo:escudo_torre" },
      "op-05": { right: "frente:pistola_ligera", left: "abajo:carga" },
      "op-06": { right: "rifle:plasma", colors: { glow: "#5fe0e8" } },
      "op-07": { right: "frente:puno", left: "frente:pistola_ligera" },
      "op-08": { back: ["radio"] },
    },
  },
  "inquisitorial-agents": {
    family: "soldado",
    colors: { armor: "#c9a467", armor2: "#4b3a2e", trim: "#c79a3c", cloth: "#6e2a28", cloth2: "#4c4a52", leather: "#6a4128" },
    ops: {
      "op-01": { family: "tunica", parts: ROBE_PARTS, head: ["calva"], right: "frente:pistola_ligera", left: "abajo:libro", back: ["velas"], colors: { cloth: "#37353c", cloth2: "#8f2422" } },
      "op-02": { family: "bichos", parts: ["craneo"], colors: { cloth2: "#7d3a4c" } },
      "op-03": { family: "tunica", parts: ["piernas_tunica"], head: ["calva", "pelo_corto"], right: "dos:evisceradora", colors: { cloth: "#4a3436", armor: "#5c6066" } },
      "op-04": { parts: ["placas"], head: ["calva", "pelo_corto"], right: "dos:guja", colors: { armor: "#b98a45", cloth: "#7a5a3a", cloth2: "#4d6a3a" } },
      "op-05": { family: "tunica", parts: ROBE_PARTS, head: ["calva", "pelo_corto"], right: "rifle:escopeta", colors: { cloth: "#c7a888", cloth2: "#5a3d30", hair: "#9aa2a8" } },
      "op-06": { head: ["calva", "respirador"], right: "frente:lanzallamas_mano", left: "guardia:espada_sierra", colors: { cloth: "#8f6a4c", cloth2: "#3d5266", armor: "#d9a12c" } },
      "op-07": { head: ["capucha"], right: "frente:pistola_plasma", left: "frente:pistola_ligera", colors: { cloth: "#8f2a26" } },
      "op-08": { family: "bruto", parts: ["blindaje"], head: ["calva", "mascara"], right: "rifle:pesada", scale: 0.88, colors: { armor: "#d3b273", armor2: "#8f2a26" } },
    },
  },
  "vespid-stingwings": {
    family: "vespid",
    parts: ["alas"],
    head: ["insecto"],
    right: "rifle:neutron",
    colors: { armor: "#ea6a1e", armor2: "#8f3216", trim: "#d9c9a2", cloth: "#f0ece2", cloth2: "#d8c07c", glow: "#8dffb8" },
    ops: {
      "op-01": { head: ["yelmo"] },
      "op-02": { right: "rifle:lanzallamas" },
      "op-03": { head: ["yelmo"], right: "frente:neutron", left: "abajo:granada" },
      "op-04": { family: "bichos", parts: ["varilla", "dron"], colors: { armor: "#f0ece2", armor2: "#4a4f58" } },
    },
  },
  "angels-of-death": {
    family: "marine",
    parts: MARINE_PARTS,
    head: ["casco"],
    right: "rifle:bolter",
    colors: { armor: "#234e9c", armor2: "#2b303a", trim: "#d09a4a", cloth: "#dccb9f", cloth2: "#c9b181" },
    ops: {
      "op-01": { parts: [...MARINE_PARTS, "capa", "faldon"], crown: ["halo"], right: "frente:puno", left: "frente:pistola_plasma" },
      "op-02": { parts: [...MARINE_PARTS, "faldon"], right: "alto:espada_sierra", left: "frente:pistola", colors: { cloth: "#a32a24" } },
      "op-03": { right: "alto:granada", left: "guardia:espada_sierra" },
      "op-04": { parts: [...MARINE_PARTS, "capa"], right: "apunta:francotirador", colors: { cloth2: "#33373f" } },
      "op-05": { right: "rifle:pesada" },
      "op-06": { head: ["calva"], right: "rifle:lanzagranadas" },
      "op-08": { right: "alto:espada_sierra", left: "frente:pistola" },
    },
  },
  warpcoven: {
    family: "marine",
    parts: [...MARINE_PARTS, "faldon"],
    head: ["casco", "adorno_rubrica"],
    right: "rifle:bolter",
    colors: { armor: "#1b87a0", armor2: "#175a70", trim: "#e0a838", cloth: "#eee5cc", cloth2: "#e6d8b2", glow: "#7dffd8" },
    ops: {
      "op-01": { parts: [...MARINE_PARTS, "faldon", "capa"], right: "baston:baculo_psi", left: "abierta:llama" },
      "op-02": { right: "rifle:lanzallamas" },
      "op-03": { crown: ["llama"] },
      "op-05": { ...TZAANGOR, right: "dos:hacha_grande" },
      "op-06": { ...TZAANGOR, right: "alto:sable", left: "frente:pistola_ligera" },
      "op-07": { ...TZAANGOR, right: "baston:estandarte", left: "abajo:cuchillo" },
    },
  },
  "xv26-stealth-battlesuits": {
    family: "xv26",
    parts: ["canon_rafaga"],
    colors: { armor: "#f1ebdf", armor2: "#c0392c", cloth: "#24262c", metal: "#4c5158", glow: "#48d8f0" },
    ops: {
      "op-01": { parts: ["canon_rafaga", "antenas"], colors: { armor2: "#e0402c" } },
      "op-03": { parts: ["canon_fusion"] },
      "op-04": { parts: ["canon_rafaga", "antenas"] },
      "op-05": { parts: ["canon_fusion"], left: "abajo:granada" },
      "op-06": { parts: ["canon_rafaga", "drones"] },
    },
  },
  "farstalker-kinband": {
    family: "kroot",
    head: ["kroot", "puas"],
    right: "rifle:kroot",
    colors: { armor: "#e7e2d6", armor2: "#5d6158", trim: "#b98d4c", cloth: "#7a5236", cloth2: "#6b4b38", skin: "#9db873", hair: "#8f3a22", bone: "#d2c592", glow: "#ffd24a" },
    ops: {
      "op-01": { parts: ["capa"], right: "guardia:sable", left: "frente:pulso" },
      "op-02": { right: "apunta:arco" },
      "op-03": { head: ["kroot", "mascara"], right: "alto:cuchillo", left: "guardia:cuchillo" },
      "op-04": { family: "perro", parts: ["cuerpo", "cola", "puas", "arnes"], head: ["kroot"], colors: { skin: "#939a62" } },
      "op-05": { right: "apunta:kroot" },
      "op-06": { parts: ["capa"], right: "frente:revolver", left: "frente:revolver" },
      "op-07": { right: "rifle:pesada", colors: { skin: "#d2b98a", armor2: "#45566a" } },
    },
  },
  "celestian-insidiants": {
    family: "tunica",
    parts: SISTER_PARTS,
    head: ["rostro", "bob"],
    colors: { armor: "#2d2e36", armor2: "#4a2024", trim: "#cfa64e", cloth: "#28262d", cloth2: "#b32a26", hair: "#efece4", glow: "#ffb04a" },
    ops: {
      "op-01": { right: "alto:maza", left: "frente:pistola", colors: { hair: "#3a2922" } },
      "op-02": { right: "baston:relicario", left: "frente:pistola" },
      "op-03": { head: ["capucha"], right: "baston:relicario", left: "abajo:libro" },
      "op-04": { right: "guardia:espada", left: "escudo:escudo", crown: ["velas"], colors: { armor: "#3a3338" } },
      "op-05": { crown: ["halo"], right: "baston:baculo_psi", left: "abierta:libro" },
    },
  },
  "canoptek-circle": {
    family: "canoptek",
    parts: ["cuerpo_espectro", "patas_espectro", "cabeza_ojo"],
    colors: { armor: "#1f6b4c", armor2: "#17402f", trim: "#5db56a", metal: "#a3a8ab", leather: "#1a2a24", glow: "#a4ff3c" },
    ops: {
      "op-01": { family: "necron", parts: CRYPTEK_PARTS, head: ["craneo", "tocado"], right: "baston:baculo_necron", left: "abierta:llama" },
      "op-02": { parts: ["cuerpo_acechador"], yaw: 28 },
      "op-03": { parts: ["cuerpo_espectro", "patas_largas", "garras", "cabeza_ojo"], yaw: 32 },
      "op-04": { parts: ["cuerpo_espectro", "patas_espectro", "garras", "cabeza_ojo", "orbe"], yaw: 32 },
      "op-05": { yaw: 32 },
    },
  },
  "hierotek-circle": {
    family: "necron",
    parts: ["piernas", "hombreras"],
    head: ["craneo"],
    right: "rifle:gauss",
    colors: { armor: "#d5c8ae", armor2: "#3f3a33", trim: "#2f7f72", metal: "#6d5f50", leather: "#1f211d", bone: "#e9e2cf", glow: "#96ff4a" },
    ops: {
      "op-01": { parts: CRYPTEK_PARTS, head: ["craneo", "tocado"], right: "baston:baculo_necron", left: "abierta:llama", colors: { glow: "#58d8e0" } },
      "op-02": { parts: CRYPTEK_PARTS, right: "baston:baculo_necron", left: "abierta:llama", colors: { armor: "#7a5a40", trim: "#a8743f", glow: "#4fd0f0" } },
      "op-03": { parts: ["piernas", "manto", "hombreras"], head: ["craneo", "tocado"], right: "baston:baculo_necron", left: "abierta:", colors: { armor: "#8a5f42" } },
      "op-04": { head: ["craneo", "cresta"], colors: { armor: "#1c5a4c", armor2: "#22302c", trim: "#2f7f6c", bone: "#b98a6c" } },
    },
  },
  "hunter-clade": {
    family: "mecanicus",
    parts: SKITARII_PARTS,
    head: ["skitarii"],
    right: "rifle:galvanico",
    colors: { armor: "#b52a22", armor2: "#a5a29c", trim: "#b98a48", metal: "#83868a", cloth: "#b52a22", cloth2: "#c7ae80", glow: "#58e0d0" },
    ops: {
      "op-01": { parts: SICARIAN_PARTS, right: "alto:espada", left: "abajo:garras" },
      "op-02": { parts: SICARIAN_PARTS, head: ["vanguardia"], right: "guardia:espada", left: "frente:pistola_xenos", colors: { bone: "#a5a29c" } },
      "op-03": { right: "alto:maza", left: "frente:pistola" },
      "op-04": { parts: SICARIAN_PARTS, head: ["domo"], right: "guardia:espada", left: "frente:pistola_ligera" },
      "op-05": { parts: SICARIAN_PARTS, head: ["domo"], right: "alto:espada", left: "guardia:espada" },
      "op-06": { back: ["radio"] },
      "op-07": { right: "rifle:plasma" },
      "op-08": { head: ["vanguardia"], colors: { cloth: "#33333b" } },
    },
  },
  battleclade: {
    family: "soldado",
    parts: ["placas"],
    head: ["calva", "respirador"],
    scale: 1.08,
    colors: { armor: "#6d6e72", armor2: "#4a3a34", trim: "#d0a24a", leather: "#3b332f", ...SERVITOR_COLORS },
    ops: {
      "op-01": { family: "mecanicus", parts: ["piernas_tunica", "servobrazos"], head: ["sacerdote"], right: "frente:pistola_plasma", left: "frente:garra_mec", colors: { cloth: "#a83226", cloth2: "#7a2a22", armor2: "#a09a90" } },
      "op-02": { family: "canoptek", parts: ["tecnoservidor"], yaw: 14, colors: { armor: "#85888c", metal: "#6b6763", trim: "#b0683a", cloth: "#a32430", leather: "#2a2726", glow: "#ff7a3c" } },
      "op-03": { right: "frente:garra_mec", left: "abierta:auspex", back: ["radio"] },
      "op-04": { right: "frente:garra_mec", left: "frente:fusion" },
      "op-05": { right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"], colors: { glow: "#8dff7a" } },
      "op-06": { right: "frente:garra_mec", left: "frente:lanzallamas_mano" },
      "op-07": { family: "bruto", parts: ["blindaje"], head: ["calva", "mascara"], right: "rifle:pesada", scale: 0.86 },
    },
  },
  "void-dancer-troupe": {
    family: "esbelto",
    parts: ["tabardo"],
    head: ["arlequin"],
    colors: { armor: "#a0479e", armor2: "#2fb5ab", trim: "#e8b23f", cloth: "#d2622f", cloth2: "#34304a", hair: "#ea6f3a", bone: "#f6f0e6", glow: "#6ff0ff" },
    ops: {
      "op-01": { parts: ["tabardo", "capa"], right: "alto:cuchillo", left: "frente:pistola_xenos", colors: { hair: "#21b095", cloth: "#3b3346" } },
      "op-02": { parts: ["capa", "hombreras"], head: ["bufon"], right: "rifle:shuriken", colors: { armor: "#e8e2d2", cloth: "#2b2a30", cloth2: "#2b2a30" } },
      "op-03": { right: "alto:garras", left: "frente:pistola_xenos" },
      "op-04": { right: "frente:pistola_xenos", left: "guardia:garras" },
      "op-05": { right: "alto:sable", left: "frente:pistola_xenos" },
      "op-06": { parts: ["tabardo", "capa"], head: ["capucha"], right: "baston:baculo_runa", left: "abierta:llama", colors: { cloth: "#b03a8a" } },
    },
  },
  "elucidian-starstriders": {
    family: "soldado",
    parts: ["abrigo"],
    head: ["calva", "pelo_corto"],
    colors: { armor: "#c9702f", armor2: "#3a3f4a", trim: "#d9ac4c", cloth: "#3a4150", cloth2: "#2f3440", glow: "#4fd8f0" },
    ops: {
      "op-01": { crown: ["cresta"], right: "guardia:sable", left: "frente:pistola_ligera", colors: { cloth: "#c2412c", cloth2: "#2c2c33", hair: "#e8e2d6" } },
      "op-02": { family: "perro", parts: ["cuerpo", "cola", "blindaje", "arnes"], head: ["mastin"], colors: { skin: "#3a3533", armor: "#c4692e", armor2: "#33405a" } },
      "op-03": { family: "esbelto", parts: ["tabardo"], head: ["calva", "pelo_mono"], right: "alto:sable", left: "guardia:cuchillo", colors: { armor: "#1f8058", cloth: "#b3312a", cloth2: "#2a2c33", hair: "#a583b8" } },
      "op-04": { family: "mecanicus", parts: ["piernas_tunica"], head: ["sacerdote"], right: "frente:pistola_plasma", left: "abajo:garra_mec", back: ["tanques"], colors: { cloth: "#7a2f3c", armor2: "#c08a5c" } },
      "op-05": { head: ["rostro", "bob"], right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"], colors: { cloth: "#f0ece2", hair: "#8a4a2a" } },
      "op-06": { right: "frente:pistola_ligera", left: "guardia:escopeta" },
      "op-07": { parts: ["placas"], head: ["casco"], right: "rifle:rotativa" },
    },
  },
  "corsair-voidscarred": {
    family: "esbelto",
    parts: ["hombreras", "capa"],
    head: ["mascara"],
    colors: { armor: "#1a7480", armor2: "#efe6d2", trim: "#c08c42", cloth: "#cdb583", cloth2: "#203a44", hair: "#1c1f24", bone: "#f3ebd8", glow: "#6fe8ff" },
    ops: {
      "op-01": { right: "alto:espada", left: "guardia:sable", back: ["banderola"], colors: { hair: "#a8322a" } },
      "op-02": { right: "apunta:rifle_largo" },
      "op-03": { head: ["capucha"], right: "alto:cuchillo", left: "guardia:sable", colors: { cloth: "#263b46" } },
      "op-04": { parts: ["hombreras"], head: ["yelmo_alto"], right: "rifle:shuriken" },
      "op-05": { right: "guardia:espada", left: "frente:halcon" },
      "op-06": { right: "alto:sable", left: "guardia:sable" },
      "op-07": { head: ["calva", "pelo_mono"], right: "frente:jeringa", left: "abierta:llama", back: ["mochila_medica"], colors: { glow: "#ff7a6a" } },
      "op-08": { right: "baston:baculo_runa", left: "abierta:llama" },
    },
  },
  "chaos-cult": {
    family: "tunica",
    parts: ROBE_PARTS,
    head: ["cuernos"],
    colors: { armor: "#4c4450", armor2: "#33303a", trim: "#b98f4e", cloth: "#5a3f6b", cloth2: "#7a2838", skin: "#c99a86", bone: "#ddd0aa", glow: "#62ecd4" },
    ops: {
      "op-01": { parts: [...ROBE_PARTS, "capa"], right: "baston:icono", left: "frente:pistola_ligera" },
      "op-02": { head: ["capucha"], right: "baston:icono", left: "abajo:pistola_ligera", back: ["trofeos"], colors: { glow: "#ff8a2a" } },
      "op-03": { family: "soldado", parts: ["abrigo"], head: ["calva", "pelo_mono", "respirador"], right: "frente:pistola_ligera", left: "guardia:maza", colors: { cloth: "#c2b9aa", cloth2: "#7a2838" } },
      "op-04": { right: "dos:espada" },
      "op-05": { head: ["calva", "pelo_largo"], back: ["velas"], right: "guardia:cuchillo", left: "abierta:llama", colors: { hair: "#d49ab0" } },
    },
  },
  "fellgor-ravagers": {
    family: "bestia",
    parts: BEASTMAN_PARTS,
    head: ["cabra", "cuernos_carnero"],
    colors: { armor: "#7a6250", armor2: "#4a3c33", trim: "#b98a4a", cloth: "#8f2c28", cloth2: "#6a2422", skin: "#b8805c", hair: "#6b4630", glow: "#ffb33a" },
    ops: {
      "op-01": { right: "alto:espada_sierra", left: "frente:pistola_ligera", back: ["trofeos"] },
      "op-02": { right: "alto:maza", left: "escudo:escudo_redondo" },
      "op-03": { parts: [...BEASTMAN_PARTS, "brazos_extra"], head: ["cabra", "cuernos_arriba"], right: "alto:cuchilla", left: "guardia:cuchilla" },
      "op-04": { head: ["cabra", "cuernos_toro"], right: "frente:puno", left: "frente:pistola_ligera" },
      "op-05": { head: ["cabra", "cuernos_toro"], right: "dos:hacha_grande" },
      "op-06": { right: "baston:baculo_hueso", left: "abierta:llama" },
      "op-07": { head: ["cabra", "cuernos_arriba"], right: "alto:cuchilla", left: "frente:granada", colors: { glow: "#b8ff8a" } },
      "op-08": { right: "dos:martillo" },
    },
  },
  "phobos-strike-team": {
    family: "ligero",
    parts: MARINE_PARTS,
    head: ["casco"],
    right: "rifle:bolter",
    colors: { armor: "#264f98", armor2: "#22457f", trim: "#c79a52", cloth2: "#33415c", leather: "#203f78", glow: "#ff6a4a" },
    ops: {
      "op-01": { head: ["calva"], crown: ["halo"] },
      "op-02": { back: ["radio"] },
      "op-03": { head: ["calva", "pelo_mono"], right: "alto:cuchillo", left: "frente:pistola", colors: { hair: "#c9a052" } },
      "op-04": { parts: ["hombreras"], right: "rifle:bolter", back: ["mochila_medica"], colors: { bone: "#f0ece2" } },
      "op-05": { parts: ["hombreras"], right: "frente:bolter", left: "abajo:carga", back: ["radio"] },
      "op-06": { head: ["calva", "pelo_corto"], right: "alto:cuchillo", left: "frente:bolter", colors: { hair: "#b5602c" } },
      "op-07": { right: "apunta:francotirador" },
      "op-08": { right: "frente:bolter", left: "abajo:carga" },
    },
  },
  "exaction-squad": {
    family: "soldado",
    parts: ["placas", "hombreras"],
    head: ["visor"],
    right: "rifle:escopeta",
    colors: { armor: "#2d333c", armor2: "#a02c36", trim: "#cf9442", cloth: "#2f343d", cloth2: "#282c34", leather: "#43322a", glow: "#ff5a4a" },
    ops: {
      "op-01": { crown: ["cresta_transversal"], right: "alto:maza", left: "escudo:escudo_torre", colors: { cloth: "#8f2a30" } },
      "op-02": { right: "dos:maza" },
      "op-03": { right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"], colors: { bone: "#eceae2" } },
      "op-04": { head: ["calva", "respirador"], right: "frente:pistola", left: "abierta:auspex" },
      "op-05": { right: "apunta:francotirador" },
      "op-06": { right: "rifle:lanzagranadas" },
      "op-07": { right: "alto:maza", left: "escudo:escudo_torre" },
    },
  },
  "scout-squad": {
    family: "ligero",
    parts: ["hombreras"],
    head: ["calva", "pelo_corto"],
    colors: { armor: "#31353d", armor2: "#5f5b56", trim: "#e2e5e8", cloth2: "#4a6672", leather: "#4d392d", hair: "#1f1a18" },
    ops: {
      "op-01": { right: "alto:espada_sierra", left: "frente:pistola" },
      "op-02": { right: "rifle:pesada" },
      "op-03": { right: "frente:pistola", left: "guardia:cuchillo" },
      "op-04": { parts: ["hombreras", "capa"], right: "apunta:francotirador" },
      "op-05": { right: "frente:bolter", left: "abierta:auspex", colors: { glow: "#8dff7a" } },
      "op-06": { right: "rifle:escopeta" },
    },
  },
  "spectre-squad": {
    family: "soldado",
    parts: ["capa"],
    head: ["casco"],
    right: "rifle:rifle",
    colors: { armor: "#6f7f5c", armor2: "#474c42", trim: "#a5894f", cloth: "#b0623c", cloth2: "#4b8047", leather: "#6e4630" },
    ops: {
      "op-01": { head: ["calva", "boina"], right: "guardia:cuchillo", left: "frente:rifle" },
      "op-02": { head: ["calva", "pelo_corto"], right: "rifle:plasma" },
      "op-03": { head: ["calva", "pelo_corto"], right: "rifle:pesada" },
      "op-04": { head: ["capucha"], right: "apunta:francotirador", colors: { cloth: "#5f8350" } },
      "op-05": { parts: [], right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"] },
      "op-06": { right: "alto:granada", left: "guardia:rifle" },
      "op-07": { parts: [], head: ["calva", "pelo_corto"], right: "apunta:lanzamisiles", colors: { armor2: "#5d7a45" } },
      "op-08": { head: ["calva", "boina"] },
    },
  },
  "wolf-scouts": {
    family: "ligero",
    parts: MARINE_PARTS,
    head: ["calva", "pelo_corto", "barba"],
    colors: { armor: "#7eacd0", armor2: "#719dc2", trim: "#d2a54e", cloth2: "#6b4a34", leather: "#7a4c30", hair: "#a8642f" },
    ops: {
      "op-01": { head: ["calva", "pelo_mono", "barba"], right: "guardia:espada", left: "frente:pistola_plasma" },
      "op-02": { family: "perro", parts: ["cuerpo_lobo", "cola_peluda", "melena"], head: ["lobo"], scale: 1.2, colors: { skin: "#bf8a48", hair: "#4a2a18", glow: "#ffd24a" } },
      "op-03": { parts: ["hombreras"], right: "frente:pistola", left: "abajo:maletin", back: ["mochila_medica"] },
      "op-04": { parts: ["hombreras", "petate"], right: "apunta:francotirador" },
      "op-05": { parts: [...MARINE_PARTS, "petate"], right: "rifle:plasma" },
      "op-06": { parts: [...MARINE_PARTS, "petate"], right: "frente:pistola_plasma", left: "abajo:carga" },
      "op-07": { head: ["calva", "pelo_mono", "barba"], right: "baston:baculo_hueso", left: "abierta:llama" },
      "op-08": { parts: [...MARINE_PARTS, "petate"], right: "guardia:cuchillo", left: "frente:pistola_plasma" },
    },
  },
  wyrmblade: {
    family: "soldado",
    colors: { armor: "#6b6f78", armor2: "#e0a02c", trim: "#c08a4a", cloth: "#3f5f80", cloth2: "#3f3d48", skin: "#d6a9ae", glow: "#ffa53a" },
    ops: {
      "op-01": { parts: ["capa"], head: ["calva"], right: "alto:revolver", left: "frente:revolver", colors: { cloth2: "#7a5a44" } },
      "op-02": { family: "tunica", parts: [...ROBE_PARTS, "capa"], head: ["capucha"], crown: ["halo"], right: "dos:sable", colors: { cloth: "#5f4272", cloth2: "#4c365e" } },
      "op-03": { parts: ["placas"], head: ["gas"], right: "rifle:lanzallamas" },
      "op-04": { parts: ["placas"], head: ["calva"], right: "baston:icono", left: "frente:rifle", colors: { cloth: "#a32f2a" } },
      "op-05": { parts: ["capa"], head: ["capucha"], right: "apunta:francotirador", colors: { cloth: "#4a4a55", cloth2: "#4a4a55" } },
      "op-06": { parts: ["capa"], head: ["capucha"], right: "alto:cuchillo", left: "abajo:", colors: { cloth: "#4a4a55", cloth2: "#4a4a55", metal: "#5fbfa0" } },
    },
  },
  "blades-of-khaine": {
    family: "esbelto",
    parts: ["hombreras", "tabardo"],
    head: ["yelmo_alto", "melena"],
    colors: { trim: "#d9a93f", leather: "#6a4a30", bone: "#cfd4d8", glow: "#ffb03a" },
    ops: {
      "op-01": { head: ["yelmo_aspecto", "cresta"], right: "guardia:espada", left: "frente:shuriken", colors: AVENGER },
      "op-02": { parts: ["hombreras"], head: ["yelmo_aspecto", "cresta"], right: "rifle:shuriken", colors: AVENGER },
      "op-03": { right: "alto:sable", left: "guardia:sable", colors: { ...BANSHEE, armor2: "#2f7a4c" } },
      "op-04": { right: "alto:sable", left: "frente:pistola_xenos", colors: BANSHEE },
      "op-05": { head: ["yelmo_alto", "mandibulas"], right: "guardia:espada_sierra", left: "frente:garra_mec", colors: SCORPION },
      "op-06": { parts: ["hombreras"], head: ["yelmo_alto", "mandibulas"], right: "guardia:espada_sierra", left: "frente:pistola_xenos", colors: SCORPION },
    },
  },
  "nemesis-claw": {
    family: "marine",
    parts: CHAOS_PARTS,
    head: ["casco", "adorno_caos"],
    right: "rifle:bolter",
    colors: { armor: "#213f74", armor2: "#25304a", trim: "#d0a25c", cloth: "#9a3a35", cloth2: "#8f3b34", glow: "#ff4a3a" },
    ops: {
      "op-01": { parts: [...CHAOS_PARTS, "capa", "hombreras_puas"], right: "guardia:espada_sierra", left: "frente:pistola_plasma" },
      "op-02": { head: ["casco"], right: "frente:pistola", left: "guardia:cuchillo", colors: { metal: "#7fae6a" } },
      "op-03": { right: "baston:icono", left: "guardia:espada_sierra" },
      "op-04": { right: "dos:evisceradora", colors: { cloth: "#d9a590" } },
      "op-05": { head: ["calva"], right: "rifle:plasma", colors: { glow: "#ff9a3a" } },
      "op-06": { right: "apunta:lanzamisiles" },
      "op-07": { head: ["casco"], right: "alto:garras", left: "guardia:garras", colors: { glow: "#7fd8ff" } },
    },
  },
  "brood-brothers": {
    family: "soldado",
    parts: ["placas"],
    head: ["calva", "respirador"],
    colors: { armor: "#6a6d78", armor2: "#3f424c", trim: "#b5413c", cloth: "#4d505c", cloth2: "#454751", skin: "#deb0a4", glow: "#c07aff" },
    ops: {
      "op-01": { parts: ["placas", "abrigo"], head: ["calva"], right: "guardia:espada", left: "frente:garras", colors: { glow: "#6fe0ff" } },
      "op-02": { family: "ravener", parts: ["piernas"], head: ["patriarca"], colors: { armor: "#4b3c86", armor2: "#33375f", skin: "#c04a9c", trim: "#d8c8d8", bone: "#e4dbe8", glow: "#ffd24a" } },
      "op-03": { parts: ["abrigo", "capa"], head: ["calva"], right: "alto:pistola_ligera", left: "guardia:sable", colors: { bone: "#5fbf90" } },
      "op-04": { family: "tunica", parts: [...ROBE_PARTS, "estola"], head: ["calva"], crown: ["halo"], right: "baston:baculo_psi", left: "abierta:", colors: { cloth: "#5a3350", cloth2: "#33483f", trim: "#cfa64e" } },
      "op-05": { right: "rifle:fusion" },
      "op-06": { right: "frente:pistola_ligera", left: "abajo:carga", colors: { armor2: "#a8332c" } },
      "op-07": { right: "apunta:francotirador" },
      "op-08": { right: "alto:cuchillo", left: "guardia:cuchillo", colors: { metal: "#5fbfa0" } },
    },
  },
  "gellerpox-infected": {
    family: "bruto",
    parts: ["tumores"],
    head: ["plaga"],
    colors: { armor: "#7f8a56", armor2: "#4d4a42", trim: "#a88a4e", cloth: "#b86aa8", cloth2: "#6d7f42", skin: "#e2bfa8", hair: "#5fb8c2", glow: "#ffb020" },
    ops: {
      "op-01": { head: ["calva"], right: "guardia:cuchilla", left: "frente:lanzallamas_mano" },
      "op-02": { right: "frente:garras", left: "tentaculo:", colors: { cloth: "#7a559c" } },
      "op-03": { head: ["calva", "melena"], right: "guardia:cuchilla", left: "frente:", colors: { skin: "#eab59c", hair: "#9ab8c4" } },
      "op-04": { head: ["plaga", "melena"], right: "alto:garras", left: "tentaculo:" },
      "op-05": { family: "bestia", parts: ["piernas_garra", "taparrabos"], head: ["yelmo"], right: "alto:maza", left: "guardia:sable", colors: { cloth: "#6d9a8a", cloth2: "#7f8a3c", hair: "#a8c43a" } },
      "op-06": { scale: 0.62, right: "guardia:cuchillo", left: "frente:garras", colors: { skin: "#d8cf7a" } },
      "op-07": { family: "bichos", parts: ["acaro"], yaw: BEAST_YAW, colors: { armor: "#4c505c", armor2: "#363a44", cloth: "#d99a3a", trim: "#c4a0a0" } },
      "op-08": { family: "bichos", parts: ["gusano"], yaw: BEAST_YAW, colors: { skin: "#e8d9ac", armor: "#8aa54e" } },
    },
  },
  kasrkin: {
    family: "soldado",
    parts: ["placas"],
    head: ["asalto"],
    right: "rifle:rifle",
    colors: { armor: "#3f6238", armor2: "#33402f", trim: "#8f9468", cloth: "#a08660", cloth2: "#7d6b4a", leather: "#443327", glow: "#6fe0ff" },
    ops: {
      "op-01": { right: "alto:espada_sierra", left: "frente:pistola_plasma" },
      "op-03": { right: "frente:pistola_ligera", left: "abajo:maletin", back: ["mochila_medica"], colors: { bone: "#eceae0" } },
      "op-04": { right: "frente:pistola_ligera", left: "abajo:carga" },
      "op-05": { right: "rifle:fusion", colors: { trim: "#c07a4a" } },
      "op-06": { right: "frente:rifle", left: "abierta:auspex" },
      "op-07": { parts: ["placas", "capa"], head: ["capucha"], right: "apunta:francotirador", colors: { cloth: "#6d8358", cloth2: "#54694a" } },
      "op-08": { back: ["radio"] },
    },
  },
  kommandos: {
    family: "orko",
    parts: ["chaleco"],
    head: ["orko", "gorro"],
    colors: { armor: "#a83a2a", armor2: "#5a6040", trim: "#c08a42", cloth: "#6f6e44", cloth2: "#5a4c38", skin: "#7dbb35", bone: "#e6dcb4", glow: "#ff4a2a" },
    ops: {
      "op-01": { right: "frente:garra_mec", left: "frente:pistola", scale: 1.08 },
      "op-02": { parts: ["correaje"], head: ["orko", "casco"], right: "dos:martillo", colors: { armor: "#5f6e44" } },
      "op-03": { right: "rifle:lanzallamas", back: ["tanques"] },
      "op-04": { right: "frente:pistola_plasma", left: "abajo:auspex", back: ["radio"] },
      "op-05": { parts: ["chaleco", "correaje"], right: "rifle:dakka" },
      "op-06": { family: "bichos", parts: ["grot"], scale: 1.15, yaw: 22, colors: { skin: "#6d8f3a", cloth: "#5a4a34", cloth2: "#4d5a38", armor2: "#5f7040", trim: "#b08a4e", glow: "#ff5a36" } },
      "op-07": { right: "rifle:kohete" },
    },
  },
  "death-korps": {
    family: "soldado",
    parts: ["abrigo", "hombreras"],
    head: ["gas"],
    right: "rifle:rifle",
    back: ["mochila_campo"],
    colors: { armor: "#5c625e", armor2: "#454a4c", trim: "#a3aab0", cloth: "#4f7480", cloth2: "#6f98a2", leather: "#9a6238", glow: "#ffcf6a" },
    ops: {
      "op-01": { right: "alto:sable", left: "frente:pistola_plasma" },
      "op-02": { right: "alto:maza", left: "guardia:rifle" },
      "op-03": { right: "alto:espada_sierra", left: "frente:pistola" },
      "op-04": { right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"] },
      "op-05": { right: "frente:pistola_ligera", left: "abajo:carga" },
      "op-06": { parts: ["abrigo", "capa"], right: "apunta:francotirador", back: [], colors: { cloth: "#6f7a48", cloth2: "#6b5a44" } },
      "op-07": { right: "rifle:plasma", colors: { cloth: "#bd9a66", cloth2: "#c9ac7c", glow: "#5fe8e0" } },
    },
  },
  "wrecka-krew": {
    family: "orko",
    parts: ["blindaje"],
    head: ["orko"],
    right: "dos:martillo",
    colors: { armor: "#454a52", armor2: "#9a3026", trim: "#b5843f", cloth: "#7a2a24", cloth2: "#34353b", skin: "#7db03c", bone: "#e6e2d2", glow: "#ff4a2a" },
    ops: {
      "op-01": { head: ["orko", "casco"] },
      "op-03": { head: ["orko", "cuernos"], right: "alto:martillo", left: "frente:pistola", scale: 1.1 },
      "op-04": { head: ["orko", "casco"], right: "frente:puno", left: "frente:puno" },
      "op-05": { right: "rifle:kohete" },
      "op-06": { right: "apunta:lanzamisiles", back: ["trofeos"] },
      "op-07": { family: "bichos", parts: ["garrapato"], yaw: 20, colors: { armor: "#c93a30", armor2: "#8f3a2c" } },
    },
  },
  legionaries: {
    family: "marine",
    parts: CHAOS_PARTS,
    head: ["casco", "adorno_caos"],
    right: "rifle:bolter",
    colors: { armor: "#33363e", armor2: "#4a2a28", trim: "#d0a552", cloth: "#a32a28", cloth2: "#7f2422", glow: "#ff5a3a" },
    ops: {
      "op-01": { parts: [...CHAOS_PARTS, "capa", "hombreras_puas"], right: "guardia:maza", left: "frente:pistola_plasma" },
      "op-02": { head: ["calva"], right: "alto:espada", left: "frente:pistola_plasma", colors: { glow: "#ff6a4a" } },
      "op-03": { head: ["calva"], crown: ["halo"], right: "guardia:cuchillo", left: "abierta:llama", colors: { glow: "#5fff5a" } },
      "op-04": { right: "alto:garras", left: "frente:pistola", colors: { metal: "#a8607a" } },
      "op-05": { right: "alto:sable", left: "guardia:sable" },
      "op-06": { head: ["calva"], right: "dos:hacha_grande" },
      "op-07": { right: "rifle:lanzallamas" },
    },
  },
  "exodite-dragon-masters": {
    family: "draco",
    parts: ["silla", "piernas_jinete"],
    head: ["draco"],
    colors: { armor: "#27b59a", armor2: "#1c7f70", trim: "#e0a83c", cloth: "#7d3f34", cloth2: "#6a3430", leather: "#7a5234", bone: "#eee4d0", glow: "#ffb03a" },
    ops: {
      "op-01": { rider: { ...EXODITE_RIDER, head: ["yelmo_alto", "melena"], right: "alto:espada", left: "frente:pistola_xenos" } },
      "op-02": { rider: { ...EXODITE_RIDER, right: "baston:baculo_hueso", left: "abierta:llama" } },
      "op-03": { rider: { ...EXODITE_RIDER, head: ["capucha"], right: "apunta:rifle_largo", colors: { ...EXODITE_RIDER.colors, cloth: "#eee4d0" } } },
      "op-04": { parts: ["cresta"], scale: 0.86, colors: { armor: "#7f56a8", armor2: "#4f3a78", trim: "#e88a3a" } },
    },
  },
  mandrakes: {
    family: "esbelto",
    parts: ["falda", "puas_hueso"],
    head: ["calva", "pelo_largo"],
    right: "guardia:sable",
    left: "abierta:llama",
    colors: { armor: "#3a404c", armor2: "#2b2f38", trim: "#c2583a", cloth: "#b5805c", cloth2: "#333843", leather: "#6f4630", skin: "#424a57", hair: "#eceae6", bone: "#c9b8b0", glow: "#8dff3a" },
    ops: {
      "op-01": { head: ["calva", "pelo_mono"] },
      "op-03": { right: "dos:guja" },
      "op-04": { right: "guardia:cuchilla" },
      "op-05": { parts: ["falda", "puas_hueso", "capa"], right: "alto:cuchillo", colors: { glow: "#c05aff" } },
    },
  },
  "hand-of-the-archon": {
    family: "esbelto",
    parts: ["hombreras", "cuchillas", "tabardo"],
    head: ["kabala"],
    right: "rifle:cristalino",
    colors: { armor: "#226296", armor2: "#1b3a55", trim: "#cf8648", metal: "#6f7a80", cloth: "#d6ca92", cloth2: "#1f2c3a", skin: "#e6cdb8", hair: "#1f3a34", bone: "#8a9296", glow: "#6affa8" },
    ops: {
      "op-01": { head: ["kabala", "melena"], right: "guardia:sable", left: "frente:pistola_xenos", colors: { hair: "#3fae72" } },
      "op-03": { head: ["calva", "pelo_mono"], right: "rifle:plasma", colors: { hair: "#2f8a5c" } },
      "op-04": { head: ["calva"], right: "frente:jeringa", left: "guardia:cristalino", back: ["mochila_medica"] },
      "op-05": { head: ["calva", "pelo_mono"], right: "alto:latigo", left: "frente:pistola_xenos", colors: { hair: "#7a2430" } },
      "op-06": { head: ["calva", "pelo_mono"], right: "rifle:rifle_largo", colors: { bone: "#5a6268" } },
      "op-07": { head: ["calva", "pelo_largo"], right: "frente:pistola_xenos", left: "abierta:llama", colors: { hair: "#23222a", skin: "#5f86a8" } },
      "op-08": { right: "alto:cristalino", left: "frente:halcon", colors: { leather: "#5a3f86" } },
    },
  },
  raveners: {
    family: "ravener",
    parts: ["cola"],
    yaw: 32,
    head: ["sierpe"],
    colors: { armor: "#93b5dc", armor2: "#2f3350", trim: "#8a2438", skin: "#d2479a", bone: "#dbe4ee", glow: "#ffd24a" },
    ops: {
      "op-01": { scale: 1.08, head: ["sierpe", "hoja"] },
      "op-02": { head: ["sierpe", "cuernos"] },
      "op-03": { head: ["sierpe", "capucha"], colors: { armor2: "#3b3238", glow: "#ffa53a" } },
      "op-04": { scale: 1.05 },
    },
  },
  "plague-marines": {
    family: "marine",
    parts: ["hombreras", "hombreras_puas", "mochila", "vientre", "faldon"],
    head: ["casco", "adorno_plaga"],
    colors: { armor: "#7f9146", armor2: "#55603a", trim: "#a58252", metal: "#76705f", cloth: "#7a4a5c", cloth2: "#7a3048", skin: "#d8937f", glow: "#b8ff5a" },
    ops: {
      "op-01": { parts: ["hombreras", "hombreras_puas", "mochila", "vientre", "faldon", "capa"], right: "guardia:sable", left: "frente:pistola_plasma" },
      "op-02": { right: "baston:icono", left: "abajo:cuchillo" },
      "op-03": { head: ["calva"], right: "dos:maza" },
      "op-04": { right: "rifle:lanzallamas", colors: { glow: "#ffa53a" } },
      "op-05": { right: "baston:baculo_psi", left: "abierta:llama", colors: { glow: "#5fd8d0" } },
      bombardier: { right: "alto:granada", left: "guardia:rifle" },
      warrior: { right: "rifle:bolter" },
    },
  },
  novitiates: {
    family: "tunica",
    parts: ["piernas_falda", "hombreras"],
    head: ["toca"],
    colors: { armor: "#3a3b46", armor2: "#6a6e78", trim: "#cfa64e", cloth: "#8f5a34", cloth2: "#f3efe6", hair: "#efece4", glow: "#ffb04a" },
    ops: {
      "op-01": { parts: ["piernas_falda", "hombreras", "capa"], head: ["rostro", "bob"], crown: ["halo"], right: "guardia:espada", left: "frente:pistola_plasma", colors: { cloth: "#a32c2a", cloth2: "#7a2430", glow: "#6fe0ff" } },
      "op-02": { right: "rifle:rifle" },
      "op-03": { right: "baston:baculo_psi", left: "abierta:libro" },
      "op-04": { right: "alto:espada", left: "guardia:sable" },
      "op-05": { right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"] },
      "op-06": { right: "dos:evisceradora" },
      "op-07": { right: "rifle:lanzallamas" },
      "op-08": { right: "rifle:arco" },
    },
  },
  pathfinders: {
    family: "tau",
    head: ["casco"],
    right: "rifle:pulso",
    colors: { armor: "#f1ebdf", armor2: "#c0392c", trim: "#8b9096", cloth: "#33373f", cloth2: "#2b2f36", metal: "#626870", leather: "#3a3a3f", glow: "#48d8f0" },
    ops: {
      "op-01": { left: "abierta:auspex", right: "guardia:pulso", colors: { armor2: "#e0402c" } },
      "op-02": { back: ["radio"] },
      "op-03": { right: "frente:pulso", left: "abierta:auspex" },
      "op-04": { right: "apunta:riel" },
      "op-05": { right: "rifle:riel" },
    },
  },
  ratlings: {
    family: "kin",
    parts: ["traje"],
    head: ["calva", "pelo_corto"],
    back: ["mochila_campo"],
    scale: 0.8,
    colors: { armor: "#66793f", armor2: "#6a5236", trim: "#7a6a48", metal: "#6a4a34", cloth: "#7a8a55", cloth2: "#6a5440", hair: "#6f4526", glow: "#ffcf6a" },
    ops: {
      "op-01": { right: "rifle:francotirador", colors: { cloth2: "#4a4038" } },
      "op-02": { family: "perro", parts: ["cuerpo", "cola", "arnes"], head: ["perro"], back: [], scale: 0.86, colors: { skin: "#b89a68", armor2: "#6a5a44" } },
      "op-03": { head: ["calva", "pelo_corto", "gafas"], right: "frente:garra_mec", left: "abajo:carga" },
      "op-04": { family: "bruto", parts: ["blindaje"], head: ["calva", "mascara"], back: [], scale: 1, right: "alto:maza", left: "escudo:escudo_torre", colors: { armor: "#3a7a88", armor2: "#2f5360", trim: "#d9a93a" } },
      "op-05": { family: "bruto", parts: ["correas"], head: ["calva"], back: [], scale: 1, right: "rifle:escopeta", colors: { armor: "#6a8a4a", armor2: "#b5322a", cloth: "#4a7050", cloth2: "#3f6650", skin: "#e2ab8c" } },
    },
  },
  "hearthkyn-salvagers": {
    family: "kin",
    parts: ["traje"],
    head: ["calva", "pelo_corto", "barba"],
    colors: { armor: "#f0701f", armor2: "#efe3cc", trim: "#c9a05a", cloth: "#3a5560", cloth2: "#34505a", hair: "#7a4426", glow: "#58f0e0" },
    ops: {
      "op-01": { right: "guardia:hacha", left: "frente:pistola_plasma", colors: { hair: "#e6e0d2" } },
      "op-02": { right: "frente:puno", left: "frente:puno" },
      "op-03": { right: "frente:revolver", left: "abajo:maletin", back: ["mochila_medica"], colors: { armor: "#d3e8d6", cloth: "#2f7478", cloth2: "#2f7478" } },
      "op-04": { right: "alto:granada", left: "abajo:carga" },
      "op-05": { head: ["casco"], right: "guardia:espada", left: "frente:pistola", back: ["propulsor"] },
      "op-06": { right: "rifle:bolter", back: ["radio"], colors: { hair: "#c05a24" } },
      "op-07": { head: ["calva", "gafas", "barba"], right: "rifle:plasma", back: ["radio"], colors: { armor: "#d3e8d6", cloth: "#2f7478", cloth2: "#2f7478" } },
      "op-08": { right: "rifle:rotativa" },
    },
  },
  blooded: {
    family: "soldado",
    parts: ["abrigo", "hombreras"],
    head: ["casco"],
    right: "rifle:rifle",
    colors: { armor: "#454850", armor2: "#4a4038", trim: "#a87f45", cloth: "#7f7a56", cloth2: "#8a7a5c", skin: "#d0a08a", glow: "#ff5a3a" },
    ops: {
      "op-01": { right: "alto:espada_sierra", left: "frente:pistola_ligera", back: ["trofeos"], colors: { cloth: "#9a7c3a", cloth2: "#5c5a52" } },
      "op-02": { head: ["calva"], right: "alto:espada", left: "guardia:cuchilla", back: ["trofeos"] },
      "op-03": { family: "bruto", parts: ["correas"], head: ["calva", "mascara"], right: "guardia:espada_sierra", left: "tentaculo:", back: ["trofeos"], colors: { cloth: "#c0587a", cloth2: "#4a4644", armor: "#5c5f66" } },
      "op-04": { parts: ["abrigo", "capa"], head: ["calva"], right: "frente:pistola", left: "frente:puno", back: ["banderola"], colors: { cloth: "#a32e2a", cloth2: "#4a3a3a", armor: "#8f2a28" } },
      "op-05": { parts: ["abrigo", "capa"], head: ["capucha"], right: "apunta:francotirador" },
      "op-06": { head: ["gas"], right: "rifle:lanzagranadas" },
      "op-07": { head: ["gas"], right: "frente:escopeta", left: "escudo:escudo_torre" },
      "op-08": { head: ["calva"], right: "frente:jeringa", left: "abajo:maletin", back: ["mochila_medica"] },
    },
  },
  sanctifiers: {
    family: "tunica",
    parts: ROBE_PARTS,
    head: ["calva"],
    colors: { armor: "#8f2a2c", armor2: "#5a5e66", trim: "#d2a64c", cloth: "#d8c69c", cloth2: "#8f2a2c", glow: "#ffb04a" },
    ops: {
      "op-01": { parts: [...ROBE_PARTS, "estola", "capa"], head: ["calva", "barba", "mitra"], right: "alto:maza", left: "abajo:libro", colors: { cloth: "#8f2428", cloth2: "#d2b078", hair: "#d8d2c4" } },
      "op-02": { family: "bichos", parts: ["varilla", "querubin"], colors: { bone: "#eef4f8", hair: "#2a201c" } },
      "op-03": { family: "esbelto", parts: ["tabardo"], head: ["kabala"], right: "alto:cuchillo", left: "guardia:sable", colors: { armor: "#343841", cloth: "#a3302c", cloth2: "#7a2a2a", armor2: "#4a4f58" } },
      "op-04": { parts: [...ROBE_PARTS, "estola"], right: "dos:martillo", colors: { cloth2: "#c7b284" } },
      "op-05": { parts: ["piernas_tunica"], head: ["calva", "pelo_largo"], crown: ["halo"], right: "frente:", left: "abierta:llama", colors: { cloth: "#f4ecd6", hair: "#e2dccb" } },
      "op-06": { parts: ["piernas_tunica"], right: "rifle:lanzallamas", back: ["tanques"], colors: { cloth: "#6f5a48", hair: "#5a2f1c" } },
      "op-07": { head: ["calva", "pelo_corto"], right: "dos:evisceradora", colors: { cloth2: "#d8c69c" } },
      "op-08": { parts: [...ROBE_PARTS, "estola"], head: ["capucha"], right: "baston:icono", left: "abajo:maletin", back: ["mochila_medica"], colors: { cloth: "#7a2c30", cloth2: "#5f2428" } },
    },
  },
  "tempestus-aquilons": {
    family: "soldado",
    parts: ["placas"],
    head: ["asalto"],
    back: ["propulsor"],
    colors: { armor: "#3c5a4a", armor2: "#33373d", trim: "#a03530", cloth: "#3f4a45", cloth2: "#4a5f55", leather: "#33302e", glow: "#ffb04a" },
    ops: {
      "op-01": { head: ["calva", "boina"], right: "alto:espada", left: "frente:pistola_ligera", colors: { cloth2: "#6a2a2a", glow: "#6fe0ff" } },
      "op-02": { right: "frente:pistola_ligera", left: "abajo:carga" },
      "op-03": { right: "rifle:fusion" },
      "op-04": { right: "rifle:plasma", colors: { glow: "#58d8ff" } },
      "op-05": { head: ["calva", "pelo_corto"], right: "guardia:cuchillo", left: "frente:pistola_ligera", colors: { hair: "#a8462c" } },
    },
  },
  goremongers: {
    family: "bestia",
    parts: ["piernas_garra", "hombreras"],
    head: ["yelmo"],
    colors: { armor: "#9a2a26", armor2: "#5a2a26", trim: "#b98a4a", metal: "#8c9094", cloth: "#8f2222", cloth2: "#4a4440", skin: "#cf9270", glow: "#ff4a2a" },
    ops: {
      "op-01": { parts: ["piernas_garra", "hombreras", "taparrabos"], head: ["yelmo", "cuernos_toro"], right: "alto:espada_sierra", left: "guardia:garras", back: ["trofeos"] },
      "op-02": { parts: ["piernas_garra"], right: "alto:cuchillo", left: "guardia:cuchillo", colors: { skin: "#8a5a48" } },
      "op-03": { right: "rifle:arco" },
      "op-04": { right: "frente:pistola_ligera", left: "frente:pistola_ligera" },
      "op-05": { right: "dos:hacha_grande" },
      "op-06": { parts: ["piernas_garra"], right: "alto:cuchilla", left: "guardia:cuchilla" },
      "op-07": { right: "dos:guja" },
    },
  },
  deathwatch: {
    family: "marine",
    parts: MARINE_PARTS,
    head: ["calva", "pelo_corto"],
    colors: { armor: "#2f343d", armor2: "#a02c2f", trim: "#c3cad2", cloth: "#cdbb8c", cloth2: "#5a2a2a", glow: "#5ad8ff" },
    ops: {
      "sargento-vigia": { parts: [...MARINE_PARTS, "faldon"], head: ["calva", "pelo_mono"], right: "frente:pistola_plasma", left: "guardia:espada" },
      egida: { right: "guardia:maza", left: "escudo:escudo" },
      bombardero: { right: "rifle:pesada", colors: { hair: "#c9a052" } },
      disruptor: { head: ["casco"], right: "rifle:bolter", back: ["radio"], colors: { glow: "#7dff6a" } },
      tirador: { head: ["casco"], right: "rifle:plasma" },
    },
  },
  "hernkyn-yaegirs": {
    family: "kin",
    parts: ["abrigo"],
    head: ["calva", "pelo_corto", "barba"],
    right: "rifle:escopeta",
    colors: { armor: "#ee7a24", armor2: "#8f7a5e", trim: "#c9a05a", cloth: "#7a6350", cloth2: "#96795a", hair: "#33241c", glow: "#58f0d0" },
    ops: {
      "op-01": { right: "guardia:espada", left: "frente:escopeta" },
      "op-02": { right: "alto:cuchillo", left: "guardia:cuchillo" },
      "op-03": { right: "frente:revolver", left: "frente:revolver" },
      "op-04": { head: ["calva", "barba"], right: "alto:hacha", left: "abajo:carga", back: ["mochila_campo"] },
      "op-05": { right: "rifle:lanzagranadas", colors: { hair: "#c9a874" } },
      "op-06": { head: ["calva", "pelo_mono", "barba"], right: "apunta:francotirador" },
      "op-07": { head: ["calva", "gafas", "barba"], right: "frente:arco", left: "guardia:hacha" },
      "op-08": { head: ["casco"] },
    },
  },
};

const RANGED_GEAR: ReadonlyArray<readonly [RegExp, string]> = [
  [/francotirador|rifle largo|l[aá]ser largo|sniper/i, "apunta:francotirador"],
  [/lanzamisiles/i, "apunta:lanzamisiles"],
  [/lanzagranadas/i, "rifle:lanzagranadas"],
  [/lanzallamas de mano/i, "frente:lanzallamas_mano"],
  [/lanzallamas|incinerador/i, "rifle:lanzallamas"],
  [/pistola.*plasma/i, "frente:pistola_plasma"],
  [/pistola.*b[oó]lter/i, "frente:pistola"],
  [/pistola|rev[oó]lver/i, "frente:pistola_ligera"],
  [/plasma/i, "rifle:plasma"],
  [/fusi[oó]n|melta/i, "rifle:fusion"],
  [/pesad|ca[nñ][oó]n|ametralladora/i, "rifle:pesada"],
  [/escopeta/i, "rifle:escopeta"],
  [/b[oó]lter/i, "rifle:bolter"],
  [/rifle|carabina|l[aá]ser|arma/i, "rifle:rifle"],
];

const MELEE_GEAR: ReadonlyArray<readonly [RegExp, string]> = [
  [/eviscerador/i, "dos:evisceradora"],
  [/sierra/i, "alto:espada_sierra"],
  [/martillo/i, "dos:martillo"],
  [/maza|porra|garrote/i, "alto:maza"],
  [/hacha/i, "alto:hacha"],
  [/b[aá]culo|bast[oó]n|vara/i, "baston:baculo_psi"],
  [/guja|lanza|asta/i, "dos:guja"],
  [/garra/i, "alto:garras"],
  [/pu[nñ]o de/i, "frente:puno"],
  [/cuchillo|daga/i, "alto:cuchillo"],
  [/espada|hoja|energ[ií]a|sable/i, "alto:espada"],
];

const DEFAULT_LOOK: Look = {
  family: "soldado",
  parts: ["placas"],
  head: ["casco"],
};

function gearFor(
  operative: OperativeTemplate,
  kind: "ranged" | "melee",
  rules: ReadonlyArray<readonly [RegExp, string]>,
): string | undefined {
  for (const weapon of operative.weapons) {
    if (weapon.kind !== kind) continue;
    const match = rules.find(([pattern]) => pattern.test(weapon.name));
    if (match) return match[1];
  }
  return undefined;
}

/** Equipo deducido de las armas, para operativos que no están en la tabla. */
function handsFromWeapons(operative: OperativeTemplate): Pick<Look, "right" | "left"> {
  const ranged = gearFor(operative, "ranged", RANGED_GEAR);
  const melee = gearFor(operative, "melee", MELEE_GEAR);
  if (ranged && TWO_HANDED.has(ranged.split(":")[0])) return { right: ranged };
  if (melee) return { right: melee, left: ranged };
  return { right: ranged };
}

function gearFromRole(operative: OperativeTemplate): Partial<Look> {
  const role = `${operative.role} ${operative.name}`;
  if (/m[eé]dic|sanador|sanitari|apotecari/i.test(role)) return { back: ["mochila_medica"] };
  if (/comunica|voco/i.test(role)) return { back: ["radio"] };
  if (/ps[ií]quic|hechicer/i.test(role)) return { right: "baston:baculo_psi", left: "abierta:llama" };
  if (/l[ií]der|sargento|comandante/i.test(role)) return { back: ["banderola"] };
  return {};
}

/** El comando y el número de foto salen de la ruta del retrato, que es única por operativo. */
export function portraitKey(portraitUrl: string): { command: string; photo: string } | null {
  const match = /^\/(?:operatives\/([^/]+)|(deathwatch))\/([^/.]+)\.\w+$/.exec(portraitUrl);
  return match ? { command: match[1] ?? match[2], photo: match[3] } : null;
}

/** Operativos sin foto: el comando no se puede deducir de la ruta del retrato. */
const WITHOUT_PORTRAIT: Record<string, { command: string; photo: string }> = {
  bombardier: { command: "plague-marines", photo: "bombardier" },
  warrior: { command: "plague-marines", photo: "warrior" },
};

export function miniatureKey(operative: OperativeTemplate): { command: string; photo: string } | null {
  return portraitKey(operative.portraitUrl) ?? WITHOUT_PORTRAIT[operative.id] ?? null;
}

function resolveLook(operative: OperativeTemplate): Look {
  const key = miniatureKey(operative);
  const command = key ? COMMANDS[key.command] : undefined;
  if (!key || !command) {
    return { ...DEFAULT_LOOK, ...handsFromWeapons(operative), ...gearFromRole(operative) };
  }
  const { ops, ...common } = command;
  const own = ops[key.photo] ?? {};
  const changesFamily = own.family !== undefined && own.family !== common.family;
  const inherited: Partial<Look> = changesFamily ? {} : common;
  const look: Look = {
    ...inherited,
    ...own,
    family: own.family ?? common.family,
    colors: { ...common.colors, ...own.colors },
  };
  if (!look.right && FAMILIES[look.family].arms) Object.assign(look, handsFromWeapons(operative));
  return look;
}

function addFigure(
  pieces: KitPiece[],
  look: Look,
  bodyParts: string[],
  mount: Pick<KitPiece, "anchor" | "parent">,
): void {
  const spec = FAMILIES[look.family];
  const file = `cuerpos/${look.family}`;
  const parts = [...bodyParts, ...(look.parts ?? [])];
  const body = pieces.length;
  const gear: KitPiece[] = [];
  const hold = (side: "d" | "i", entry: string) => {
    const [grip, item] = entry.split(":");
    if (spec.arms) parts.push(`brazo_${side}_${grip}`);
    if (item) {
      gear.push({
        file: `equipo/${item}`,
        anchor: `mano_${side}_${grip}`,
        parent: body,
        scale: spec.gearScale,
      });
    }
  };

  const rightGrip = look.right?.split(":")[0] ?? "";
  if (TWO_HANDED.has(rightGrip)) {
    hold("d", look.right ?? "");
    parts.push(`brazo_i_${rightGrip}`);
  } else {
    if (spec.arms || look.right) hold("d", look.right ?? "guardia:");
    if (spec.arms || look.left) hold("i", look.left ?? "abajo:");
  }

  pieces.push({ file, parts, yawDeg: look.yaw ?? (look.family === "perro" ? BEAST_YAW : look.family === "draco" ? 40 : 0), ...mount });
  if (look.head?.length) {
    const head = pieces.length;
    pieces.push({
      file,
      parts: look.head.map((name) => `cabeza_${name}`),
      parent: body,
      pivot: "cabeza",
      yawDeg: rightGrip === "apunta" ? AIM_HEAD_YAW : 0,
    });
    for (const item of look.crown ?? []) {
      gear.push({ file: `equipo/${item}`, anchor: "coronilla", parent: head, scale: spec.gearScale * 1.1 });
    }
  }
  for (const item of look.back ?? []) {
    gear.push({ file: `equipo/${item}`, anchor: "espalda", parent: body, scale: spec.gearScale });
  }
  if (mount.anchor) {
    for (let i = body; i < pieces.length; i += 1) pieces[i].colors = look.colors;
    for (const piece of gear) piece.colors = look.colors;
  }
  pieces.push(...gear);
}

/** Elige cuerpo, cabeza, armas, accesorios y colores de la miniatura 3D de un operativo. */
export function getMiniatureKit(operative: OperativeTemplate): MiniatureKit {
  const look = resolveLook(operative);
  const pieces: KitPiece[] = [];
  addFigure(pieces, look, FAMILIES[look.family].base, {});
  if (look.rider) {
    addFigure(pieces, { ...look.rider, family: "esbelto" }, ["torso"], {
      anchor: "jinete",
      parent: 0,
    });
  }
  return {
    family: look.family,
    pieces,
    colors: { ...BASE_PALETTE, ...look.colors },
    scale: look.scale ?? 1,
  };
}

export function modelUrl(file: string): string {
  return `/models/${file}.glb`;
}
