import { ownTokens, type SideDraft } from "../../lib/effectDraft";
import { isWounded } from "../../lib/kt24Rules";
import type { SideEffects } from "../../types/game";
import { both, hold, ignorePiercing, ignoreSaturate } from "./apply";
import { fact, FIGHTS, HURT, MELEE, mine, SHOOTS, SHOT_AT, team, type EffectDraft } from "./build";
import { CHARGED, SERMON, SHADOW, STORM } from "./facts";

const MINUS_ONE = { by: 1 } as const;
const BOTH = { ...MINUS_ONE, crits: true } as const;

const LESS_FROM_THREE = "cada dado de 3 o más de daño le hace 1 menos.";
const LESS_FROM_FOUR = "cada dado de 4 o más de daño le hace 1 menos.";
const LESS_NORMAL_THREE = "cada dado de 3 o más de daño normal le hace 1 menos.";
const LESS_NORMAL_FOUR = "cada dado de 4 o más de daño normal le hace 1 menos.";
const CRIT_AS_NORMAL = "los críticos que recibe le hacen el daño normal.";
const ONE_MORE_OR_CRIT = "si guarda cobertura, retiene una salvación más o convierte una en crítica, a elección del defensor.";
const ONE_MORE = "si guarda cobertura, retiene una salvación más.";
const FIVES = "sus dados de defensa de 5 o más son críticos.";

const tough = (roll: number): Pick<EffectDraft, "text" | "ward"> => ({
  text: `por cada dado que le haga 3 o más de daño tira 1D6: con ${roll} o más resta 1.`,
  ward: { ...BOTH, from: 3, roll },
});

/** Hiere al rival antes de que tire, y eso puede dejarlo herido para esta misma tirada. */
const opens =
  (opening: number): NonNullable<EffectDraft["apply"]> =>
  ({ me, foe }) => {
    me.effects.opening = opening;
    if (isWounded(foe.op.maxWounds, foe.op.damage + opening)) foe.wounded = true;
  };

/** Daño de antes de tirar. Va delante de las demás reglas: algunas miran si el rival está herido. */
export const OPENING_EFFECTS = [
  ...team("blades-of-khaine", [
    {
      id: "bok-mandiblasters",
      name: "Mandiblásters",
      onlyFor: ["bok-scorpion-exarch", "bok-scorpion-warrior"],
      when: FIGHTS,
      text: "2 de daño al enemigo antes de tirar.",
      apply: opens(2),
    },
  ]),
  ...team("deathwatch", [
    { gear: "dw-digital-weapons", when: FIGHTS, limit: { per: "round" }, text: "1 de daño al enemigo antes de tirar.", apply: opens(1) },
  ]),
];

const usesSkill =
  (skill: string) =>
  ({ me }: { me: SideDraft }): boolean =>
    me.uses.some((use) => use.id === skill && use.round === me.round);

const inMelee = ({ foe }: { foe: SideDraft }): boolean => foe.weapon.kind === "melee";
const cover = (bonus: NonNullable<SideEffects["cover"]>) => hold({ cover: bonus });

const HEAVY = fact("heavy", "Su cobertura es de terreno pesado");
const NEAR_BANNER = fact("herd-banner", 'Está a 3" o menos del Portaicono tzaangor y visible para él');

/** Lo que rebaja el daño recibido o mejora los dados de defensa y los bloqueos. */
export const DEFENCE_EFFECTS = [
  ...team("angels-of-death", [
    { tactic: "dueller", when: MELEE, text: "sus éxitos normales pueden bloquear críticos, salvo contra Brutal.", apply: hold({ duels: true }) },
    { tactic: "resolute", when: MELEE, text: "no le afecta Choque.", apply: hold({ steady: true }) },
    { tactic: "hardy", when: SHOT_AT, text: FIVES, apply: hold({ critSave: 5 }) },
    {
      id: "aod-hardy-reply",
      name: "Resistentes",
      tactic: "hardy",
      when: ["reply"],
      text: "el primer dado de 3 o más de daño normal le hace 1 menos.",
      ward: { ...MINUS_ONE, from: 3, once: true },
    },
    { tactic: "stealthy", when: SHOT_AT, except: ["aod-eliminator"], text: ONE_MORE_OR_CRIT, apply: cover("choice") },
    { id: "aod-eliminator-stealth", name: "Sigilosos", onlyFor: ["aod-eliminator"], when: SHOT_AT, text: ONE_MORE_OR_CRIT, apply: cover("choice") },
    {
      id: "aod-eliminator-double-stealth",
      name: "Capa de camuflaje",
      tactic: "stealthy",
      onlyFor: ["aod-eliminator"],
      when: SHOT_AT,
      text: "con la táctica Sigilosos, si guarda cobertura retiene un crítico y un éxito normal.",
      apply: cover("both"),
    },
  ]),
  ...team("deathwatch", [
    {
      ploys: ["dw-strat-escudo-que-mata"],
      when: HURT,
      onlyIf: (context) => context.me.op.templateId !== "deathwatch-demolisher" || !inMelee(context),
      fact: fact("enemy-territory", "Está por completo en territorio enemigo"),
      text: LESS_FROM_FOUR,
      ward: { ...BOTH, from: 4 },
    },
    { id: "dw-aggressive-force", name: "Fuerza agresiva", onlyFor: ["deathwatch-demolisher"], when: MELEE, text: LESS_FROM_THREE, ward: { ...BOTH, from: 3 } },
  ]),
  ...team("plague-marines", [
    { id: "pm-resilient", name: "Asquerosamente Resistente", when: HURT, ...tough(4) },
    {
      id: "pm-sickening-resilience",
      name: "Resiliencia enfermiza",
      when: HURT,
      limit: { per: "round", ploy: "plague-marines-fire-7", cost: 1 },
      text: "hasta que acabe esta activación, Asquerosamente Resistente resta 1 sin tirar (deja 2 de daño como poco).",
      power: () => ({ kind: "harden", ward: "Asquerosamente Resistente", floor: 2 }),
    },
    {
      id: "pm-still-resilient",
      name: "Resiliencia enfermiza",
      ploys: ["plague-marines-fire-7"],
      when: HURT,
      fact: fact("still-resilient", "Ya usó Resiliencia enfermiza en esta activación"),
      text: "Asquerosamente Resistente resta 1 sin tirar (deja 2 de daño como poco).",
      apply: ({ me }) => {
        me.effects.wards = me.effects.wards?.map(({ roll: _roll, ...ward }) => ({ ...ward, floor: 2 }));
      },
    },
    { id: "pm-repulsive-fortitude", name: "Fortaleza repulsiva", onlyFor: ["warrior"], when: SHOT_AT, text: FIVES, apply: hold({ critSave: 5 }) },
  ]),
  ...team("battleclade", [{ ploys: ["battleclade-strat-2"], when: HURT, ...tough(4) }]),
  ...team("brood-brothers", [
    { ploys: ["brood-brothers-strat-3"], when: SHOT_AT, fact: HEAVY, text: ONE_MORE, apply: cover("extra") },
    { id: "bb-resilient", name: "Resistente", onlyFor: ["brood-brothers-veteran"], when: HURT, text: LESS_NORMAL_THREE, ward: { ...MINUS_ONE, from: 3 } },
  ]),
  ...team("celestian-insidiants", [
    { ploys: ["celestian-insidiants-strat-4"], when: MELEE, token: mine("ci-inspiring"), text: LESS_FROM_FOUR, ward: { ...BOTH, from: 4 } },
  ]),
  ...team("chaos-cult", [
    {
      id: "cult-invigoration",
      name: "Icono Ruinoso",
      when: HURT,
      fact: fact("invigoration", 'Vigorizar está activo y está a 4" o menos de tu Iconarca'),
      text: LESS_FROM_FOUR,
      ward: { ...BOTH, from: 4 },
    },
    { id: "cult-regeneration", name: "Regeneración Antinatural", onlyFor: ["chaos-cult-mutant", "chaos-cult-torment"], when: HURT, ...tough(5) },
  ]),
  ...team("exodite-dragon-masters", [
    {
      id: "edm-mercurial-speed",
      name: "Velocidad mercurial",
      when: SHOT_AT,
      token: mine("edm-speed"),
      text: "retiene un dado de defensa sin tirarlo: normal con 4+, crítico con 7+.",
      apply: (context) => hold({ kept: ownTokens(context, "me", "edm-speed") > 1 ? "crit" : "normal" })(context),
    },
  ]),
  ...team("goremongers", [
    {
      id: "gm-brutish",
      name: "Bruto",
      onlyFor: ["goremonger-skullclaimer"],
      when: HURT,
      text: CRIT_AS_NORMAL,
      ward: { from: 1, crits: true, by: "normal" },
    },
    {
      ploys: ["goremongers-strat-1"],
      when: MELEE,
      text: "el primer golpe que recibe hace la mitad de daño (redondeo arriba, 2 como poco).",
      ward: { from: 1, crits: true, by: "half", once: true, floor: 2 },
    },
  ]),
  ...team("hernkyn-yaegirs", [
    {
      ploys: ["hernkyn-yaegirs-strat-3"],
      when: HURT,
      fact: fact("unhurt", "Ningún dado le ha hecho daño en este punto de inflexión"),
      text: "el primer dado que le hace daño hace la mitad (redondeo arriba, 2 como poco).",
      ward: { from: 1, crits: true, by: "half", once: true, floor: 2 },
    },
  ]),
  ...team("inquisitorial-agents", [
    { id: "ia-zealot", name: "Fanático", onlyFor: ["inquisitorial-questkeeper"], when: HURT, ...tough(5) },
  ]),
  ...team("mandrakes", [
    { ploys: ["mandrakes-strat-2"], when: SHOT_AT, fact: SHADOW, text: "retiene un dado de defensa como éxito normal sin tirarlo, además de la cobertura.", apply: hold({ kept: "normal" }) },
    {
      id: "mk-oubliex",
      name: "Oubliex",
      onlyFor: ["mandrakes-nightfiend"],
      when: HURT,
      onlyIf: (context) => ownTokens(context, "me", "mk-oubliex-off") === 0,
      text: "por cada dado que le haga daño tira 1D6: con 5 o más lo ignora y el oubliex se apaga.",
      ward: { from: 1, crits: true, by: "all", roll: 5, once: true },
    },
  ]),
  ...team("murderwing", [{ ploys: ["murderwing-strat-4"], when: FIGHTS, text: LESS_NORMAL_THREE, ward: { ...MINUS_ONE, from: 3 } }]),
  ...team("nemesis-claw", [
    { id: "nc-skinning-pits", name: "Tirano de los Fosos de Desuello", onlyFor: ["nemesis-claw-skinthief"], when: MELEE, text: LESS_FROM_THREE, ward: { ...BOTH, from: 3 } },
  ]),
  ...team("nobz-mob", [
    { id: "nm-ard-git", name: "Tipo duro", onlyFor: ["nobz-mob-klobber-boss"], when: MELEE, text: LESS_FROM_THREE, ward: { ...BOTH, from: 3 } },
  ]),
  ...team("ratlings", [
    { gear: "rat-improvised-armour", onlyFor: ["bullgryn", "ogryn"], when: SHOT_AT, text: FIVES, apply: hold({ critSave: 5 }) },
  ]),
  ...team("raveners", [
    { gear: "rav-chromatospore-camouflage", when: SHOT_AT, text: ONE_MORE, apply: cover("extra") },
    { id: "rav-carapace", name: "Caparazón Reforzado", onlyFor: ["wrecker"], when: HURT, text: LESS_FROM_FOUR, ward: { ...BOTH, from: 4 } },
  ]),
  ...team("sanctifiers", [{ id: "san-sermon", name: "Sermón del Ministorum", when: HURT, fact: SERMON, text: LESS_FROM_FOUR, ward: { ...BOTH, from: 4 } }]),
  ...team("scout-squad", [{ gear: "sc-camo-cloak", except: ["sniper"], when: SHOT_AT, text: ONE_MORE, apply: cover("extra") }]),
  ...team("spectre-squad", [
    { id: "sp-camo-cloaks", name: "Capas de camuflaje", except: ["spectre-squad-vox-relay-beacon"], when: SHOT_AT, text: ONE_MORE_OR_CRIT, apply: cover("choice") },
  ]),
  ...team("vespid-stingwings", [
    { ploys: ["vespid-stingwings-strat-1"], except: ["oversight-drone"], when: MELEE, text: LESS_NORMAL_FOUR, ward: { ...MINUS_ONE, from: 4 } },
    {
      ploys: ["vespid-stingwings-strat-2"],
      when: SHOT_AT,
      fact: fact("shooter-moved", "Quien dispara contraactúa, o se movió o se colocó en esta activación"),
      text: "por cada dado de daño normal tira 1D6: con 5 o más lo ignora, uno por disparo.",
      ward: { from: 1, by: "all", roll: 5, once: true },
    },
    {
      id: "vs-camouflaged",
      name: "Camuflado",
      onlyFor: ["shadestrain"],
      when: SHOT_AT,
      onlyIf: ({ shot }) => !shot.secondary,
      text: "sus salvaciones por cobertura son críticas.",
      apply: cover("crits"),
    },
  ]),
  ...team("wolf-scouts", [
    {
      gear: "ws-talismanic-trophies",
      except: ["wolf-scouts-lobo-fenrisiano"],
      when: MELEE,
      fact: STORM,
      text: "un éxito normal le hace 1 de daño menos.",
      ward: { ...MINUS_ONE, from: 1, once: true },
    },
  ]),
  ...team("wrecka-krew", [
    {
      id: "wk-reckless",
      name: "Temperamento Temerario",
      onlyFor: ["wrecka-krew-demolisha"],
      when: HURT,
      onlyIf: ({ me }) => me.op.orderState !== "engage",
      text: LESS_NORMAL_FOUR,
      ward: { ...MINUS_ONE, from: 4 },
    },
    {
      id: "wk-reckless-engaged",
      name: "Temperamento Temerario",
      onlyFor: ["wrecka-krew-demolisha"],
      when: HURT,
      onlyIf: ({ me }) => me.op.orderState === "engage",
      text: LESS_FROM_FOUR,
      ward: { ...BOTH, from: 4 },
    },
  ]),
  ...team("xv26-stealth-battlesuits", [
    {
      ploys: ["xv26-stealth-battlesuits-strat-4"],
      when: SHOT_AT,
      fact: fact("holowave", 'Quien dispara está a más de 6"'),
      text: "quien dispara descarta un éxito normal, o un crítico si no tiene. No se suma a estar oscurecido.",
      apply: hold({ blurred: true }),
    },
    { gear: "xv-advanced-blacksun-filters", when: SHOOTS, onlyIf: ({ shot }) => shot.obscured, text: "no descarta un éxito aunque el objetivo esté oscurecido.", apply: hold({ keepsObscured: true }) },
  ]),
  ...team("corsair-voidscarred", [
    {
      id: "cv-warding-shield",
      name: "Escudo protector",
      when: HURT,
      token: mine("cv-warding-shield"),
      text: "el primer dado de daño normal no le hace nada.",
      ward: { from: 1, by: "all", once: true },
    },
  ]),
  ...team("hand-of-the-archon", [{ id: "hota-painbringer", name: "Portadolor", when: HURT, token: mine("hota-painbringer"), ...tough(6) }]),
  ...team("hierotek-circle", [
    { id: "hc-reinforce", name: "Metal reforzado", when: HURT, token: mine("hc-reinforce"), text: LESS_FROM_THREE, ward: { ...BOTH, from: 3 } },
  ]),
  ...team("exaction-squad", [{ id: "es-zealous", name: "Dedicación celosa", onlyFor: ["castigator"], when: HURT, ...tough(5) }]),
  ...team("fellgor-ravagers", [
    { id: "fr-frenzy", name: "Frenesí", when: HURT, token: mine("fr-frenzy"), text: "solo cae con un crítico o con dos golpes.", apply: hold({ undying: true }) },
    {
      id: "fr-toxhorn",
      name: "Cuerno Tóxico",
      onlyFor: ["toxhorn"],
      when: HURT,
      text: "por cada dado de 3 o más de daño normal tira 1D6: con 5 o más resta 1.",
      ward: { ...MINUS_ONE, from: 3, roll: 5 },
    },
  ]),
  ...team("gellerpox-infected", [
    { id: "gp-mutant", name: "Mutante", onlyFor: ["gellerpox-mutant"], when: HURT, text: CRIT_AS_NORMAL, ward: { from: 1, crits: true, by: "normal" } },
    {
      id: "gp-hulks",
      name: "Moles de pesadilla",
      onlyFor: ["gellerpox-vulgrar", "gellerpox-bloatspawn", "gellerpox-fleshscreamer", "gellerpox-lumberghast", "gellerpox-mutant"],
      when: HURT,
      ...tough(4),
    },
  ]),
  ...team("hearthkyn-salvagers", [
    { id: "hs-brawler", name: "Dôzr", onlyFor: ["hearthkyn-dozr"], when: MELEE, text: LESS_NORMAL_FOUR, ward: { ...MINUS_ONE, from: 4 } },
  ]),
  ...team("hunter-clade", [
    { id: "hc-bulwark", name: "Doctrina Baluarte", when: HURT, fact: fact("bulwark", "La doctrina activa es Baluarte"), text: LESS_NORMAL_THREE, ward: { ...MINUS_ONE, from: 3 } },
  ]),
  ...team("imperial-navy-breachers", [
    { id: "nb-emboldened", name: "Envalentonado", onlyFor: ["breachers-axejack"], when: HURT, fact: CHARGED, ...tough(5) },
  ]),
  ...team("kasrkin", [
    {
      id: "ks-for-cadia",
      name: "Por Cadia",
      when: FIGHTS,
      onlyIf: usesSkill("for-cadia"),
      text: "su primer golpe hace 1 de daño más.",
      apply: hold({ firstStrike: 1 }),
    },
    {
      id: "ks-ice-in-your-veins",
      name: "Hielo en las venas",
      when: HURT,
      onlyIf: usesSkill("ice-in-your-veins"),
      text: "el primer dado de 3 o más de daño normal le hace 1 menos.",
      ward: { ...MINUS_ONE, from: 3, once: true },
    },
  ]),
  ...team("legionaries", [
    {
      id: "lg-nurgle",
      name: "Marca de Nurgle",
      when: HURT,
      token: mine("lg-nurgle"),
      onlyIf: (context) => ownTokens(context, "me", "lg-daemon") === 0,
      text: "por cada dado de 3 o más de daño normal tira 1D6: con 5 o más resta 1.",
      ward: { ...MINUS_ONE, from: 3, roll: 5 },
    },
    {
      id: "lg-nurgle-daemon",
      name: "Marca de Nurgle",
      when: HURT,
      token: mine("lg-nurgle"),
      onlyIf: (context) => ownTokens(context, "me", "lg-daemon") > 0,
      text: "por cada dado de 3 de daño normal tira 1D6: con 5 o más resta 1. No se suma al Demonio desatado.",
      ward: { ...MINUS_ONE, from: 3, to: 3, roll: 5 },
    },
    { id: "lg-daemon", name: "Demonio desatado", when: HURT, token: mine("lg-daemon"), text: LESS_FROM_FOUR, ward: { ...BOTH, from: 4 } },
  ]),
  ...team("warpcoven", [
    {
      id: "wc-herd-banner",
      name: "Estandarte del Rebaño",
      onlyFor: ["warpcoven-tzaangor-campeon", "warpcoven-tzaangor-guerrero", "warpcoven-tzaangor-portaicono"],
      needs: "warpcoven-tzaangor-portaicono",
      when: HURT,
      fact: NEAR_BANNER,
      text: LESS_NORMAL_THREE,
      ward: { ...MINUS_ONE, from: 3 },
    },
  ]),
  ...team("blooded", [
    { id: "bl-fortified", name: "Fortificado", when: HURT, token: mine("bl-fortified"), ...tough(5) },
    { id: "bl-camo-cloak", name: "Capa de camuflaje", onlyFor: ["bl-sharpshooter"], when: SHOT_AT, text: ONE_MORE, apply: cover("extra") },
  ]),
  ...team("wyrmblade", [
    {
      id: "wb-cult-agent",
      name: "Agente del culto",
      onlyFor: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"],
      when: SHOT_AT,
      text: `se ignoran Penetración y Saturación; ${ONE_MORE_OR_CRIT}`,
      apply: both(ignorePiercing, ignoreSaturate, cover("choice")),
    },
  ]),
];
