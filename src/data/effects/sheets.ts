import { addRules, dropRules, hasRule, ownTokens, type EffectContext } from "../../lib/effectDraft";
import { attacks, betterHit, both, clearSight, damage, fewerAttacks, gain, ignoreWound, worsenFoe } from "./apply";
import { ACTS, ATTACKS, fact, FIGHTS, HURT, MELEE, mine, ours, SHOOTS, team, theirs } from "./build";
import { NEAR, SHADOW, STORM } from "./facts";

const UNMOVED = fact("unmoved", "No se ha movido en esta activación, o está contraactuando");

const critDamage = ({ me }: EffectContext): void => {
  me.weapon.dmgCrit += 1;
};
const ownWeapon = ({ me }: EffectContext): boolean => !me.weapon.grenade;

/** Tiene Sed de Sangre, o es el Tirador Certero contra quien nombró. */
const isBlooded = (context: EffectContext): boolean =>
  ownTokens(context, "me", "bl-blooded") > 0 ||
  (context.me.op.templateId === "bl-sharpshooter" && context.me.weapon.kind === "ranged" && ownTokens(context, "foe", "bl-whispered") > 0);

/** Reglas de la ficha de un agente que valen para él o para todo su comando. */
export const SHEET_EFFECTS = [
  ...team("angels-of-death", [
    { id: "aod-eliminator-optics", name: "Ópticas", onlyFor: ["aod-eliminator"], when: SHOOTS, token: mine("aod-optics"), text: "el objetivo no puede estar oscurecido.", apply: clearSight },
  ]),
  ...team("battleclade", [
    { id: "bc-omniscanner", name: "Omniescáner", when: ATTACKS, token: theirs("bc-omniscanner"), text: "Incesante.", apply: gain("Incesante") },
    {
      id: "bc-achillan-eye",
      name: "Ojo Aquiliano",
      needs: "bc-autoproxy",
      when: SHOOTS,
      fact: fact("achillan", "El objetivo está visible para un Auto-Proxy tuyo sin enemigos en contacto"),
      text: "Saturación.",
      apply: gain("Saturación"),
    },
    {
      id: "bc-omnissiah-gaze",
      name: "Mirada del Omnissiah",
      when: SHOOTS,
      token: theirs("bc-gaze"),
      text: "Buscar ligera, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Buscar ligera"), clearSight),
    },
  ]),
  ...team("blades-of-khaine", [
    {
      id: "bok-defence-tactics",
      name: "Tácticas Defensivas",
      onlyFor: ["bok-dire-avenger-exarch", "bok-dire-avenger-warrior"],
      when: ATTACKS,
      fact: fact("defence-tactics", "Disputa un objetivo, o dispara a un enemigo que disputa uno"),
      text: "Equilibrado.",
      apply: gain("Equilibrado"),
    },
  ]),
  ...team("celestian-insidiants", [
    {
      id: "ci-null-field",
      name: "Campo nulo",
      when: HURT,
      fact: fact("null-field", "El enemigo está dentro del alcance nulo de tu Censora"),
      text: "el rival empeora 1 su Impacto (no se suma a estar Herido).",
      apply: worsenFoe,
    },
    {
      id: "ci-ultimatum",
      name: "Ultimátum fanático",
      onlyFor: ["celestian-insidiants-mortisanctus"],
      when: MELEE,
      token: theirs("ci-ultimatum"),
      text: "1 Ataque más contra quien lo aceptó (máximo 5).",
      apply: attacks(1, 5),
    },
    {
      id: "ci-ultimatum-won",
      name: "Ultimátum cumplido",
      onlyFor: ["celestian-insidiants-mortisanctus"],
      when: MELEE,
      token: mine("ci-ultimatum-won"),
      text: "1 Ataque más el resto de la batalla (máximo 5).",
      apply: attacks(1, 5),
    },
    { id: "ci-ultimatum-refused", name: "Ultimátum rechazado", when: MELEE, token: theirs("ci-ultimatum-refused"), text: "el enemigo tira 1 Ataque menos.", apply: fewerAttacks(1) },
  ]),
  ...team("chaos-cult", [
    {
      id: "cult-ruinous-icon",
      name: "Icono Ruinoso",
      when: ATTACKS,
      fact: fact("deteriorate", 'Deteriorar está activo y el enemigo está a 4" o menos del Iconarca'),
      text: "suma 1 a los dos daños.",
      apply: damage(1),
    },
  ]),
  ...team("exodite-dragon-masters", [
    {
      id: "edm-darkscale",
      name: "Escamaoscura implacable",
      onlyFor: ["leystalker"],
      when: MELEE,
      weapon: /^Colmillos y garras/,
      onlyIf: ({ me }) => me.wounded,
      text: "ignora el penalizador a Impacto por estar Herido.",
      apply: ignoreWound,
    },
  ]),
  ...team("goremongers", [
    {
      id: "gm-blood-fuel",
      name: "Combustible de Sangre",
      onlyFor: ["goremonger-impaler"],
      when: ATTACKS,
      weapon: /^Ensartacarne/,
      fact: fact("blood-fuel", "Usó Combustible de Sangre y aún no ha gastado el Severo"),
      text: "Severo.",
      apply: gain("Severo"),
    },
    {
      id: "gm-rooftop-stalker",
      name: "Acechador de Azoteas",
      onlyFor: ["goremonger-stalker"],
      when: MELEE,
      fact: fact("rooftop", 'Saltó desde terreno elevado a 2" o más en esta activación, o el enemigo está en ese terreno'),
      text: "Implacable.",
      apply: gain("Implacable"),
    },
  ]),
  ...team("hernkyn-yaegirs", [
    { id: "hy-bipod", name: "Bípode", onlyFor: ["yaegir-gunner"], when: SHOOTS, weapon: /^Lanzador APM/, fact: UNMOVED, text: "Incesante.", apply: gain("Incesante") },
    {
      id: "hy-visor",
      name: "Visor Panespectral",
      onlyFor: ["yaegir-tracker"],
      when: SHOOTS,
      fact: NEAR,
      text: "Buscar ligera, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Buscar ligera"), clearSight),
    },
    { id: "hy-tracker", name: "Rastreador", onlyFor: ["yaegir-tracker"], when: ACTS, onlyIf: ({ foe }) => foe.op.activated, fact: NEAR, text: "Castigador contra un enemigo ya activado.", apply: gain("Castigador") },
  ]),
  ...team("mandrakes", [
    {
      id: "mk-balefire",
      name: "Fuego Funesto",
      when: SHOOTS,
      token: theirs("mk-balefire"),
      text: "suma 1 a los dos daños y gana Saturación.",
      apply: both(damage(1), gain("Saturación")),
    },
    {
      id: "mk-balefire-shield",
      name: "Fuego Funesto",
      when: ["target"],
      token: mine("mk-balefire"),
      text: "el tirador resta 1 a los dos daños (mínimo 1).",
      apply: ({ foe }) => {
        foe.weapon.dmgNormal = Math.min(foe.weapon.dmgNormal, Math.max(1, foe.weapon.dmgNormal - 1));
        foe.weapon.dmgCrit = Math.min(foe.weapon.dmgCrit, Math.max(1, foe.weapon.dmgCrit - 1));
      },
    },
    { id: "mk-shadow-warrior", name: "Guerrero Sombrío", onlyFor: ["mandrakes-warrior"], when: MELEE, weapon: /^Hoja de acero tenue$/, fact: SHADOW, text: "suma 1 al daño crítico.", apply: critDamage },
  ]),
  ...team("nemesis-claw", [
    {
      id: "nc-cruelty",
      name: "Apetito de Crueldad",
      onlyFor: ["nemesis-claw-screecher"],
      when: FIGHTS,
      onlyIf: ({ foe }) => foe.op.damage > 0,
      text: "Letal 4+ contra un enemigo que perdió heridas.",
      apply: gain("Letal 4+"),
    },
  ]),
  ...team("nobz-mob", [
    {
      id: "nm-kustom",
      name: "Kustom",
      onlyFor: ["nobz-mob-boss-nob"],
      when: MELEE,
      weapon: /^Rebanadora kustom$/,
      fact: fact("kustom", "Regla Kustom de la batalla", { Brutal: "Brutal", "Letal 5+": "Letal 5+", Desgarradora: "Desgarradora" }),
      text: "la rebanadora gana la regla elegida al desplegar.",
      apply: ({ me, option }) => option && addRules(me, option),
    },
  ]),
  ...team("ratlings", [
    { id: "rt-designated", name: "Designar Objetivo", when: SHOOTS, weapon: /^Rifle /, token: theirs("rt-designated"), text: "Letal 5+.", apply: gain("Letal 5+") },
    {
      id: "rt-hunter",
      name: "Cazador",
      onlyFor: ["ratlings-hardbit"],
      when: FIGHTS,
      weapon: /^Cuchillo/,
      fact: fact("hidden-charge", "Cargó con orden Oculto en esta activación"),
      text: "1 Ataque más y Brutal.",
      apply: both(attacks(1, Number.POSITIVE_INFINITY), gain("Brutal")),
    },
    { id: "rt-optics", name: "Óptica", onlyFor: ["ratlings-sneak"], when: SHOOTS, token: mine("rt-optics"), text: "el objetivo no puede estar oscurecido.", apply: clearSight },
    { id: "rt-optics-static", name: "Óptica", onlyFor: ["ratlings-sneak"], when: SHOOTS, weapon: /\(estático\)$/, token: mine("rt-optics"), text: "Letal 5+.", apply: gain("Letal 5+") },
    {
      id: "rt-spotted",
      name: "Avistar",
      needs: "ratlings-spotter",
      when: SHOOTS,
      token: theirs("rt-spotted"),
      fact: fact("spotted", 'El tirador está a 3" o menos de tu Observador'),
      text: "Buscar ligera, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Buscar ligera"), clearSight),
    },
  ]),
  ...team("raveners", [
    {
      id: "rav-dorsal-sac",
      name: "Hinchar Saco Dorsal",
      onlyFor: ["venomspitter"],
      when: SHOOTS,
      weapon: /^Descarga venenosa/,
      token: mine("rav-dorsal-sac"),
      text: '1 Ataque más, Letal 5+ y sin Alcance 8".',
      apply: both(attacks(1, Number.POSITIVE_INFINITY), gain("Letal 5+"), ({ me }) => dropRules(me, /^alcance/i)),
    },
  ]),
  ...team("sanctifiers", [
    {
      id: "sa-spread-the-word",
      name: "Difundir la Palabra",
      onlyFor: ["missionary"],
      when: ATTACKS,
      fact: fact("alone", 'Está a más de 6" de tus otros agentes'),
      text: "Severo.",
      apply: gain("Severo"),
    },
  ]),
  ...team("sanctifiers", [
    {
      id: "san-doused",
      name: "Empapado",
      when: SHOOTS,
      onlyIf: ({ me }) => me.weapon.rules.some((rule) => /^llamas/i.test(rule)),
      token: theirs("san-doused"),
      text: "Buscar.",
      apply: gain("Buscar"),
    },
  ]),
  ...team("tempestus-aquilons", [
    {
      id: "ta-detected-blocks",
      name: "Detectado",
      when: MELEE,
      token: theirs("ta-detected"),
      text: "cada bloqueo puede parar dos éxitos.",
      apply: gain("Escudo"),
    },
  ]),
  ...team("scout-squad", [
    {
      id: "sc-bipod",
      name: "Bípode de arma pesada",
      onlyFor: ["heavy-gunner"],
      when: SHOOTS,
      onlyIf: ({ me }) => !me.weapon.grenade,
      fact: UNMOVED,
      last: true,
      text: "Incesante, o Implacable si el arma ya lo tenía.",
      apply: ({ me }) => addRules(me, hasRule(me, "ceaseless") ? "Implacable" : "Incesante"),
    },
    {
      id: "sc-grapnel-assault",
      name: "Asalto con Garfio",
      onlyFor: ["hunter"],
      when: FIGHTS,
      fact: fact("grapnel", "Al cargar escaló, descendió, saltó o pasó bajo terreno elevado"),
      text: "Letal 3+.",
      apply: gain("Letal 3+"),
    },
    { id: "sc-sniper-optics", name: "Óptica", onlyFor: ["sniper"], when: SHOOTS, token: mine("sc-optics"), text: "el objetivo no puede estar oscurecido.", apply: clearSight },
    {
      id: "sc-auspex-scan",
      name: "Escaneo Auspex",
      when: SHOOTS,
      token: ours("sc-auspex"),
      fact: fact("auspex-scan", 'El objetivo está a 8" o menos de tu Rastreador'),
      text: "el objetivo no puede estar oscurecido.",
      apply: clearSight,
    },
    {
      id: "sc-auspex-sniper",
      name: "Escaneo Auspex",
      onlyFor: ["sniper"],
      when: SHOOTS,
      token: ours("sc-auspex"),
      onlyIf: (context) => ownTokens(context, "me", "sc-optics") > 0,
      fact: fact("auspex-scan", 'El objetivo está a 8" o menos de tu Rastreador'),
      text: "Buscar ligera, por usar también Óptica.",
      apply: gain("Buscar ligera"),
    },
    { id: "sc-track", name: "Rastrear Enemigo", when: SHOOTS, token: theirs("sc-track"), text: "Buscar ligera.", apply: gain("Buscar ligera") },
  ]),
  ...team("spectre-squad", [
    {
      id: "sp-suppressive-fire",
      name: "Fuego de supresión",
      needs: "stub-gunner",
      when: HURT,
      fact: fact("suppressed", 'El enemigo está visible a 3" o menos de tu Artillero en guardia, que no ha cargado ni tiene a otro en contacto'),
      text: "el enemigo tira 1 Ataque menos (mínimo 1).",
      apply: fewerAttacks(1),
    },
  ]),
  ...team("vespid-stingwings", [
    {
      id: "vs-aerial-guidance",
      name: "Guía Aérea",
      needs: "oversight-drone",
      except: ["oversight-drone"],
      when: SHOOTS,
      fact: fact("aerial-guidance", 'El Dron hizo Guía Aérea, está a 6" o menos y ve al objetivo'),
      text: "Letal 5+ y Saturación.",
      apply: gain("Letal 5+", "Saturación"),
    },
  ]),
  ...team("wolf-scouts", [
    {
      id: "ws-hunters-senses",
      name: "Sentidos de cazador",
      onlyFor: ["wolf-scouts-ojogelido"],
      when: SHOOTS,
      weapon: /^Carabina/,
      token: mine("ws-senses-severe"),
      text: "Severo.",
      apply: gain("Severo"),
    },
    {
      id: "ws-hunters-senses-saturate",
      name: "Sentidos de cazador",
      onlyFor: ["wolf-scouts-ojogelido"],
      when: SHOOTS,
      weapon: /^Carabina/,
      token: mine("ws-senses-saturate"),
      text: "Saturación, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Saturación"), clearSight),
    },
    {
      id: "ws-tempest-fury",
      name: "Furia de la tempestad",
      onlyFor: ["wolf-scouts-artillero"],
      when: SHOOTS,
      weapon: /^Rifle de plasma/,
      fact: STORM,
      text: "Castigador, y la sobrecarga pierde Sobrecalentamiento.",
      apply: both(gain("Castigador"), ({ me }) => dropRules(me, /^sobrecalentamiento/i)),
    },
    { id: "ws-fierce-temperament", name: "Temperamento feroz", onlyFor: ["wolf-scouts-cazador"], when: ATTACKS, fact: STORM, text: "Severo.", apply: gain("Severo") },
  ]),
  ...team("xv26-stealth-battlesuits", [
    {
      id: "xv26-focused-markerlight",
      name: "Marcador concentrado",
      when: SHOOTS,
      onlyIf: ({ me }) => !me.weapon.grenade,
      token: theirs("xv-focused-markerlight"),
      limit: { per: "round" },
      text: "mejora 1 el Impacto contra el enemigo que eligió el Designador.",
      apply: betterHit(2),
    },
  ]),
  // Fichas cotejadas de equipos cuyos ardides todavía no lo están.
  ...team("blooded", [
    { id: "bl-blooded", name: "Sed de Sangre", when: ATTACKS, token: mine("bl-blooded"), text: "Preciso 1.", apply: gain("Preciso 1") },
    {
      id: "bl-whispered",
      name: "Nombre susurrado en sangre",
      onlyFor: ["bl-sharpshooter"],
      when: SHOOTS,
      token: theirs("bl-whispered"),
      onlyIf: (context) => ownTokens(context, "me", "bl-blooded") === 0,
      text: "Preciso 1, como si tuviera Sed de Sangre.",
      apply: gain("Preciso 1"),
    },
    {
      id: "bl-glory-kill",
      name: "Muerte gloriosa",
      when: ATTACKS,
      token: theirs("bl-glory-kill"),
      text: "Incesante, o Implacable con Sed de Sangre.",
      apply: (context) => addRules(context.me, isBlooded(context) ? "Implacable" : "Incesante"),
    },
    { id: "bl-enraged", name: "Enfurecido", when: MELEE, token: mine("bl-enraged"), text: "Implacable.", apply: gain("Implacable") },
  ]),
  ...team("death-korps", [
    { id: "dk-take-aim", name: "Orden: Apunten", when: SHOOTS, weapon: /^(?!Detonador remoto)/, token: mine("dk-take-aim"), text: "Incesante.", apply: gain("Incesante") },
    { id: "dk-fix-bayonets", name: "Orden: Calen bayonetas", when: MELEE, token: mine("dk-fix-bayonets"), text: "Incesante.", apply: gain("Incesante") },
  ]),
  ...team("exaction-squad", [
    { id: "es-marked", name: "Marcado por la justicia", when: ATTACKS, token: theirs("es-marked"), text: "Castigador.", apply: gain("Castigador") },
    { id: "es-veriscant", name: "Veriscant", when: ATTACKS, token: theirs("es-veriscant"), text: "Letal 5+ y Severo.", apply: gain("Letal 5+", "Severo") },
  ]),
  ...team("farstalker-kinband", [
    { id: "fk-mark", name: "Marca de caza", when: ATTACKS, token: theirs("fk-mark"), text: "Equilibrado.", apply: gain("Equilibrado") },
    { id: "fk-shriek", name: "Chillido de victoria", when: ATTACKS, token: mine("fk-shriek"), text: "Equilibrado.", apply: gain("Equilibrado") },
    { id: "fk-vengeance", name: "Venganza", when: ATTACKS, token: theirs("fk-vengeance"), text: "Implacable.", apply: gain("Implacable") },
  ]),
  ...team("kasrkin", [
    {
      id: "ks-auspex",
      name: "Escaneo Auspex",
      when: SHOOTS,
      token: ours("ks-auspex"),
      fact: fact("auspex-scan", 'El objetivo está a 8" o menos de tu Explorador'),
      text: "el objetivo no puede estar oscurecido.",
      apply: clearSight,
    },
  ]),
  ...team("legionaries", [
    { id: "lg-khorne", name: "Marca de Khorne", when: MELEE, token: mine("lg-khorne"), text: "Severo.", apply: gain("Severo") },
    { id: "lg-tzeentch", name: "Marca de Tzeentch", when: SHOOTS, token: mine("lg-tzeentch"), text: "Severo.", apply: gain("Severo") },
    { id: "lg-undivided", name: "Marca Indivisa", when: MELEE, token: mine("lg-undivided"), text: "Incesante.", apply: gain("Incesante") },
    { id: "lg-undivided-near", name: "Marca Indivisa", when: SHOOTS, token: mine("lg-undivided"), fact: NEAR, text: "Incesante.", apply: gain("Incesante") },
    { id: "lg-daemon-claw", name: "Demonio desatado", when: MELEE, weapon: /^Garra demoniaca/, token: mine("lg-daemon"), text: "Incesante y Letal 5+.", apply: gain("Incesante", "Letal 5+") },
  ]),
  ...team("pathfinders", [
    { id: "pf-mark-1", name: "Marcador láser 1", when: SHOOTS, onlyIf: ownWeapon, token: theirs("pf-markerlight"), text: "Saturación y Equilibrado.", apply: gain("Saturación", "Equilibrado") },
    { id: "pf-mark-2", name: "Marcador láser 2", when: SHOOTS, onlyIf: ownWeapon, token: theirs("pf-markerlight", 2), text: "mejora 1 el Impacto, hasta 3+.", apply: betterHit(3) },
    { id: "pf-mark-3", name: "Marcador láser 3", when: SHOOTS, onlyIf: ownWeapon, token: theirs("pf-markerlight", 3), text: "el objetivo no puede estar oscurecido.", apply: clearSight },
    { id: "pf-mark-4", name: "Marcador láser 4", when: SHOOTS, onlyIf: ownWeapon, token: theirs("pf-markerlight", 4), text: "Buscar ligera.", apply: gain("Buscar ligera") },
    {
      id: "pf-mark-5",
      name: "Marcador láser 5",
      when: SHOOTS,
      onlyIf: ownWeapon,
      token: theirs("pf-markerlight", 5),
      fact: fact("within-8", 'El objetivo está a 8" o menos'),
      text: "Buscar.",
      apply: gain("Buscar"),
    },
  ]),
  ...team("warpcoven", [
    { id: "wc-alight", name: "En llamas", when: ATTACKS, token: theirs("wc-alight"), text: "Incesante.", apply: gain("Incesante") },
  ]),
  ...team("wyrmblade", [
    {
      id: "wb-soulsight",
      name: "Visión de almas",
      onlyFor: ["wyrmblade-sanctus-francotirador"],
      when: SHOOTS,
      token: theirs("wb-soulsight"),
      text: "Saturación, y el objetivo no puede estar oscurecido.",
      apply: both(gain("Saturación"), clearSight),
    },
    {
      id: "wb-soulsight-dagger",
      name: "Visión de almas",
      onlyFor: ["wyrmblade-sanctus-garra"],
      when: MELEE,
      token: theirs("wb-soulsight"),
      text: "Brutal y Equilibrado.",
      apply: gain("Brutal", "Equilibrado"),
    },
  ]),
];
