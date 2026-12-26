import { ANY_TEAM, ownTokens, type EffectContext, type SideDraft } from "../../lib/effectDraft";
import { isWounded, parseWeaponRules } from "../../lib/kt24Rules";
import type { PowerAction } from "../../types/game";
import { noRerolls } from "./apply";
import { ACTS, ALWAYS, ATTACKS, fact, FIGHTS, HURT, MELEE, mine, SHOOTS, SHOT_AT, team, theirs } from "./build";
import { FAR, TUNNEL } from "./facts";

type Power = (context: EffectContext) => PowerAction;

const reroll =
  (limit: number | "rival" | null, sameValue = false): Power =>
  () => ({ kind: "reroll", limit, sameValue });
const raise =
  (from: "fail" | "normal" | "either", limit = 1, value?: number): Power =>
  () => ({ kind: "raise", from, limit, value });
const gain =
  (...rules: string[]): Power =>
  () => ({ kind: "gain", rules });

const ONE = reroll(1);
const SAME = reroll(null, true);
const ANY = reroll(null);
const FIX: Power = () => ({ kind: "fix" });
const IGNORE: Power = () => ({ kind: "ignore" });

const ROUND = { per: "round" } as const;
const BATTLE = { per: "battle" } as const;
const paid = (ploy: string) => ({ ...ROUND, ploy, cost: 1 });

const ASTARTES = ["angels-of-death", "deathwatch", "legion-of-the-damned", "phobos-strike-team", "scout-squad", "wolf-scouts"];
const isAstartes = ({ factionId, op }: SideDraft): boolean =>
  ASTARTES.includes(factionId) && op.templateId !== "wolf-scouts-lobo-fenrisiano";
/** Aunque otra regla le quite el penalizador, sigue herido. */
const hurtHalf = ({ op }: SideDraft): boolean => isWounded(op.maxWounds, op.damage);
const engaged = ({ me }: EffectContext): boolean => me.op.orderState === "engage";
const spreads = ({ foe }: EffectContext): boolean => {
  const { blast, torrent } = parseWeaponRules(foe.weapon.rules);
  return blast + torrent > 0;
};

/** Si va uno de estos, el Comandante deja de ser LÍDER. */
const BROODCOVEN = ["bb-patriarch", "bb-primus", "bb-magus"];

const FIXES = "con dos fallos o más, descarta uno y otro pasa a éxito normal.";
const TO_CRIT = "un éxito normal de defensa pasa a crítico.";
const ONE_SAVE = "repite un dado de defensa.";
const NO_DAMAGE = "un dado de daño normal no te hace nada.";

const NO_ATTACK_REROLLS = "el rival no puede repetir dados de ataque.";

/** Lo que no deja repetir al rival. */
export const REROLL_BANS = [
  ...team("blades-of-khaine", [{ limit: paid("blades-of-khaine-fire-8"), when: ["target", "reply"], text: NO_ATTACK_REROLLS, apply: noRerolls }]),
  ...team("exodite-dragon-masters", [
    {
      ploys: ["exodite-dragon-masters-strat-3"],
      when: SHOT_AT,
      token: mine("edm-speed"),
      fact: fact("sinuous", 'Le disparan desde más de 6"'),
      text: NO_ATTACK_REROLLS,
      apply: noRerolls,
    },
  ]),
  ...team("goremongers", [
    { gear: "gm-gory-totem", when: HURT, fact: fact("totem", 'El enemigo está a 3" o menos de tu Tótem sangriento'), text: NO_ATTACK_REROLLS, apply: noRerolls },
  ]),
  ...team("inquisitorial-agents", [
    {
      id: "ia-hexorcise",
      name: "Hexorcista",
      needs: "inquisitorial-hexorcist",
      when: ALWAYS,
      fact: fact("hexorcise", 'El enemigo está a 6" o menos de tu Hexorcista y visible para él'),
      text: "no puede repetir dados.",
      apply: noRerolls,
    },
  ]),
  ...team("nemesis-claw", [
    {
      id: "nc-screecher",
      name: "Aullador",
      needs: "nemesis-claw-screecher",
      when: HURT,
      fact: fact("screecher", 'El enemigo está a 3" o menos de tu Aullador'),
      text: NO_ATTACK_REROLLS,
      apply: noRerolls,
    },
  ]),
  ...team("raveners", [
    {
      id: "rav-neuro-crest",
      name: "Cresta Neurodepredadora",
      needs: "ravener-prime",
      when: ALWAYS,
      fact: fact("neuro-crest", 'El enemigo está a 3" o menos de tu Prime'),
      text: "no puede repetir dados.",
      apply: noRerolls,
    },
  ]),
];

/** Lo que se usa después de tirar: quien decide lo ve con su precio y solo si le sirve de algo. */
export const POWER_EFFECTS = [
  ...team(ANY_TEAM, [
    { gear: "ue-ammo-cache", name: "Depósito de munición", when: SHOOTS, text: "repite un dado de ataque. Solo si se reabasteció en este punto de inflexión.", power: ONE },
  ]),
  ...team("angels-of-death", [
    { ploys: ["angels-of-death-strat-2"], when: SHOT_AT, text: FIXES, power: FIX },
    { limit: paid("angels-of-death-fire-7"), when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
    {
      limit: paid("angels-of-death-fire-8"),
      when: FIGHTS,
      text: "Choque, y su primer golpe hace 1 de daño más (máximo 7). Solo si cargó en esta activación.",
      power: () => ({ kind: "gain", rules: ["Choque"], firstStrike: 1 }),
    },
    { gear: "aod-purity-seals", limit: ROUND, when: ATTACKS, text: FIXES, power: FIX },
    { id: "aod-iron-halo", name: "Halo de Hierro", onlyFor: ["aod-captain"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("battleclade", [
    {
      ploys: ["battleclade-strat-1"],
      when: ATTACKS,
      text: "repite un dado gratis. Solo si disputa un objetivo o tu marcador de misión, y una vez por acción.",
      power: ONE,
    },
    {
      id: "bc-recovery-defence",
      name: "Deber de Recuperación",
      ploys: ["battleclade-strat-1"],
      when: SHOT_AT,
      text: "repite un dado gratis. Solo si disputa un objetivo o tu marcador de misión, y una vez por acción.",
      power: ONE,
    },
  ]),
  ...team("blades-of-khaine", [
    { ploys: ["blades-of-khaine-strat-1"], when: SHOT_AT, onlyIf: ({ me }) => !me.op.activated, text: "repite los dados de defensa de un mismo resultado, por estar preparado.", power: SAME },
    { gear: "bok-wraithbone-talisman", limit: ROUND, when: ATTACKS, text: FIXES, power: FIX },
    { gear: "bok-rune-of-shielding", limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("brood-brothers", [
    { id: "bb-crossfire", name: "Fuego Cruzado", when: ATTACKS, token: theirs("bb-crossfire"), text: "repite un dado de ataque por cada ficha de Fuego Cruzado que le quites.", power: (context) => reroll(ownTokens(context, "foe", "bb-crossfire"))(context) },
    { id: "bb-psiren", name: "Emisor Psiren", needs: "brood-brothers-agitator", when: ATTACKS, text: 'repite un dado de ataque. Solo si el enemigo está a 6" o menos de tu Agitador.', power: ONE },
    {
      limit: paid("brood-brothers-fire-7"),
      except: BROODCOVEN,
      onlyIf: ({ me }) => me.op.templateId !== "bb-commander" || me.team.some(({ templateId }) => BROODCOVEN.includes(templateId)),
      when: ATTACKS,
      text: 'un fallo pasa a éxito normal, o un éxito normal a crítico. Solo a 6" o menos de un Líder o del Portaicono.',
      power: raise("either"),
    },
    { gear: "bb-cult-talisman", except: ["bb-patriarch"], limit: ROUND, when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
  ]),
  ...team("canoptek-circle", [
    { ploys: ["canoptek-circle-strat-1"], when: SHOT_AT, text: "repite los dados de defensa de un mismo resultado. Solo si tu matriz se interpone o está dentro de ella.", power: SAME },
    { limit: paid("canoptek-circle-fire-5"), when: SHOT_AT, text: `${NO_DAMAGE} Solo si tu matriz se interpone o está dentro de ella.`, power: IGNORE },
  ]),
  ...team("celestian-insidiants", [
    { ploys: ["celestian-insidiants-strat-3"], when: SHOT_AT, onlyIf: engaged, text: ONE_SAVE, power: ONE },
    {
      limit: paid("celestian-insidiants-fire-8"),
      when: ATTACKS,
      onlyIf: ({ foe }) => foe.allegiance === "Xenos",
      text: "Incesante contra un enemigo que no es IMPERIUM.",
      power: gain("Incesante"),
    },
    {
      id: "ci-hatred-relentless",
      name: "Odio ferviente contra CAOS o PSÍQUICO",
      limit: paid("celestian-insidiants-fire-8"),
      when: ATTACKS,
      onlyIf: ({ foe }) => foe.allegiance !== "Imperium",
      text: "Implacable. Solo si el enemigo es CAOS o PSÍQUICO.",
      power: gain("Implacable"),
    },
  ]),
  ...team("chaos-cult", [
    { id: "cult-ecstasy-save", name: "Éxtasis en el Dolor", ploys: ["chaos-cult-strat-1"], when: SHOT_AT, onlyIf: ({ me }) => hurtHalf(me), text: ONE_SAVE, power: ONE },
    { gear: "cult-unholy-talisman", limit: ROUND, when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
    { gear: "cult-vile-blessing", except: ["chaos-cult-devotee"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("deathwatch", [
    { ploys: ["dw-strat-larga-vigilia"], when: SHOT_AT, text: `${ONE_SAVE} Solo si está por completo en tu territorio.`, power: ONE },
    { limit: paid("dw-fire-transhumana"), when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
    {
      limit: paid("dw-fire-xenos"),
      when: ATTACKS,
      onlyIf: ({ foe }) => foe.allegiance !== "Imperium",
      text: "Incesante contra el Caos, Implacable contra Xenos.",
      power: ({ foe }) => ({ kind: "gain", rules: [foe.allegiance === "Caos" ? "Incesante" : "Implacable"] }),
    },
  ]),
  ...team("exodite-dragon-masters", [
    {
      limit: paid("exodite-dragon-masters-fire-8"),
      when: FIGHTS,
      weapon: /garras/i,
      onlyIf: ({ foe }) => hurtHalf(foe),
      text: "repite los dados de ataque que quieras contra un enemigo herido.",
      power: ANY,
    },
    { gear: "edm-clan-talismans", except: ["drakolithe"], limit: ROUND, when: ATTACKS, text: FIXES, power: FIX },
    { gear: "edm-dragonscale-mesh", except: ["drakolithe"], limit: ROUND, when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
  ]),
  ...team("goremongers", [
    {
      ploys: ["goremongers-strat-4"],
      when: SHOT_AT,
      token: mine("gm-tank"),
      text: "repite un dado de defensa con el tanque a medio, o los que quieras si está lleno.",
      power: (context) => reroll(ownTokens(context, "me", "gm-tank") > 1 ? null : 1)(context),
    },
    { id: "gm-apotheosis", name: "Apoteosis inminente", onlyFor: ["goremonger-blood-herald"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("hernkyn-yaegirs", [
    { gear: "hy-kv-ceramide-undersuit", when: SHOT_AT, onlyIf: spreads, text: "repite un dado de defensa contra Área o Ráfaga.", power: ONE },
    {
      id: "hy-no-kin",
      name: "Ningún Kin Atrás",
      onlyIf: ({ me }) => me.uses.some(({ id }) => id === "hernkyn-yaegirs-fire-7"),
      when: ATTACKS,
      text: 'un fallo pasa a éxito normal, o un éxito normal a crítico. Solo a 3" o menos del marcador de Kin Caído.',
      power: raise("either"),
    },
  ]),
  ...team("inquisitorial-agents", [
    {
      ploys: ["inquisitorial-agents-strat-4"],
      when: SHOT_AT,
      fact: fact("jurisdiction", "Dónde está tu agente", { near: 'A 3" o menos de un objetivo', contests: "Disputa el marcador" }),
      text: "repite un dado de defensa, o los de un mismo resultado si disputa el marcador.",
      power: ({ option }) => (option === "contests" ? { kind: "reroll", limit: null, sameValue: true } : { kind: "reroll", limit: 1 }),
    },
    { gear: "ia-armoured-bodysuits", except: ["inquisitorial-tome-skull"], when: SHOT_AT, onlyIf: ({ me }) => me.save === 5, text: "retiene un 4 de defensa como éxito normal.", power: raise("fail", 1, 4) },
    {
      id: "ia-guide",
      name: "Guía del Místico",
      token: mine("ia-guidance"),
      when: ATTACKS,
      text: "un fallo pasa a éxito normal, o un éxito normal a crítico.",
      power: raise("either"),
    },
    {
      id: "ia-protection",
      name: "Protección del Místico",
      token: mine("ia-protection"),
      when: SHOT_AT,
      text: "un fallo pasa a éxito normal, o un éxito normal a crítico.",
      power: raise("either"),
    },
  ]),
  ...team("legion-of-the-damned", [
    {
      id: "lod-burning-malice",
      name: "Malicia ardiente",
      ploys: ["legion-of-the-damned-strat-2"],
      limit: { per: "round", times: ({ round }) => Math.min(4, round) },
      when: ACTS,
      text: "gasta un punto de Malicia para repetir un dado, si tienes menos éxitos que Pyromortis.",
      power: ({ me }) => ({ kind: "reroll", limit: 1, below: Math.min(4, me.round) }),
    },
    { limit: paid("legion-of-the-damned-fire-8"), when: ATTACKS, text: "Incesante. Solo contra un enemigo en tu territorio.", power: gain("Incesante") },
    {
      id: "lod-wrath-manifested",
      name: "La ira del Emperador al materializarse",
      limit: paid("legion-of-the-damned-fire-8"),
      when: ATTACKS,
      text: "Implacable. Solo contra un enemigo en tu territorio y si se materializó en esta activación.",
      power: gain("Implacable"),
    },
    { gear: "lod-seals-of-execration", limit: ROUND, when: ATTACKS, text: FIXES, power: FIX },
    { id: "lod-iron-halo", name: "Halo de Hierro", onlyFor: ["legion-of-the-damned-sergeant"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("mandrakes", [{ ploys: ["mandrakes-strat-4"], when: ATTACKS, text: "repite un dado de ataque. Solo si está en sombra.", power: ONE }]),
  ...team("murderwing", [
    { ploys: ["murderwing-strat-2"], when: SHOT_AT, text: `${ONE_SAVE} Solo si está al menos 2" sobre el suelo o usó impulso en este punto de inflexión.`, power: ONE },
  ]),
  ...team("nemesis-claw", [
    { ploys: ["nemesis-claw-strat-2"], when: ATTACKS, onlyIf: ({ foe }) => foe.op.damage > 0, text: "repite un dado de ataque contra quien ya había perdido heridas.", power: ONE },
    {
      limit: paid("nemesis-claw-fire-6"),
      when: ATTACKS,
      onlyIf: ({ foe }) => foe.allegiance === "Imperium",
      text: "Incesante contra IMPERIUM, Implacable contra ADEPTUS ASTARTES.",
      power: ({ foe }) => ({ kind: "gain", rules: [isAstartes(foe) ? "Implacable" : "Incesante"] }),
    },
    {
      id: "nc-portent",
      name: "Portento",
      needs: "nemesis-claw-visionary",
      limit: ROUND,
      when: SHOT_AT,
      text: `gasta un punto de Presciencia: ${NO_DAMAGE}`,
      power: IGNORE,
    },
  ]),
  ...team("nobz-mob", [
    {
      ploys: ["nobz-mob-strat-4"],
      except: ["nobz-mob-bomb-grot", "nobz-mob-knife-grot", "nobz-mob-gun-grot"],
      when: SHOT_AT,
      text: "repite tantos dados de defensa como dados de ataque repitió el rival.",
      power: reroll("rival"),
    },
    {
      limit: paid("nobz-mob-fire-7"),
      except: ["nobz-mob-bomb-grot", "nobz-mob-knife-grot", "nobz-mob-gun-grot"],
      when: MELEE,
      text: "ningún bando puede bloquear en este combate.",
      power: () => ({ kind: "noBlocks" }),
    },
    {
      id: "nm-riled",
      name: "Cabreo",
      token: mine("nm-riled"),
      when: MELEE,
      onlyIf: engaged,
      text: "gasta la ficha: su primer golpe hace 1D3 de daño más.",
      power: () => ({ kind: "gain", rules: [], extraStrike: "D3" }),
    },
  ]),
  ...team("ratlings", [
    { gear: "rat-purloined-rations", limit: ROUND, when: SHOOTS, weapon: /^Rifle /, text: "mejora 1 el Impacto con los dados ya tirados.", power: () => ({ kind: "sharpen" }) },
    { gear: "rat-lucky-round", limit: ROUND, when: SHOOTS, weapon: /^Rifle /, text: "Severo.", power: gain("Severo") },
  ]),
  ...team("raveners", [
    {
      ploys: ["raveners-strat-3"],
      when: SHOT_AT,
      fact: TUNNEL,
      text: "repite un dado de defensa si excavó en este punto de inflexión, o los de un mismo resultado si está en tu túnel.",
      power: ({ option }) => (option === "inside" ? { kind: "reroll", limit: null, sameValue: true } : { kind: "reroll", limit: 1 }),
    },
  ]),
  ...team("sanctifiers", [
    { ploys: ["sanctifiers-strat-1"], when: SHOT_AT, text: "repite los dados de defensa de un mismo resultado. Solo si le beneficia el Sermón.", power: SAME },
    { limit: paid("sanctifiers-fire-5"), when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
    { limit: paid("sanctifiers-fire-6"), when: ATTACKS, text: "repite los dados de ataque que quieras. Solo contra un enemigo dentro del alcance de un Orador.", power: ANY },
    { gear: "san-purity-seals", limit: ROUND, when: ACTS, text: FIXES, power: FIX },
  ]),
  ...team("scout-squad", [
    { ploys: ["scout-squad-strat-1"], when: SHOT_AT, text: `${ONE_SAVE} Solo en cobertura y a más de 6" de los enemigos que lo ven.`, power: ONE },
    {
      limit: paid("scout-squad-fire-7"),
      when: ACTS,
      text: "tras repetir, un éxito normal pasa a crítico. Solo si es el primero de los tuyos en Disparar o Combatir, o si el objetivo tiene más Heridas que él.",
      power: raise("normal"),
    },
    { id: "sc-target", name: "Objetivo", when: ATTACKS, token: theirs("sc-target"), text: "repite un dado de ataque.", power: ONE },
  ]),
  ...team("spectre-squad", [
    { id: "sp-weapon-assist", name: "Asistencia de arma", needs: "spectre-squad-loader", except: ["spectre-squad-loader"], when: SHOOTS, text: "repite un dado de ataque. Solo con el Cargador cerca.", power: ONE },
  ]),
  ...team("tempestus-aquilons", [
    { ploys: ["tempestus-aquilons-strat-3"], when: SHOT_AT, token: theirs("ta-detected"), text: ONE_SAVE, power: ONE },
    {
      limit: paid("tempestus-aquilons-fire-5"),
      when: ACTS,
      text: 'repite los dados de ataque que quieras. Solo con el objetivo a 6" o menos y si está en territorio rival, aterrizó o saltó desde 2" o más en esta activación.',
      power: ANY,
    },
  ]),
  ...team("vespid-stingwings", [
    { id: "vs-communion", name: "Comunión", except: ["oversight-drone"], when: SHOOTS, text: "gasta 1 punto de Comunión para repetir un dado de ataque.", power: ONE },
  ]),
  ...team("wolf-scouts", [
    { ploys: ["wolf-scouts-strat-1"], when: SHOT_AT, text: `${ONE_SAVE} Solo si está por completo en tu TORMENTA.`, power: ONE },
    { limit: paid("wolf-scouts-fire-6"), except: ["wolf-scouts-lobo-fenrisiano"], when: MELEE, text: 'repite los dados de ataque que quieras. Solo si combate a más de 5" de tus demás agentes.', power: ANY },
    { limit: paid("wolf-scouts-fire-8"), except: ["wolf-scouts-lobo-fenrisiano"], when: SHOT_AT, text: TO_CRIT, power: raise("normal") },
    { gear: "ws-wolfteeth-necklaces", except: ["wolf-scouts-lobo-fenrisiano"], limit: ROUND, when: ATTACKS, text: FIXES, power: FIX },
  ]),
  ...team("wrecka-krew", [
    { ploys: ["wrecka-krew-strat-4"], when: SHOT_AT, onlyIf: engaged, text: ONE_SAVE, power: ONE },
    { limit: paid("wrecka-krew-fire-7"), except: ["wrecka-krew-garrapato-bomba"], when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
    { id: "wk-rampage", name: "Arrase Destroza", except: ["wrecka-krew-garrapato-bomba"], when: ATTACKS, text: "un fallo pasa a éxito normal por cada punto Wrecka que gastes, 2 como mucho.", power: raise("fail", 2) },
  ]),
  // Reglas de ficha ya cotejadas de equipos cuyos ardides todavía no lo están.
  ...team("elucidian-starstriders", [
    { id: "es-hardy", name: "Resistente", onlyFor: ["voidmaster"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
  ]),
  ...team("blooded", [
    {
      id: "bl-gaze",
      name: "Mirada de los Dioses",
      when: ATTACKS,
      token: mine("bl-blooded"),
      onlyIf: (context) => context.me.op.templateId === "bl-chieftain" || ownTokens(context, "me", "bl-gaze") > 0,
      text: "un éxito normal pasa a crítico.",
      power: raise("normal"),
    },
    {
      id: "bl-whispered-gaze",
      name: "Mirada de los Dioses",
      onlyFor: ["bl-sharpshooter"],
      when: SHOOTS,
      token: theirs("bl-whispered"),
      onlyIf: (context) => ownTokens(context, "me", "bl-blooded") * ownTokens(context, "me", "bl-gaze") === 0,
      text: "un éxito normal pasa a crítico.",
      power: raise("normal"),
    },
  ]),
  ...team("death-korps", [
    { id: "dk-dig-in", name: "Orden: Atrincherarse", when: SHOT_AT, token: mine("dk-dig-in"), onlyIf: ({ shot }) => shot.inCover, text: "repite todos los dados de defensa de un mismo resultado.", power: SAME },
  ]),
  ...team("hand-of-the-archon", [
    { id: "hota-pain", name: "Dolor", when: ALWAYS, token: mine("hota-pain"), text: "gasta una ficha para repetir todos los dados de un mismo resultado.", power: SAME },
  ]),
  ...team("hearthkyn-salvagers", [
    { id: "hs-weavefield", name: "Cresta de campo tejido", onlyFor: ["hearthkyn-theyn"], limit: BATTLE, when: SHOT_AT, text: NO_DAMAGE, power: IGNORE },
    { id: "hs-grudge", name: "Rencor", when: ATTACKS, token: theirs("hs-grudge"), text: "un éxito normal pasa a crítico por cada ficha de Rencor del enemigo.", power: (context) => raise("normal", ownTokens(context, "foe", "hs-grudge"))(context) },
  ]),
  ...team("novitiates", [
    { id: "nov-guidance", name: "Guía", group: "nov-faith", when: ATTACKS, text: "gasta 1 punto de Fe para repetir un dado.", power: ONE },
    { id: "nov-blessing", name: "Bendición", group: "nov-faith", when: ATTACKS, text: "gasta 2 puntos de Fe: un éxito normal pasa a crítico.", power: raise("normal") },
    { id: "nov-intervention", name: "Intervención", group: "nov-faith", when: ATTACKS, text: "gasta 3 puntos de Fe: un fallo pasa a éxito normal.", power: raise("fail") },
    { id: "nov-guidance-save", name: "Guía", group: "nov-faith", when: SHOT_AT, text: "gasta 1 punto de Fe para repetir un dado.", power: ONE },
    { id: "nov-blessing-save", name: "Bendición", group: "nov-faith", when: SHOT_AT, text: "gasta 2 puntos de Fe: un éxito normal pasa a crítico.", power: raise("normal") },
    { id: "nov-intervention-save", name: "Intervención", group: "nov-faith", when: SHOT_AT, text: "gasta 3 puntos de Fe: un fallo pasa a éxito normal.", power: raise("fail") },
  ]),
];
