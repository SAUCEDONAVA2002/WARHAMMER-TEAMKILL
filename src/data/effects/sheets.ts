import { addRules, dropRules, hasRule, type EffectContext } from "../../lib/effectDraft";
import { attacks, both, clearSight, damage, fewerAttacks, gain, ignoreWound, worsenFoe } from "./apply";
import { ACTS, ATTACKS, fact, FIGHTS, HURT, MELEE, SHOOTS, team } from "./build";
import { NEAR, SHADOW, STORM } from "./facts";

const OPTICS = fact("optics", "Hizo Óptica antes de esta activación o en ella");
const UNMOVED = fact("unmoved", "No se ha movido en esta activación, o está contraactuando");

const critDamage = ({ me }: EffectContext): void => {
  me.weapon.dmgCrit += 1;
};
const betterHit = ({ me }: EffectContext): void => {
  me.weapon.hit -= 1;
};

/** Reglas de la ficha de un agente que valen para él o para todo su comando. */
export const SHEET_EFFECTS = [
  ...team("angels-of-death", [
    { id: "aod-eliminator-optics", name: "Ópticas", onlyFor: ["aod-eliminator"], when: SHOOTS, fact: OPTICS, text: "el objetivo no puede estar oscurecido.", apply: clearSight },
  ]),
  ...team("battleclade", [
    { id: "bc-omniscanner", name: "Omniescáner", when: ATTACKS, fact: fact("omniscanner", "El enemigo está marcado por tu Omniescáner"), text: "Incesante.", apply: gain("Incesante") },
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
      fact: fact("gaze", "Un Auto-Proxy usó Mirada del Omnissiah sobre el objetivo"),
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
      fact: fact("ultimatum", "El enemigo aceptó tu Ultimátum", { "1": "Todavía sin bajas", "2": "Ya incapacitó a alguien" }),
      text: "1 Ataque más, o 2 si ya incapacitó a alguien (máximo 5).",
      apply: (context) => attacks(Number(context.option), 5)(context),
    },
    { id: "ci-ultimatum-refused", name: "Ultimátum fanático", when: MELEE, fact: fact("refused", "El enemigo rechazó el Ultimátum"), text: "el enemigo tira 1 Ataque menos.", apply: fewerAttacks(1) },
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
      fact: fact("balefire", "El objetivo tiene tu ficha de Fuego Funesto"),
      text: "suma 1 a los dos daños y gana Saturación.",
      apply: both(damage(1), gain("Saturación")),
    },
    {
      id: "mk-balefire-shield",
      name: "Fuego Funesto",
      when: ["target"],
      fact: fact("balefire", "Tu Mandrágora tiene tu ficha de Fuego Funesto"),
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
    { id: "rt-designated", name: "Designar Objetivo", when: SHOOTS, weapon: /^Rifle /, fact: fact("designated", "Es el enemigo que eligió el Apañador"), text: "Letal 5+.", apply: gain("Letal 5+") },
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
    { id: "rt-optics", name: "Óptica", onlyFor: ["ratlings-sneak"], when: SHOOTS, fact: OPTICS, text: "el objetivo no puede estar oscurecido.", apply: clearSight },
    { id: "rt-optics-static", name: "Óptica", onlyFor: ["ratlings-sneak"], when: SHOOTS, weapon: /\(estático\)$/, fact: OPTICS, text: "Letal 5+.", apply: gain("Letal 5+") },
    {
      id: "rt-spotted",
      name: "Avistar",
      needs: "ratlings-spotter",
      when: SHOOTS,
      fact: fact("spotted", 'El Observador avistó al objetivo y el tirador está a 3" o menos de él'),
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
      fact: fact("dorsal-sac", "Hinchó el Saco Dorsal y no ha excavado desde entonces"),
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
    { id: "sc-sniper-optics", name: "Óptica", onlyFor: ["sniper"], when: SHOOTS, fact: OPTICS, text: "el objetivo no puede estar oscurecido.", apply: clearSight },
    {
      id: "sc-auspex-scan",
      name: "Escaneo Auspex",
      needs: "tracker",
      when: SHOOTS,
      fact: fact("auspex-scan", 'El Rastreador hizo Escaneo Auspex y el objetivo está a 8" o menos de él'),
      text: "el objetivo no puede estar oscurecido.",
      apply: clearSight,
    },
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
      fact: fact("hunters-senses", "Usó Sentidos de cazador", { severe: "Severo", saturate: "Saturación y no oscurecido" }),
      text: "su carabina gana lo elegido.",
      apply: (context) => {
        addRules(context.me, context.option === "severe" ? "Severo" : "Saturación");
        if (context.option === "saturate") clearSight(context);
      },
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
      needs: "xv26-designator",
      when: SHOOTS,
      onlyIf: ({ me }) => !me.weapon.grenade,
      limit: { per: "round" },
      text: "mejora 1 el Impacto contra el enemigo que eligió el Designador.",
      apply: betterHit,
    },
  ]),
];
