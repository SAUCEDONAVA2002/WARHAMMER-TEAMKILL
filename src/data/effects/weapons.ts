import { addRules, dropRules, hasRule, ownTokens, standing, type EffectContext, type SideDraft } from "../../lib/effectDraft";
import { parseWeaponRules } from "../../lib/kt24Rules";
import { aplChange, tokensOn } from "../../lib/tokens";
import { attacks, balancedOrCeaseless, both, clearSight, damage, fewerAttacks, gain, hold, ignorePiercing, ignoreSaturate, ignoreWound, onlySixes, softenPiercing, usesSkill, worsenFoe } from "./apply";
import { ACTS, ATTACKS, fact, FIGHTS, HURT, MELEE, mine, SHOOTS, ours, SHOT_AT, team, theirs } from "./build";
import { CHARGED, CONTESTS, FAR, MATRIX, MOVED, NEAR, SERMON, SHADOW, STILL, STORM, TUNNEL } from "./facts";

const CLOAK = "si guarda cobertura, retiene una salvación más o convierte una en crítica, a elección del defensor.";

const isHurt = ({ op }: SideDraft): boolean => op.damage > 0;
const piercing = ({ foe }: EffectContext): boolean => {
  const { piercing: always, piercingCrits } = parseWeaponRules(foe.weapon.rules);
  return always + piercingCrits > 0;
};
const readied = ({ foe }: EffectContext): boolean => !foe.op.activated;
const expended = ({ foe }: EffectContext): boolean => foe.op.activated;
const lethalOver = ({ foe }: EffectContext): boolean => foe.wounded || foe.op.maxWounds <= 7;
const apl = ({ op }: SideDraft): number => Math.min(4, Math.max(1, op.baseApl + aplChange(op)));

/** Los primeros en activarse del punto de inflexión, hasta la mitad de los que siguen en juego. */
const inFirstHalf = ({ me }: EffectContext): boolean =>
  !me.op.activated && standing(me).filter((mate) => mate.activated).length < Math.ceil(standing(me).length / 2);
const isLastReadied = ({ me }: EffectContext): boolean =>
  !me.op.activated && standing(me).every((mate) => mate.id === me.op.id || mate.activated);

const BOLT = /b[oó]lter/i;
const ONCE = { per: "round" } as const;
const ONCE_THIS_ACTIVATION = { per: "round", lasts: "activation" } as const;

const SERVITORS = ["bc-autoproxy", "bc-breacher", "bc-technomedic", "bc-combat-servitor", "bc-gun-servitor"];
const ABERRANTS = ["chaos-cult-mutant", "chaos-cult-torment"];
const OGRYNS = ["bullgryn", "ogryn"];
const AVENGERS = ["bok-dire-avenger-exarch", "bok-dire-avenger-warrior"];
const BANSHEES = ["bok-banshee-exarch", "bok-banshee-warrior"];
const GROTS = ["nobz-mob-bomb-grot", "nobz-mob-knife-grot", "nobz-mob-gun-grot"];
const DRONES = ["xv26-stealth-battlesuits-gun-drone", "xv26-stealth-battlesuits-marker-drone"];
const LOW = fact("low", 'El objetivo está al menos 2" más abajo');
const HIGH = fact("high", 'Está al menos 2" sobre el suelo o usó impulso en esta activación');
const CONTAGION = 'el rival empeora 1 su Impacto (no se suma a estar Herido) y resta 2" a su Movimiento.';

const IGNORES_WOUND = "ignora el penalizador a Impacto por estar Herido.";
const BLADEWORK = "1 Ataque más (máximo 4) y Equilibrado, o Incesante si ya lo tenía.";
const SPECIAL_AMMO = ['Área 1"', "Devastadora 1", "Letal 5+", "Críticos de penetración 1", "Saturación", "Severo"];
const DOCTRINE = ["angels-of-death-strat-1", "angels-of-death-fire-5"];

/** Lo que cambia el arma, el Impacto, los Ataques, la Salvación o la visibilidad antes de tirar. */
export const WEAPON_EFFECTS = [
  ...team("angels-of-death", [
    { id: "aod-doctrine-devastator", ploys: DOCTRINE, chosen: "devastator", when: SHOOTS, fact: FAR, text: "Equilibrado.", apply: gain("Equilibrado") },
    { id: "aod-doctrine-tactical", ploys: DOCTRINE, chosen: "tactical", when: SHOOTS, fact: NEAR, text: "Equilibrado.", apply: gain("Equilibrado") },
    { id: "aod-doctrine-assault", ploys: DOCTRINE, chosen: "assault", when: MELEE, text: "Equilibrado.", apply: gain("Equilibrado") },
    { ploys: ["angels-of-death-strat-3"], when: ATTACKS, onlyIf: ({ me }) => me.wounded, text: IGNORES_WOUND, apply: ignoreWound },
    { tactic: "aggressive", when: MELEE, text: "Desgarradora.", apply: gain("Desgarradora") },
    { tactic: "sharpshooter", when: SHOOTS, weapon: BOLT, fact: STILL, text: "Preciso 1 y Severo.", apply: gain("Preciso 1", "Severo") },
    { tactic: "siege-specialist", when: SHOOTS, text: "Saturación.", apply: gain("Saturación") },
    { gear: "aod-auspex", when: SHOOTS, limit: ONCE_THIS_ACTIVATION, text: 'los enemigos a 8" o menos no pueden estar oscurecidos.', apply: clearSight },
    { id: "aod-eliminator-cloak", name: "Capa de camuflaje", onlyFor: ["aod-eliminator"], when: SHOT_AT, text: "se ignora Saturación.", apply: ignoreSaturate },
  ]),
  ...team("deathwatch", [
    {
      ploys: ["dw-strat-tacticas-mision"],
      when: ACTS,
      onlyIf: ({ me, foe }) =>
        me.uses.some((use) => use.id === "dw-strat-tacticas-mision" && use.round === me.round && use.choice === foe.op.orderState),
      text: "Equilibrado contra la orden elegida.",
      apply: gain("Equilibrado"),
    },
    { ploys: ["dw-strat-sin-miedo"], when: ATTACKS, onlyIf: ({ me }) => me.wounded, text: IGNORES_WOUND, apply: ignoreWound },
    {
      limit: { ...ONCE_THIS_ACTIVATION, ploy: "dw-fire-auspex", cost: 1 },
      when: SHOOTS,
      text: "Saturación, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Saturación"), clearSight),
    },
    {
      id: "dw-special-ammo",
      name: "Munición de edición especial",
      when: SHOOTS,
      weapon: /^(?!Bomba de fusión)/,
      onlyIf: ({ me }) => !me.weapon.grenade,
      limit: { ...ONCE, options: SPECIAL_AMMO.map((rule) => ({ id: rule, label: rule })) },
      text: "el arma gana la regla elegida (Área no vale con Ráfaga).",
      apply: ({ me, option }) => {
        const blast = option?.startsWith("Área") ?? false;
        if (option && !(blast && parseWeaponRules(me.weapon.rules).torrent > 0)) addRules(me, option);
      },
    },
    { id: "dw-demolisher", name: "Asalto brutal", onlyFor: ["deathwatch-demolisher"], when: FIGHTS, weapon: /^Martillo/, text: "Brutal.", apply: gain("Brutal") },
    {
      id: "dw-demolisher-charge",
      name: "Asalto brutal",
      onlyFor: ["deathwatch-demolisher"],
      when: FIGHTS,
      weapon: /^Martillo/,
      fact: CHARGED,
      text: "Incesante.",
      apply: gain("Incesante"),
    },
  ]),
  ...team("plague-marines", [
    {
      ploys: ["plague-marines-strat-1"],
      when: HURT,
      token: { on: "foe", id: "pm-poison" },
      fact: fact("contagion", 'El rival envenenado está visible a 3" o menos de un Marine de Plaga'),
      text: CONTAGION,
      apply: worsenFoe,
    },
    {
      id: "pm-contagion-icon",
      name: "Contagio",
      ploys: ["plague-marines-strat-1"],
      needs: "icon-bearer",
      when: HURT,
      onlyIf: (context) => ownTokens(context, "foe", "pm-poison") === 0,
      fact: fact("contagion", 'El rival está visible a 3" o menos del Portador del Icono'),
      text: CONTAGION,
      apply: worsenFoe,
    },
    {
      ploys: ["plague-marines-strat-2"],
      when: ACTS,
      fact: fact("slow", 'En esta activación no se movió más de 3"'),
      text: "Incesante.",
      apply: gain("Incesante"),
    },
    { id: "pm-heavy-death-reply", name: "Muerte pesada", ploys: ["plague-marines-strat-2"], when: ["reply"], text: "Incesante al replicar.", apply: gain("Incesante") },
    { gear: "pm-plague-rounds", when: SHOOTS, weapon: BOLT, text: "Veneno* y Severo.", apply: gain("Veneno*", "Severo") },
    { gear: "pm-plague-bells", when: ATTACKS, onlyIf: ({ me }) => me.wounded, text: IGNORES_WOUND, apply: ignoreWound },
    {
      id: "pm-toxic",
      name: "Tóxica*",
      when: ATTACKS,
      onlyIf: ({ me }) => me.weapon.rules.some((rule) => /tóxica/i.test(rule)),
      token: { on: "foe", id: "pm-poison" },
      text: "suma 1 a los dos daños contra quien ya tenía tu ficha de Veneno.",
      apply: damage(1),
    },
  ]),
  ...team("battleclade", [
    {
      ploys: ["battleclade-strat-3"],
      onlyFor: SERVITORS,
      when: ATTACKS,
      fact: fact("noosphere", 'Está a 6" o menos de un Auto-Proxy o del Supervisor'),
      text: "Preciso 1.",
      apply: gain("Preciso 1"),
    },
    { ploys: ["battleclade-strat-4"], when: MELEE, fact: CONTESTS, text: "1 Ataque más (máximo 4).", apply: attacks(1, 4) },
    { gear: "bc-electromantic-capacitors", when: FIGHTS, text: "Choque.", apply: gain("Choque") },
    { id: "bc-capacitors-reply", name: "Condensadores electromantes", gear: "bc-electromantic-capacitors", when: ["reply"], text: "Choque y Severo.", apply: gain("Choque", "Severo") },
  ]),
  ...team("blades-of-khaine", [
    { ploys: ["blades-of-khaine-strat-3"], when: FIGHTS, onlyIf: readied, text: "Incesante contra un enemigo preparado.", apply: gain("Incesante") },
    { ploys: ["blades-of-khaine-strat-4"], when: SHOOTS, onlyIf: expended, text: "Incesante contra un enemigo ya activado.", apply: gain("Incesante") },
    { id: "bok-banshee-mask", name: "Máscara Banshee", onlyFor: BANSHEES, when: FIGHTS, text: "el rival empeora 1 su Impacto (no se suma a estar Herido).", apply: worsenFoe },
    {
      id: "bok-avenger-exarch",
      name: "Exarca Vengador",
      needs: "bok-dire-avenger-exarch",
      when: SHOT_AT,
      onlyIf: piercing,
      fact: fact("exarch", 'Está a 2" o menos del Exarca Vengador y visible para él'),
      text: "se ignora Penetración.",
      apply: ignorePiercing,
    },
    {
      id: "bok-avenger-vigilance",
      name: "Vigilancia del Vengador",
      onlyFor: AVENGERS,
      when: SHOOTS,
      weapon: /catapulta shuriken/i,
      limit: { ...ONCE, times: aspectTimes },
      text: "Letal 5+.",
      apply: gain("Letal 5+"),
    },
    {
      id: "bok-thousand-edges",
      name: "Muerte de Mil Filos",
      onlyFor: AVENGERS,
      when: SHOOTS,
      weapon: /catapulta shuriken/i,
      limit: { ...ONCE, times: aspectTimes },
      text: 'Ráfaga 2" con un solo blanco secundario.',
      apply: gain('Ráfaga gemela 2"'),
    },
    {
      id: "bok-dying-flame",
      name: "Furia de la Llama Moribunda",
      onlyFor: AVENGERS,
      when: ATTACKS,
      onlyIf: ({ me }) => me.wounded,
      limit: { ...ONCE, times: aspectTimes, lasts: "nextActivation" },
      text: IGNORES_WOUND,
      apply: ignoreWound,
    },
  ]),
  ...team("brood-brothers", [
    { id: "bb-patriarch-piercing", name: "Patriarca", onlyFor: ["bb-patriarch"], when: SHOT_AT, onlyIf: piercing, text: "se ignora Penetración.", apply: ignorePiercing },
  ]),
  ...team("canoptek-circle", [
    {
      ploys: ["canoptek-circle-strat-3"],
      when: SHOOTS,
      fact: fact("matrix-shot", "La matriz se interpone o el objetivo está dentro de ella"),
      text: "Incesante.",
      apply: gain("Incesante"),
    },
    {
      ploys: ["canoptek-circle-strat-4"],
      when: MELEE,
      fact: fact("matrix-foe", "El enemigo está dentro de tu matriz o combate a alguien que ella protege"),
      text: "el enemigo resta 1 a los dos daños (mínimo 2).",
      apply: ({ foe }) => {
        foe.weapon.dmgNormal = Math.min(foe.weapon.dmgNormal, Math.max(2, foe.weapon.dmgNormal - 1));
        foe.weapon.dmgCrit = Math.min(foe.weapon.dmgCrit, Math.max(2, foe.weapon.dmgCrit - 1));
      },
    },
    { id: "cc-node-matrix", name: "Matriz de nodos obelisco", when: ATTACKS, fact: MATRIX, text: "Preciso 1.", apply: gain("Preciso 1") },
    { gear: "cc-phase-shifter", onlyFor: ["canoptek-geomancer"], when: SHOT_AT, onlyIf: piercing, limit: ONCE, text: "la Penetración del arma empeora 1.", apply: softenPiercing },
  ]),
  ...team("celestian-insidiants", [
    { ploys: ["celestian-insidiants-strat-1"], when: ACTS, token: theirs("ci-suspicion"), text: "Castigador.", apply: gain("Castigador") },
    { ploys: ["celestian-insidiants-strat-2"], when: ATTACKS, onlyIf: ({ me }) => me.wounded, text: "Equilibrado por estar herida.", apply: gain("Equilibrado") },
    { id: "ci-inspired", name: "Inspiradora", when: ATTACKS, token: mine("ci-inspiring"), text: "Severo.", apply: gain("Severo") },
    {
      id: "ci-warrior-inspired",
      name: "Guerrera",
      onlyFor: ["celestian-insidiants-warrior"],
      when: ATTACKS,
      token: mine("ci-inspiring"),
      text: "suma 1 al daño crítico.",
      apply: ({ me }) => {
        me.weapon.dmgCrit += 1;
      },
    },
    { id: "ci-wrath", name: "Bendición de Ira", when: ATTACKS, token: mine("ci-wrath"), text: "Incesante.", apply: gain("Incesante") },
    {
      id: "ci-antipsyker",
      name: "Antipsíquico*",
      when: ATTACKS,
      onlyIf: ({ me }) => me.weapon.rules.some((rule) => /antipsíquico/i.test(rule)),
      fact: fact("psyker", "El enemigo es PSÍQUICO"),
      text: "Letal 5+.",
      apply: gain("Letal 5+"),
    },
  ]),
  ...team("chaos-cult", [
    { ploys: ["chaos-cult-strat-1"], when: ATTACKS, onlyIf: ({ me }) => me.wounded, text: IGNORES_WOUND, apply: ignoreWound },
    { ploys: ["chaos-cult-strat-2"], except: ABERRANTS, when: MELEE, text: "Preciso 1.", apply: gain("Preciso 1") },
    { id: "cult-fervour-aberrant", name: "Embate Ferviente", ploys: ["chaos-cult-strat-2"], onlyFor: ABERRANTS, when: MELEE, text: "Preciso 2.", apply: gain("Preciso 2") },
    { ploys: ["chaos-cult-strat-4"], onlyFor: ABERRANTS, when: MELEE, text: "el rival empeora 1 su Impacto (no se suma a estar Herido).", apply: worsenFoe },
  ]),
  ...team("exodite-dragon-masters", [
    { ploys: ["exodite-dragon-masters-strat-1"], except: ["drakolithe"], when: SHOOTS, token: mine("edm-speed"), text: "Equilibrado con Velocidad 4+.", apply: gain("Equilibrado") },
    {
      ploys: ["exodite-dragon-masters-strat-2"],
      except: ["drakolithe"],
      when: FIGHTS,
      token: mine("edm-speed"),
      text: "Equilibrado con Velocidad 4+, Incesante con 7+.",
      apply: (context) => addRules(context.me, ownTokens(context, "me", "edm-speed") > 1 ? "Incesante" : "Equilibrado"),
    },
    {
      limit: { per: "round", ploy: "exodite-dragon-masters-fire-6", cost: 1, lasts: "nextActivation" },
      except: ["drakolithe"],
      when: ATTACKS,
      onlyIf: ({ me }) => me.wounded,
      text: IGNORES_WOUND,
      apply: ignoreWound,
    },
    { gear: "edm-lileathan-crystal-matrices", when: SHOOTS, weapon: /^(Carabina solar|Rifle largo)/, limit: ONCE_THIS_ACTIVATION, text: "Penetración 1.", apply: gain("Penetración 1") },
    { id: "edm-earthen-wrath", name: "Ira de la tierra", when: SHOOTS, weapon: /^Ira de la tierra$/, onlyIf: ({ shot }) => shot.inCover, text: "Letal 5+ contra un objetivo a cubierto.", apply: gain("Letal 5+") },
    {
      upgrade: "edm-up-speartip",
      onlyFor: ["clanblade"],
      when: FIGHTS,
      token: mine("edm-speed", 2),
      text: "con Velocidad 7+, +1 al daño normal cuerpo a cuerpo.",
      apply: ({ me }) => {
        me.weapon.dmgNormal += 1;
      },
    },
    {
      upgrade: "edm-up-speartip",
      id: "edm-up-speartip-first",
      name: "Punta de lanza del clan",
      onlyFor: ["clanblade"],
      when: FIGHTS,
      token: mine("edm-speed"),
      onlyIf: (context) => ownTokens(context, "me", "edm-speed") === 1,
      text: "con Velocidad 4+, tu primer golpe con un éxito normal hace 1 de daño más. Súmalo a mano.",
    },
    { upgrade: "edm-up-spectral-nimbus", onlyFor: ["clanblade"], when: MELEE, limit: ONCE, text: "el rival solo saca críticos con 6 (sin Letal, Desgarradora ni Severo).", apply: onlySixes },
    { upgrade: "edm-up-bladed-stance", onlyFor: ["clanblade"], when: MELEE, weapon: /^Espadas lunares/, text: "puedes resolver un éxito antes del orden normal, solo para bloquear." },
    {
      upgrade: "edm-up-focused-reflection",
      onlyFor: ["clanblade"],
      when: SHOT_AT,
      fact: fact("reflection", 'Le disparan desde 6" o menos'),
      text: "tras la acción, inflige 1 de daño al tirador por cada crítico que usaste para bloquear. Aplícalo a mano.",
    },
    {
      upgrade: "edm-up-fated-shot",
      onlyFor: ["leystalker"],
      when: SHOOTS,
      weapon: /^Rifle largo/,
      limit: {
        ...ONCE_THIS_ACTIVATION,
        options: [
          { id: "clear", label: "El objetivo no puede estar oscurecido" },
          { id: "allies", label: "Amigos en su zona de control no impiden elegirlo" },
        ],
      },
      text: "Disparo predestinado.",
      apply: ({ shot, option }) => {
        if (option === "clear") shot.obscured = false;
      },
    },
    {
      upgrade: "edm-up-gloaming-mantle",
      onlyFor: ["leystalker"],
      when: SHOT_AT,
      last: true,
      fact: fact("gloaming", 'Le disparan desde más de 8"'),
      text: "retiene un éxito sin tirarlo, o la cobertura como crítico.",
      apply: ({ me, foe, shot }) => {
        if (shot.inCover && !hasRule(foe, "saturate")) me.effects.cover ??= "crits";
        else me.effects.kept ??= "normal";
      },
    },
  ]),
  ...team("goremongers", [
    {
      ploys: ["goremongers-strat-3"],
      when: MELEE,
      token: mine("gm-tank"),
      text: "Equilibrado con el tanque a medio, Implacable si está lleno.",
      apply: (context) => addRules(context.me, ownTokens(context, "me", "gm-tank") > 1 ? "Implacable" : "Equilibrado"),
    },
    { limit: { ...ONCE, ploy: "goremongers-fire-7", cost: 1 }, when: FIGHTS, text: "Severo. Solo si cargó en esta activación.", apply: gain("Severo") },
    { gear: "gm-chaos-sigil", when: SHOT_AT, onlyIf: piercing, limit: ONCE, text: "la Penetración del arma empeora 1.", apply: softenPiercing },
  ]),
  ...team("hernkyn-yaegirs", [
    {
      ploys: ["hernkyn-yaegirs-strat-1"],
      when: SHOOTS,
      fact: fact("own-cover", "Tu agente está a cubierto desde la perspectiva del objetivo"),
      text: "Incesante, o Equilibrado si el arma ya lo tenía.",
      apply: ({ me }) => addRules(me, hasRule(me, "ceaseless") ? "Equilibrado" : "Incesante"),
    },
    { ploys: ["hernkyn-yaegirs-strat-2"], when: FIGHTS, last: true, text: BLADEWORK, apply: both(attacks(1, 4), balancedOrCeaseless) },
    {
      id: "hy-bladework-reply",
      name: "Maestría con la Hoja",
      ploys: ["hernkyn-yaegirs-strat-2"],
      when: ["reply"],
      onlyIf: ({ me }) => me.op.orderState === "conceal",
      last: true,
      text: BLADEWORK,
      apply: both(attacks(1, 4), balancedOrCeaseless),
    },
    { id: "hy-riflekyn-cloak", name: "Capa de camuflaje", onlyFor: ["yaegir-riflekyn"], when: SHOT_AT, text: `se ignora Saturación; ${CLOAK}`, apply: both(ignoreSaturate, hold({ cover: "choice" })) },
    {
      gear: "hy-stabilised-bolt-shells",
      when: SHOOTS,
      weapon: /^Escopeta bólter \(largo alcance\)/,
      limit: { ...ONCE, times: 2 },
      text: "mejora 1 el Impacto, suma 1 a los dos daños y gana Preciso 1.",
      apply: both(damage(1), gain("Preciso 1"), ({ me }) => {
        me.weapon.hit -= 1;
      }),
    },
    { gear: "hy-firestorm-bolt-shells", when: SHOOTS, weapon: /^Escopeta bólter \(corto alcance\)/, limit: ONCE, text: 'Área 1".', apply: gain('Área 1"') },
  ]),
  ...team("inquisitorial-agents", [
    { ploys: ["inquisitorial-agents-strat-3"], when: ATTACKS, token: theirs("ia-quarry"), text: "Incesante.", apply: gain("Incesante") },
    { id: "ia-penal-legionnaire", name: "Legionario penal", onlyFor: ["inquisitorial-penal-legionnaire"], when: ATTACKS, onlyIf: ({ foe }) => isHurt(foe), text: "Implacable contra un enemigo que perdió heridas.", apply: gain("Implacable") },
    {
      id: "ia-denunciation",
      name: "Tomo de Denuncia",
      when: ATTACKS,
      fact: fact("denunciation", 'Tomo de Denuncia: tu agente y el enemigo están a 2" o menos del portador'),
      text: "1 Ataque más.",
      apply: attacks(1, Number.POSITIVE_INFINITY),
    },
    {
      id: "ia-sanctification",
      name: "Tomo de Santificación",
      when: HURT,
      fact: fact("sanctification", 'Tomo de Santificación: tu agente está a 2" o menos del portador'),
      text: "el enemigo tira 1 Ataque menos (mínimo 2).",
      apply: fewerAttacks(2),
    },
  ]),
  ...team("legion-of-the-damned", [
    {
      ploys: ["legion-of-the-damned-strat-1"],
      when: SHOOTS,
      weapon: /^(Pistola bólter|Bólter)$/,
      onlyIf: ({ me, foe }) => Math.min(4, me.round) >= apl(foe),
      text: "Letal 5+, porque el Pyromortis iguala el LPA del objetivo.",
      apply: gain("Letal 5+"),
    },
    { ploys: ["legion-of-the-damned-strat-4"], when: FIGHTS, text: "1 Ataque más (máximo 5).", apply: attacks(1, 5) },
    { id: "lod-pyromortis", name: "Pyromortis 4", when: ATTACKS, onlyIf: ({ me }) => me.round >= 4, text: "suma 1 a los dos daños.", apply: damage(1) },
    {
      gear: "lod-gheist-shells",
      when: SHOOTS,
      weapon: /^(Pistola bólter|Bólter)$/,
      limit: ONCE,
      text: 'Saturación y 1" Devastadora 1.',
      apply: gain("Saturación", '1" Devastadora 1'),
    },
  ]),
  ...team("mandrakes", [
    { id: "mk-umbral", name: "Entidades Umbrías", when: SHOT_AT, onlyIf: piercing, text: "se ignora Penetración.", apply: ignorePiercing },
    {
      id: "mk-umbral-shadow",
      name: "Entidades Umbrías",
      when: SHOT_AT,
      fact: SHADOW,
      text: "mejora 1 su Salvación.",
      apply: ({ me }) => {
        me.save -= 1;
      },
    },
    { gear: "mk-soul-gem", when: SHOOTS, weapon: /^Ráfaga funesta$/, limit: ONCE, text: 'Área 1".', apply: gain('Área 1"') },
  ]),
  ...team("murderwing", [
    {
      ploys: ["murderwing-strat-1"],
      when: ACTS,
      onlyIf: ({ foe }) => isHurt(foe) || aplChange(foe.op) < 0,
      text: "Castigador contra quien perdió heridas o tiene menos LPA.",
      apply: gain("Castigador"),
    },
    {
      id: "murderwing-prey-below",
      name: "Sacrificar al débil",
      ploys: ["murderwing-strat-1"],
      when: ACTS,
      onlyIf: ({ foe }) => !isHurt(foe) && aplChange(foe.op) >= 0,
      fact: LOW,
      text: "Castigador.",
      apply: gain("Castigador"),
    },
    { ploys: ["murderwing-strat-3"], when: ATTACKS, fact: HIGH, text: "Equilibrado.", apply: gain("Equilibrado") },
    {
      id: "murderwing-challenge",
      name: "Desafío",
      onlyFor: ["murderwing-chaos-champion"],
      when: MELEE,
      token: theirs("mw-challenge"),
      fact: fact("challenge", "Desafío: regla del arma del Campeón", {
        Equilibrado: "Equilibrado",
        Brutal: "Brutal",
        Castigador: "Castigador",
        Severo: "Severo",
        Choque: "Choque",
      }),
      text: "el arma gana la regla elegida.",
      apply: ({ me, option }) => option && addRules(me, option),
    },
  ]),
  ...team("nemesis-claw", [
    {
      id: "nc-warrior",
      name: "Guerrero",
      onlyFor: ["nemesis-claw-warrior"],
      when: ATTACKS,
      onlyIf: lethalOver,
      text: "Letal 5+ contra un enemigo herido o de 7 Heridas o menos.",
      apply: gain("Letal 5+"),
    },
    { id: "nc-trophy-bearer", name: "Trofeo macabro", when: MELEE, token: mine("nc-trophy"), text: "el enemigo tira 1 Ataque menos.", apply: fewerAttacks(1) },
    {
      gear: "nc-grisly-trophy",
      when: HURT,
      token: ours("nc-trophy"),
      onlyIf: ({ me, foe }) => foe.weapon.kind === "ranged" || tokensOn(me.op, "nc-trophy", me.op.playerId) === 0,
      fact: fact("trophy", 'El enemigo está visible a 2" o menos de quien lleva el Trofeo macabro'),
      text: "el enemigo tira 1 Ataque menos.",
      apply: fewerAttacks(1),
    },
  ]),
  ...team("nobz-mob", [
    { ploys: ["nobz-mob-strat-1"], when: SHOOTS, text: "Castigador.", apply: gain("Castigador") },
    { ploys: ["nobz-mob-strat-2"], when: MELEE, text: "Equilibrado.", apply: gain("Equilibrado") },
    {
      gear: "nm-bosspoles",
      except: GROTS,
      when: ATTACKS,
      text: "su Impacto no puede ser peor que 5+.",
      apply: ({ me }) => {
        me.hitCap = 5;
      },
    },
    {
      gear: "nm-mek-speshul",
      when: SHOOTS,
      weapon: /^(?!Gran akribillador kustom).*(akribillador|piztola)/i,
      limit: ONCE,
      text: "suma 1 a los dos daños. Al acabar, anota 1 de daño al tirador por cada fallo descartado.",
      apply: damage(1),
    },
    {
      id: "nm-hacka-plates",
      name: "Jefe Hacka",
      onlyFor: ["nobz-mob-hacka-boss"],
      when: HURT,
      last: true,
      text: "el rival solo retiene críticos con 6: se quitan Letal, Desgarradora y Severo.",
      apply: onlySixes,
    },
  ]),
  ...team("ratlings", [
    {
      ploys: ["ratlings-strat-2"],
      onlyFor: OGRYNS,
      when: ATTACKS,
      fact: fact("front-line", 'Está en territorio rival o a 3" o menos de un objetivo'),
      text: "Equilibrado.",
      apply: gain("Equilibrado"),
    },
    {
      ploys: ["ratlings-strat-4"],
      when: SHOOTS,
      weapon: /^Rifle /,
      fact: fact("elite-shot", 'El objetivo está a más de 6" y no ha cargado, retrocedido ni se ha reposicionado'),
      text: "Equilibrado.",
      apply: gain("Equilibrado"),
    },
  ]),
  ...team("raveners", [
    {
      ploys: ["raveners-strat-1"],
      when: FIGHTS,
      fact: TUNNEL,
      text: "Equilibrado si excavó, Incesante si está en tu túnel.",
      apply: ({ me, option }) => addRules(me, option === "inside" ? "Incesante" : "Equilibrado"),
    },
    { id: "rav-warrior", name: "Guerrero", onlyFor: ["ravener-warrior"], when: ATTACKS, onlyIf: ({ foe }) => isHurt(foe), text: "Letal 5+ contra un enemigo que perdió heridas.", apply: gain("Letal 5+") },
    {
      id: "rav-warrior-retreat",
      name: "Guerrero",
      onlyFor: ["ravener-warrior"],
      when: ATTACKS,
      onlyIf: ({ foe }) => !isHurt(foe),
      fact: fact("fell-back", "El enemigo retrocedió en este punto de inflexión"),
      text: "Letal 5+.",
      apply: gain("Letal 5+"),
    },
  ]),
  ...team("sanctifiers", [
    { ploys: ["sanctifiers-strat-2"], when: MELEE, fact: SERMON, text: "Incesante.", apply: gain("Incesante") },
    {
      ploys: ["sanctifiers-strat-3"],
      when: FIGHTS,
      fact: fact("sermon-charge", "Le beneficia el Sermón y cargó en esta activación"),
      text: "Letal 5+.",
      apply: gain("Letal 5+"),
    },
  ]),
  ...team("scout-squad", [
    {
      ploys: ["scout-squad-strat-2"],
      when: ACTS,
      fact: fact("ambush", "Pasó de Oculto a En guardia, o no era visible al empezar su activación"),
      text: "Equilibrado, o Incesante si el objetivo ya se activó.",
      apply: ({ me, foe }) => addRules(me, foe.op.activated ? "Incesante" : "Equilibrado"),
    },
    {
      limit: { per: "round", ploy: "scout-squad-fire-6", cost: 1, lasts: "nextActivation" },
      when: ATTACKS,
      onlyIf: ({ me }) => me.wounded,
      text: IGNORES_WOUND,
      apply: ignoreWound,
    },
    { gear: "sc-targeting-oculars", when: SHOOTS, limit: { ...ONCE, times: 2 }, text: "Letal 5+ y Saturación.", apply: gain("Letal 5+", "Saturación") },
    { id: "sc-sniper-cloak", name: "Capa de camuflaje", onlyFor: ["sniper"], when: SHOT_AT, text: `se ignora Saturación; ${CLOAK}`, apply: both(ignoreSaturate, hold({ cover: "choice" })) },
  ]),
  ...team("spectre-squad", [
    {
      ploys: ["spectre-squad-strat-2"],
      when: SHOOTS,
      fact: fact("own-cover", "Tu agente está en cobertura respecto al objetivo"),
      text: "Equilibrado.",
      apply: gain("Equilibrado"),
    },
    {
      ploys: ["spectre-squad-strat-3"],
      when: SHOOTS,
      weapon: /^(?!Tronador automático \(supresión\))/,
      fact: fact("ambush", 'Empezó la activación a más de 3" de los enemigos y sin ser objetivo válido'),
      text: "suma 1 a Devastadora.",
      apply: ({ me }) => {
        const { devastating } = parseWeaponRules(me.weapon.rules);
        dropRules(me, /^devastadora/i);
        addRules(me, `Devastadora ${devastating + 1}`);
      },
    },
    { ploys: ["spectre-squad-strat-4"], when: ACTS, onlyIf: isLastReadied, text: "Implacable por ser tu último Espectro en activarse.", apply: gain("Implacable") },
    { gear: "sp-tvid-feed-triangulation", when: SHOOTS, limit: ONCE, text: "el objetivo no puede estar oscurecido.", apply: clearSight },
  ]),
  ...team("tempestus-aquilons", [
    { ploys: ["tempestus-aquilons-strat-1"], when: ACTS, onlyIf: inFirstHalf, text: "Equilibrado en las primeras activaciones.", apply: gain("Equilibrado") },
    { ploys: ["tempestus-aquilons-strat-2"], when: ACTS, onlyIf: readied, text: "Severo contra un enemigo preparado.", apply: gain("Severo") },
    { ploys: ["tempestus-aquilons-strat-4"], when: MELEE, fact: CONTESTS, text: "1 Ataque más (máximo 4).", apply: attacks(1, 4) },
    {
      id: "ta-marksman",
      name: "Tirador",
      onlyFor: ["tempestus-aquilons-marksman"],
      when: SHOOTS,
      onlyIf: ({ foe }) => foe.op.orderState === "engage",
      fact: fact("vantage-shot", 'Dispara desde terreno elevado a un enemigo al menos 2" más abajo'),
      text: "Severo.",
      apply: gain("Severo"),
    },
  ]),
  ...team("vespid-stingwings", [
    { ploys: ["vespid-stingwings-strat-3"], when: ACTS, fact: MOVED, text: "Equilibrado.", apply: gain("Equilibrado") },
    { id: "vs-neutron-charge", name: "Carga de Neutrones", when: SHOOTS, weapon: /neutrones/i, fact: MOVED, text: "Penetración 1.", apply: gain("Penetración 1") },
    {
      ploys: ["vespid-stingwings-strat-4"],
      when: MELEE,
      weapon: /^Garras$/,
      text: "mejora 1 el Impacto y gana Letal 5+ y Choque.",
      apply: both(gain("Letal 5+", "Choque"), ({ me }) => {
        me.weapon.hit -= 1;
      }),
    },
    { gear: "vs-aggression-stimulant", except: ["oversight-drone"], when: FIGHTS, text: "Incesante.", apply: gain("Incesante") },
    { id: "vs-piercing", name: "Difícil de perforar", onlyFor: ["shadestrain", "oversight-drone"], when: SHOT_AT, onlyIf: piercing, text: "se ignora Penetración.", apply: ignorePiercing },
  ]),
  ...team("wolf-scouts", [
    { ploys: ["wolf-scouts-strat-2"], when: FIGHTS, fact: fact("storm-foe", "El enemigo está por completo en tu TORMENTA"), text: "el enemigo tira 1 Ataque menos (mínimo 3).", apply: fewerAttacks(3) },
    { ploys: ["wolf-scouts-strat-3"], when: MELEE, fact: STORM, text: "Equilibrado.", apply: gain("Equilibrado") },
    { gear: "ws-frost-weapons", when: MELEE, weapon: /^Hoja de combate$/, fact: STORM, text: "Letal 5+.", apply: gain("Letal 5+") },
    {
      limit: { ...ONCE, ploy: "wolf-scouts-fire-5", cost: 1 },
      when: SHOOTS,
      text: 'Buscar ligera, Alcance 6" y el objetivo no puede estar oscurecido.',
      apply: both(gain("Buscar ligera", 'Alcance 6"'), clearSight),
    },
    { gear: "ws-runic-charms", except: ["wolf-scouts-lobo-fenrisiano"], when: SHOT_AT, onlyIf: piercing, limit: ONCE, text: "la Penetración del arma empeora 1. Solo si está en tu TORMENTA.", apply: softenPiercing },
  ]),
  ...team("wrecka-krew", [
    { ploys: ["wrecka-krew-strat-1"], when: SHOOTS, text: "Saturación.", apply: gain("Saturación") },
    { ploys: ["wrecka-krew-strat-3"], when: MELEE, text: "Equilibrado.", apply: gain("Equilibrado") },
    {
      limit: { ...ONCE, ploy: "wrecka-krew-fire-6", cost: 1 },
      when: SHOOTS,
      onlyIf: ({ me }) => parseWeaponRules(me.weapon.rules).blast > 0,
      text: '1" más de Área y Severo contra el objetivo principal. No se junta con Kohetes taladro.',
      apply: ({ me, shot }) => {
        const { blast } = parseWeaponRules(me.weapon.rules);
        dropRules(me, /^área/i);
        addRules(me, `Área ${blast + 1}"`);
        if (!shot.secondary) addRules(me, "Severo");
      },
    },
    {
      gear: "wk-drill-rokkits",
      when: SHOOTS,
      weapon: /^Lanzakohetez/,
      limit: ONCE,
      last: true,
      text: "pierde Área y gana Penetración 1.",
      apply: ({ me }) => {
        dropRules(me, /^área/i);
        addRules(me, "Penetración 1");
      },
    },
    { gear: "wk-engine-oil", except: ["wrecka-krew-garrapato-bomba"], when: ATTACKS, onlyIf: ({ me }) => me.wounded, limit: ONCE_THIS_ACTIVATION, text: IGNORES_WOUND, apply: ignoreWound },
    {
      id: "wk-krusha-plates",
      name: "Krusha",
      onlyFor: ["wrecka-krew-krusha"],
      when: HURT,
      last: true,
      text: "el rival solo retiene críticos con 6: se quitan Letal, Desgarradora y Severo.",
      apply: onlySixes,
    },
  ]),
  ...team("xv26-stealth-battlesuits", [
    { ploys: ["xv26-stealth-battlesuits-strat-1"], when: FIGHTS, onlyIf: expended, text: "Equilibrado contra un enemigo agotado.", apply: gain("Equilibrado") },
    { id: "xv26-patient-shot", name: "Cazadores pacientes", ploys: ["xv26-stealth-battlesuits-strat-1"], when: SHOOTS, onlyIf: expended, text: "Equilibrado y Saturación contra un enemigo agotado.", apply: gain("Equilibrado", "Saturación") },
    {
      id: "xv26-kauyon",
      name: "Kauyon",
      except: DRONES,
      when: SHOOTS,
      fact: fact("kauyon", "Dónde está el objetivo", {
        "1": 'A 3" de tu territorio',
        "2": "En tu territorio",
        "3": 'A 3" de tu despliegue',
      }),
      text: "Preciso 1, 2 o 3 según dónde esté el objetivo.",
      apply: ({ me, option }) => addRules(me, `Preciso ${option}`),
    },
    { id: "xv26-designated", name: "Designador", needs: "xv26-designator", when: SHOOTS, fact: fact("designated", "El Designador o el Dron Marcador tiene marcado al objetivo"), text: "Severo.", apply: gain("Severo") },
    {
      id: "xv26-marked",
      name: "Dron Marcador",
      needs: "xv26-stealth-battlesuits-marker-drone",
      except: ["xv26-stealth-battlesuits-marker-drone"],
      when: SHOOTS,
      onlyIf: ({ me }) => !standing(me).some((mate) => mate.templateId === "xv26-designator"),
      fact: fact("designated", "El Dron Marcador tiene marcado al objetivo"),
      text: "Severo.",
      apply: gain("Severo"),
    },
    {
      gear: "xv-multitrackers",
      when: SHOOTS,
      weapon: /^Cañón rotativo \(barrido\)/,
      limit: { ...ONCE, options: [{ id: 'Ráfaga 2"', label: 'Ráfaga 2"' }, { id: 'Ráfaga gemela 3"', label: 'Ráfaga 3" con un solo blanco más' }] },
      text: "cambia la Ráfaga de esta acción.",
      apply: ({ me, option }) => {
        if (!option) return;
        dropRules(me, /^ráfaga/i);
        addRules(me, option);
      },
    },
  ]),
  // Reglas de ficha ya cotejadas de equipos cuyos ardides todavía no lo están.
  ...team("kasrkin", [
    { id: "ks-light-em-up", name: "Fuego a discreción", when: SHOOTS, onlyIf: (context) => usesSkill("light-em-up")(context) && (readied(context) || !context.shot.inCover), text: "Severo.", apply: gain("Severo") },
    { id: "ks-light-em-up-scan", name: "Fuego a discreción (escaneado)", when: SHOOTS, token: ours("ks-auspex"), fact: fact("auspex-scan", 'El objetivo está a 8" o menos de tu Explorador'), onlyIf: (context) => usesSkill("light-em-up")(context) && expended(context) && context.shot.inCover, text: "Severo.", apply: gain("Severo") },
    { id: "ks-sniper-cloak", name: "Capa de camuflaje", onlyFor: ["francotirador-kasrkin"], when: SHOT_AT, text: `se ignora Saturación; ${CLOAK}`, apply: both(ignoreSaturate, hold({ cover: "choice" })) },
  ]),
  ...team("elucidian-starstriders", [
    { id: "es-piercing", name: "Difícil de perforar", onlyFor: ["elucia-vhane", "death-cult-executioner"], when: SHOT_AT, onlyIf: piercing, text: "se ignora Penetración.", apply: ignorePiercing },
    { id: "es-vhane", name: "Elucia Vhane", onlyFor: ["elucia-vhane"], when: ACTS, onlyIf: ({ foe }) => isHurt(foe), text: "Equilibrado contra un enemigo ya herido, o Incesante si el arma ya lo tenía.", last: true, apply: balancedOrCeaseless },
  ]),
  ...team("corsair-voidscarred", [
    { id: "cv-fate-dealer", name: "Traficante del Destino", onlyFor: ["corsair-fate-dealer"], when: SHOT_AT, text: `se ignora Saturación; ${CLOAK}`, apply: both(ignoreSaturate, hold({ cover: "choice" })) },
  ]),
  ...team("gellerpox-infected", [
    { id: "gp-glitchling", name: "Glitchling", onlyFor: ["gellerpox-glitchling"], when: SHOT_AT, onlyIf: piercing, text: "se ignora Penetración.", apply: ignorePiercing },
  ]),
  ...team("phobos-strike-team", [
    { id: "ph-incursor", name: "Incursor", onlyFor: ["incursor-sergeant", "incursor-marksman", "incursor-minelayer"], when: SHOOTS, text: "los enemigos no pueden estar oscurecidos.", apply: clearSight },
  ]),
];

/** Cada Técnica de Aspecto se usa una vez por punto de inflexión, o dos si todo el equipo es del mismo Aspecto. */
function aspectTimes({ team: mates }: SideDraft): number {
  const aspects = new Set(mates.map((mate) => mate.templateId.split("-").slice(1, -1).join("-")));
  return aspects.size === 1 ? 2 : 1;
}
