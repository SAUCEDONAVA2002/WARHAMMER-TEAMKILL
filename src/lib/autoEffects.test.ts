import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { AUTO_EFFECTS, PLOY_NEEDS, PLOY_OPTIONS } from "../data/autoEffects";
import { FACTION_MAP } from "../data/factions";
import { TOKEN_BY_ID } from "../data/tokens";
import { FACTION_LOADOUTS, UNIVERSAL_EQUIPMENT } from "../data/loadouts";
import type { DamageWard, DiceDieResult, OperativeState, SideEffects, OperativeTemplate, WeaponProfile } from "../types/game";
import { chapterTactics, resolveEffects, type CombatScene, type Picks, type ResolvedEffects } from "./autoEffects";
import { keepDice, rerollDice, rerollOffers, stepCost, type CombatContext, type StagedCombat } from "./combatStages";
import { ANY_TEAM, hitOf, type AutoEffect, type SideScene } from "./effectDraft";
import { readDie } from "./kt24Rules";
import { blocksForbidden, DICE_OF, extraStrikeOf, firstStrikeBonus, rulesOf, wardsOf } from "./powers";

/** Lo que hay que forzar para que la regla tenga algo que hacer. */
interface Trial {
  /** Agente que lleva la regla, si no sirve el primero al que se aplica. */
  as?: string;
  weapon?: string;
  option?: string;
  round?: number;
  /** Táctica de Capítulo. */
  tactic?: string;
  me?: Partial<OperativeState>;
  foe?: Partial<OperativeState>;
  /** Los demás de su comando. */
  mates?: Partial<OperativeState>[];
  /** Reglas del arma del rival. */
  foeRules?: string[];
  commandPoints?: number;
  /** Equipo rival. */
  against?: string;
  /** Fichas de la regla que hay puestas; sin decirlo, las que pide. */
  tokens?: number;
  /** Usos ya hechos en la partida. */
  uses?: string[];
  inCover?: boolean;
}

const both = (...ids: string[]): OperativeState["tokens"] => ids.map((id) => ({ id, playerId: "me", count: 1, round: 2, ready: true }));

const operative = (template: OperativeTemplate, playerId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id: `${playerId}-${template.id}`,
  roomId: "room",
  playerId,
  templateId: template.id,
  customName: template.name,
  role: template.role,
  maxWounds: template.wounds,
  damage: 0,
  baseApl: template.apl,
  aplModifier: 0,
  apSpent: 0,
  orderState: "engage",
  activated: false,
  reacted: false,
  medicSavedThisRound: false,
  portraitUrl: "",
  sortOrder: 0,
  updatedAt: "",
  ...change,
});

function sceneFor(effect: AutoEffect, trial: Trial = {}): CombatScene {
  const factionId = effect.factionId === ANY_TEAM ? "deathwatch" : effect.factionId;
  const { operatives } = FACTION_MAP[factionId];
  const situation = effect.when[0];
  const kind = situation === "shoot" || situation === "target" ? "shoot" : "fight";
  const usable = (weapon: WeaponProfile) =>
    (weapon.kind === "ranged") === (kind === "shoot") &&
    (trial.weapon ? weapon.name === trial.weapon : !effect.weapon || effect.weapon.test(weapon.name));
  const template = operatives.find(
    (item) =>
      item.id === (trial.as ?? item.id) &&
      (!effect.onlyFor || effect.onlyFor.includes(item.id)) &&
      !effect.except?.includes(item.id) &&
      (situation === "target" || item.weapons.some(usable)),
  );
  if (!template) throw new Error(`Nadie puede llevar ${effect.id}`);
  const round = trial.round ?? 2;
  const { token } = effect;
  const count = trial.tokens ?? token?.min ?? 1;
  const placed = token && count > 0 ? [{ id: token.id, playerId: "me", count, round, ready: true }] : [];
  const op = operative(template, "me", { ...(token?.on === "me" ? { tokens: placed } : {}), ...trial.me });
  const mates = [
    ...(effect.needs ? [{ templateId: effect.needs }] : []),
    ...(token?.on === "team" ? [{ templateId: TOKEN_BY_ID.get(token.id)?.carriers?.[0] ?? template.id, tokens: placed }] : []),
    ...(trial.mates ?? []),
  ];
  const ploy = effect.ploys?.[0];
  const me: SideScene = {
    op,
    template,
    factionId,
    weapon: situation === "target" ? null : (template.weapons.find(usable) ?? null),
    loadout: { choices: effect.tactic ? { primary: effect.tactic } : trial.tactic ? { primary: trial.tactic } : {}, equipment: effect.gear ? [effect.gear] : [], ...(effect.upgrade ? { upgrades: [effect.upgrade] } : {}) },
    team: [op, ...mates.map((mate, i) => operative(template, "me", { id: `mate-${i}`, ...mate }))],
    uses: [...(ploy ? [ploy] : []), ...(trial.uses ?? [])].map((id) => ({
      id,
      playerId: "me",
      operativeId: null,
      round,
      choice: effect.chosen ?? trial.option,
    })),
    round,
    commandPoints: trial.commandPoints ?? 1,
    canPay: true,
  };
  const foeFaction = trial.against ?? "death-korps";
  const foeTemplate = FACTION_MAP[foeFaction].operatives[0];
  const foeOp = operative(foeTemplate, "foe", { maxWounds: 10, ...(token?.on === "foe" ? { tokens: placed } : {}), ...trial.foe });
  const foe: SideScene = {
    op: foeOp,
    template: foeTemplate,
    factionId: foeFaction,
    weapon:
      situation === "shoot"
        ? null
        : { id: "foe", name: "Arma rival", kind: "melee", atk: 4, hit: 3, dmgNormal: 3, dmgCrit: 4, rules: trial.foeRules ?? ["Penetración 1", "Saturación", "Letal 5+"] },
    loadout: null,
    team: [foeOp],
    uses: [],
    round,
    commandPoints: 0,
    canPay: false,
  };
  const mine = situation === "shoot" || situation === "fight";
  return { kind, attacker: mine ? me : foe, defender: mine ? foe : me, inCover: trial.inCover ?? false, obscured: true, picks: {} };
}

const keyOf = (effect: AutoEffect): string =>
  `${effect.when[0] === "shoot" || effect.when[0] === "fight" ? "attacker" : "defender"}:${effect.fact?.id ?? effect.id}`;

const wardText = ({ from, to, crits, by, roll, once, floor }: DamageWard): string =>
  [
    `${from}${to ? `-${to}` : "+"}${crits ? "" : " normal"}: ${typeof by === "number" ? `-${by}` : by}`,
    ...(roll ? [`con ${roll}+`] : []),
    ...(once ? ["una vez"] : []),
    ...(floor ? [`mínimo ${floor}`] : []),
  ].join(" ");

/** Lo que el agente mantiene durante la tirada, en palabras cortas. */
const heldBy = ({ lines: _lines, powers: _powers, noRerolls: _banned, wards = [], ...held }: SideEffects): string[] => [
  ...wards.map(wardText),
  ...Object.entries(held).map(([name, value]) => (value === true ? name : `${name} ${value}`)),
];

const facts = (effect: AutoEffect, { attacker, defender, obscured, softerPiercing }: ResolvedEffects) => {
  const mine = keyOf(effect).startsWith("attacker");
  const [me, foe] = mine ? [attacker, defender] : [defender, attacker];
  const of = (side: typeof me) => ({ Ataques: side.weapon.atk, Impacto: hitOf(side), Normal: side.weapon.dmgNormal, Crítico: side.weapon.dmgCrit });
  return { held: heldBy(me.effects), hurt: me.wounded, foeHurt: foe.wounded, bans: Boolean(foe.effects.noRerolls), me: { ...of(me), Salva: me.save }, foe: of(foe), rules: { me: me.weapon.rules, foe: foe.weapon.rules }, obscured, softerPiercing };
};

const pool = (prefix: string, values: number[], hit: number): DiceDieResult[] =>
  values.map((value, i) => ({ id: `${prefix}-${i}`, value, ...readDie(value, hit, 6), cancelledBy: null }));

const MINE = [2, 2, 1, 3, 4, 5];

/** Usa el poder con dados fijos y cuenta qué hizo. La tirada es la de quien lo lleva: ataque, réplica o defensa. */
function usePower(effect: AutoEffect, trial: Trial = {}): string {
  const scene = sceneFor(effect, trial);
  const option = effect.fact ? (trial.option ?? effect.fact.options?.[0].id ?? true) : undefined;
  const { attacker, defender } = resolveEffects({ ...scene, picks: option === undefined ? {} : { [keyOf(effect)]: option } });
  const side = keyOf(effect).startsWith("attacker") ? "attacker" : "defender";
  const shoot = scene.kind === "shoot";
  const save = shoot ? defender.save : 4;
  const attackDice =
    side === "attacker" ? pool("atk", MINE, 4) : pool("atk", [6, 6, 5, 5, 5], 4).map((die, i) => ({ ...die, locked: true, ...(i > 3 ? { rerolledFrom: 1 } : {}) }));
  const defenseDice = side === "defender" ? pool("def", MINE, save) : shoot ? [] : pool("def", [6, 5, 1], 4);
  attackDice[0].setup = { effects: { [side]: (side === "attacker" ? attacker : defender).effects } };
  const combat: StagedCombat = {
    mode: scene.kind,
    seed: "poder",
    weaponRules: [],
    hitThreshold: 4,
    critThreshold: 6,
    saveThreshold: save,
    dmgNormal: 3,
    dmgCrit: 4,
    inCover: false,
    obscured: false,
    attackDice,
    defenseDice,
    hotRoll: null,
    resolvedDamage: 0,
    hasCriticalBanner: null,
    status: "rolling",
  };
  const nobody = { commandPoints: trial.commandPoints ?? 1, teamAttackReroll: null, teamDefenseReroll: null, woundsRemaining: 12 };
  const context: CombatContext = { attacker: nobody, defender: nobody };
  const offer = rerollOffers(combat, side, nobody).find(({ power }) => power?.id === effect.id);
  if (!offer?.power) return "no se ofrece";

  const cost = stepCost(combat, side, "power", effect.id);
  const say = (text: string) => `${text}${cost > 0 ? `, ${cost} PM` : ""}`;
  const dice = combat[DICE_OF[side]];
  const run = (dieIds: string[]) => {
    const next = rerollDice(combat, side, "power", dieIds, context, effect.id);
    // Lo ignorado se ve al cerrar la defensa.
    return offer.power?.action.kind === "ignore" && next.status === "rolling" ? keepDice(next, side, context) : next;
  };
  if (offer.power.action.kind === "reroll") {
    const accepted = (chosen: DiceDieResult[]) => {
      try {
        const after = run(chosen.map(({ id }) => id))[DICE_OF[side]];
        return after.filter((die) => die.rerolledFrom !== undefined).length === chosen.length;
      } catch {
        return false;
      }
    };
    return say(accepted(dice) ? "repite los que quieras" : accepted(dice.slice(0, 2)) ? "repite iguales" : accepted([dice[0]]) ? "repite 1" : "nada");
  }
  const chosen = offer.power.action.kind === "raise" ? dice.filter(offer.fits).slice(0, offer.limit ?? undefined) : [];
  const after = run(chosen.map(({ id }) => id));
  const changes = after[DICE_OF[side]].flatMap((die, i) => {
    const old = dice[i];
    if (die.isSuccess !== old.isSuccess || die.isCrit !== old.isCrit) return [`${die.value}>${die.isCrit ? "crítico" : "éxito"}`];
    return die.settled ? [`${die.value} descartado`] : [];
  });
  changes.push(...rulesOf(after, side).map((rule) => `+${rule}`));
  if (offer.power.action.kind === "harden") changes.push(...wardsOf(after, side).map((ward) => `+${wardText(ward)}`));
  if (extraStrikeOf({ ...after, seed: combat.seed }, side) > 0) changes.push("primer golpe +1D3");
  if (firstStrikeBonus(after, side) > 0) changes.push(`primer golpe +${firstStrikeBonus(after, side)}`);
  if (blocksForbidden(after)) changes.push("sin bloqueos");
  if (offer.power.action.kind === "ignore") changes.push(`${after.attackDice.filter((die) => die.cancelledBy === "ignored").length} dado normal ignorado`);
  return say(changes.join(", "));
}

/** En qué cambia la tirada al poner la regla, en palabras cortas. */
function changeOf(effect: AutoEffect, trial: Trial = {}): string {
  if (effect.power) return usePower(effect, trial);
  const scene = sceneFor(effect, trial);
  const key = keyOf(effect);
  const options = effect.fact?.options ?? effect.limit?.options;
  const run = (picks: Picks) => facts(effect, resolveEffects({ ...scene, picks }));
  const before = run({ [key]: false });
  const after = run({ [key]: options ? (trial.option ?? options[0].id) : true });
  const changes: string[] = [];
  for (const side of ["me", "foe"] as const) {
    const label = side === "foe" ? "rival " : "";
    const old: Record<string, number> = before[side];
    for (const [name, value] of Object.entries(after[side])) if (old[name] !== value) changes.push(`${label}${name} ${old[name]}>${value}`);
    changes.push(...before.rules[side].filter((rule) => !after.rules[side].includes(rule)).map((rule) => `${label}-${rule}`));
    changes.push(...after.rules[side].filter((rule) => !before.rules[side].includes(rule)).map((rule) => `${label}+${rule}`));
  }
  changes.push(...after.held.filter((held) => !before.held.includes(held)));
  if (before.foeHurt !== after.foeHurt) changes.push("rival herido");
  if (before.obscured !== after.obscured) changes.push("no oscurecido");
  if (before.bans !== after.bans) changes.push("el rival no repite");
  if (before.softerPiercing !== after.softerPiercing) changes.push("Penetración 1 menos");
  return changes.join(", ");
}

const WOUNDED: Trial = { me: { damage: 10, maxWounds: 14 } };
const WEAK_FOE: Trial = { foe: { damage: 1 } };
const SPENT_FOE: Trial = { foe: { activated: true } };

type Case = string | [change: string, trial: Trial];

/** Qué cambia cada regla en la tirada. Una regla nueva sin fila aquí hace fallar la prueba. */
const CASES: Record<string, Case | Case[]> = {
  "aod-doctrine-devastator": "+Equilibrado",
  "aod-doctrine-tactical": "+Equilibrado",
  "aod-doctrine-assault": "+Equilibrado",
  "angels-of-death-strat-3": ["Impacto 4>3", WOUNDED],
  aggressive: "+Desgarradora",
  sharpshooter: "+Preciso 1, +Severo",
  "siege-specialist": "+Saturación",
  "aod-auspex": "no oscurecido",
  "aod-eliminator-cloak": "rival -Saturación",
  "aod-eliminator-optics": "no oscurecido",

  "dw-strat-tacticas-mision": [
    ["+Equilibrado", { option: "engage" }],
    ["", { option: "conceal" }],
    ["+Equilibrado", { option: "conceal", foe: { orderState: "conceal" } }],
  ],
  "dw-strat-sin-miedo": ["Impacto 4>3", WOUNDED],
  "dw-fire-auspex": "+Saturación, no oscurecido",
  "dw-special-ammo": [['+Área 1"', {}], ["+Severo", { option: "Severo" }]],
  "dw-demolisher": "+Brutal",
  "dw-demolisher-charge": "+Incesante",

  "plague-marines-strat-1": [["rival Impacto 3>4", {}], ["", { foe: { damage: 6 } }], ["", { tokens: 0 }]],
  "pm-contagion-icon": "rival Impacto 3>4",
  "plague-marines-strat-2": "+Incesante",
  "pm-heavy-death-reply": "+Incesante",
  "pm-plague-rounds": "+Veneno*, +Severo",
  "pm-plague-bells": ["Impacto 4>3", WOUNDED],
  "pm-toxic": [["Normal 3>4, Crítico 4>5", { as: "warrior", weapon: "Bólter" }], ["", { as: "warrior", weapon: "Bólter", tokens: 0 }]],

  "battleclade-strat-3": "+Preciso 1",
  "battleclade-strat-4": [["", {}], ["Ataques 3>4", { as: "bc-combat-servitor" }]],
  "bc-electromantic-capacitors": ["+Choque", { as: "bc-breacher" }],
  "bc-capacitors-reply": ["+Choque, +Severo", { as: "bc-breacher" }],
  "bc-omniscanner": "+Incesante",
  "bc-achillan-eye": "+Saturación",
  "bc-omnissiah-gaze": "+Buscar ligera, no oscurecido",

  "blades-of-khaine-strat-3": [["+Incesante", {}], ["", SPENT_FOE]],
  "blades-of-khaine-strat-4": [["", {}], ["+Incesante", SPENT_FOE]],
  "bok-banshee-mask": "rival Impacto 3>4",
  "bok-avenger-exarch": [["rival -Penetración 1", {}], ["", { foeRules: [] }]],
  "bok-avenger-vigilance": "+Letal 5+",
  "bok-thousand-edges": '+Ráfaga gemela 2"',
  "bok-dying-flame": ["Impacto 4>3", WOUNDED],
  "bok-defence-tactics": "+Equilibrado",

  "bb-patriarch-piercing": ["rival -Críticos de penetración 1", { foeRules: ["Críticos de penetración 1"] }],

  "canoptek-circle-strat-3": "+Incesante",
  "canoptek-circle-strat-4": "rival Normal 3>2, rival Crítico 4>3",
  "cc-node-matrix": "+Preciso 1",
  "cc-phase-shifter": "Penetración 1 menos",

  "celestian-insidiants-strat-1": "+Castigador",
  "celestian-insidiants-strat-2": [["", {}], ["+Equilibrado", WOUNDED]],
  "ci-inspired": ["+Severo", { as: "celestian-superior" }],
  "ci-warrior-inspired": "Crítico 4>5",
  "ci-wrath": "+Incesante",
  "ci-antipsyker": ["+Letal 5+", { as: "celestian-insidiants-warrior", weapon: "Lanzaestacas Condemnor" }],
  "ci-null-field": "rival Impacto 3>4",
  "ci-ultimatum": [["Ataques 4>5", {}], ["Ataques 4>5", { option: "2" }]],
  "ci-ultimatum-won": "Ataques 4>5",
  "ci-ultimatum-refused": "rival Ataques 4>3",

  "chaos-cult-strat-1": ["Impacto 5>4", WOUNDED],
  "chaos-cult-strat-2": "+Preciso 1",
  "cult-fervour-aberrant": "+Preciso 2",
  "chaos-cult-strat-4": "rival Impacto 3>4",
  "cult-ruinous-icon": "Normal 3>4, Crítico 6>7",

  "exodite-dragon-masters-strat-1": "+Equilibrado",
  "exodite-dragon-masters-strat-2": [["+Equilibrado", {}], ["+Incesante", { tokens: 2 }], ["", { tokens: 0 }]],
  "exodite-dragon-masters-fire-6": ["Impacto 4>3", WOUNDED],
  "edm-lileathan-crystal-matrices": "+Penetración 1",
  "edm-darkscale": ["Impacto 4>3", WOUNDED],
  "edm-earthen-wrath": [["+Letal 5+", { inCover: true }], ["", {}]],
  "edm-up-speartip": [["Normal 3>4", {}], ["", { tokens: 1 }]],
  "edm-up-speartip-first": [["", {}]],
  "edm-up-spectral-nimbus": "rival -Letal 5+",
  "edm-up-bladed-stance": [["", {}]],
  "edm-up-focused-reflection": [["", {}]],
  "edm-up-fated-shot": [["no oscurecido", {}], ["", { option: "allies" }]],
  "edm-up-gloaming-mantle": [["kept normal", {}], ["kept normal", { inCover: true }], ["cover crits", { inCover: true, foeRules: [] }]],

  "goremongers-strat-3": [["+Equilibrado", {}], ["+Implacable", { tokens: 2 }], ["", { tokens: 0 }]],
  "goremongers-fire-7": "+Severo",
  "gm-chaos-sigil": "Penetración 1 menos",
  "gm-blood-fuel": "+Severo",
  "gm-rooftop-stalker": "+Implacable",

  "hernkyn-yaegirs-strat-1": "+Incesante",
  "hernkyn-yaegirs-strat-2": ["Ataques 3>4, +Equilibrado", { as: "yaegir-gunner" }],
  "hy-bladework-reply": [["", {}], ["Ataques 3>4, +Equilibrado", { as: "yaegir-gunner", me: { orderState: "conceal" } }]],
  "hy-riflekyn-cloak": "rival -Saturación, cover choice",
  "hy-stabilised-bolt-shells": "Impacto 5>4, Normal 2>3, Crítico 3>4, +Preciso 1",
  "hy-firestorm-bolt-shells": '+Área 1"',
  "hy-bipod": "+Incesante",
  "hy-visor": "+Buscar ligera, no oscurecido",
  "hy-tracker": ["+Buscar ligera, +Castigador, no oscurecido", SPENT_FOE],

  "inquisitorial-agents-strat-3": "+Incesante",
  "ia-penal-legionnaire": [["", {}], ["+Implacable", WEAK_FOE]],
  "ia-denunciation": "Ataques 4>5",
  "ia-sanctification": "rival Ataques 4>3",

  "legion-of-the-damned-strat-1": [["", { round: 1 }], ["+Letal 5+", { round: 2 }]],
  "legion-of-the-damned-strat-4": [["", {}], ["Ataques 4>5", { as: "legion-of-the-damned-gunner" }]],
  "lod-pyromortis": [["", { round: 3 }], ["Normal 3>4, Crítico 4>5", { round: 4 }]],
  "lod-gheist-shells": '+Saturación, +1" Devastadora 1',

  "mk-umbral": "rival -Penetración 1",
  "mk-umbral-shadow": "Salva 5>4",
  "mk-soul-gem": '+Área 1"',
  "mk-balefire": "Normal 3>4, Crítico 4>5, +Saturación",
  "mk-balefire-shield": "rival Normal 3>2, rival Crítico 4>3",
  "mk-shadow-warrior": "Crítico 5>6",

  "murderwing-strat-1": [["", {}], ["+Castigador", WEAK_FOE], ["+Castigador", { foe: { aplModifier: -1 } }]],
  "murderwing-prey-below": "+Castigador",
  "murderwing-strat-3": "+Equilibrado",
  "murderwing-challenge": [["+Equilibrado", {}], ["+Castigador", { option: "Castigador" }]],

  "nc-warrior": [["", {}], ["+Letal 5+", { foe: { damage: 6 } }], ["+Letal 5+", { foe: { maxWounds: 7 } }]],
  "nc-grisly-trophy": [["rival Ataques 4>3", {}], ["", { tokens: 0 }]],
  "nc-trophy-bearer": "rival Ataques 4>3",
  "nc-cruelty": [["", {}], ["+Letal 4+", WEAK_FOE]],

  "nobz-mob-strat-1": "+Castigador",
  "nobz-mob-strat-2": "+Equilibrado",
  "nm-bosspoles": ["Impacto 6>5", { ...WOUNDED, as: "nobz-mob-boss-nob" }],
  "nm-mek-speshul": "Normal 3>4, Crítico 4>5",
  "nm-hacka-plates": ["rival -Letal 5+, rival -Desgarradora, rival -Severo", { foeRules: ["Letal 5+", "Desgarradora", "Severo", "Castigador"] }],
  "nm-kustom": [["+Brutal", {}], ["+Letal 5+", { option: "Letal 5+" }]],

  "ratlings-strat-2": "+Equilibrado",
  "ratlings-strat-4": "+Equilibrado",
  "rt-designated": "+Letal 5+",
  "rt-hunter": "Ataques 3>4, +Brutal",
  "rt-optics": "no oscurecido",
  "rt-optics-static": "+Letal 5+",
  "rt-spotted": "+Buscar ligera, no oscurecido",

  "raveners-strat-1": [["+Equilibrado", {}], ["+Incesante", { option: "inside" }]],
  "rav-warrior": [["", {}], ["+Letal 5+", WEAK_FOE]],
  "rav-warrior-retreat": [["+Letal 5+", {}], ["", WEAK_FOE]],
  "rav-dorsal-sac": 'Ataques 4>5, -Alcance 8", +Letal 5+',

  "sanctifiers-strat-2": "+Incesante, 4+: -1",
  "sanctifiers-strat-3": "+Letal 5+",
  "sa-spread-the-word": "+Severo",

  "scout-squad-strat-2": [["+Equilibrado", {}], ["+Incesante", SPENT_FOE]],
  "scout-squad-fire-6": ["Impacto 3>2", WOUNDED],
  "sc-targeting-oculars": "+Letal 5+, +Saturación",
  "sc-sniper-cloak": "rival -Saturación, cover choice",
  "sc-bipod": "+Incesante",
  "sc-grapnel-assault": "+Letal 3+",
  "sc-sniper-optics": "no oscurecido",
  "sc-auspex-scan": [["no oscurecido", {}], ["", { tokens: 0 }]],
  "sc-auspex-sniper": [
    ["+Buscar ligera", { me: { tokens: [{ id: "sc-optics", playerId: "me", count: 1, round: 2, ready: true }] } }],
    ["no oscurecido", {}],
  ],
  "sc-track": "+Buscar ligera",
  "san-doused": ["+Buscar", { weapon: "Luz sagrada" }],

  "spectre-squad-strat-2": "+Equilibrado",
  "spectre-squad-strat-3": "+Devastadora 1",
  "spectre-squad-strat-4": [["+Implacable", {}], ["", { mates: [{}] }], ["+Implacable", { mates: [{ activated: true }, { damage: 99 }] }]],
  "sp-tvid-feed-triangulation": "no oscurecido",
  "sp-suppressive-fire": "rival Ataques 4>3",

  "tempestus-aquilons-strat-1": [["+Equilibrado", {}], ["", { mates: [{ activated: true }] }], ["+Equilibrado", { mates: [{ activated: true }, {}, {}] }]],
  "tempestus-aquilons-strat-2": [["+Severo", {}], ["", SPENT_FOE]],
  "tempestus-aquilons-strat-4": ["Ataques 3>4", { as: "grenadier" }],
  "ta-detected-blocks": "+Escudo",
  "ta-marksman": [["+Severo", {}], ["", { foe: { orderState: "conceal" } }]],

  "vespid-stingwings-strat-3": "+Equilibrado, +Penetración 1",
  "vs-neutron-charge": "+Penetración 1",
  "vespid-stingwings-strat-4": "Impacto 4>3, +Letal 5+, +Choque",
  "vs-aggression-stimulant": "+Incesante",
  "vs-piercing": "rival -Penetración 1",
  "vs-aerial-guidance": "+Letal 5+, +Saturación",

  "wolf-scouts-strat-2": "rival Ataques 4>3",
  "wolf-scouts-strat-3": "+Equilibrado",
  "ws-frost-weapons": "+Letal 5+",
  "wolf-scouts-fire-5": '+Buscar ligera, +Alcance 6", no oscurecido',
  "ws-runic-charms": "Penetración 1 menos",
  "ws-hunters-senses": "+Severo",
  "ws-hunters-senses-saturate": "+Saturación, no oscurecido",
  "ws-tempest-fury": ["-Sobrecalentamiento, +Castigador", { weapon: "Rifle de plasma (sobrecarga)" }],
  "ws-fierce-temperament": "+Severo",

  "wrecka-krew-strat-1": "+Saturación",
  "wrecka-krew-strat-3": "+Equilibrado",
  "wrecka-krew-fire-6": '-Área 1", +Área 2", +Severo',
  "wk-drill-rokkits": '-Área 1", +Penetración 1',
  "wk-engine-oil": ["Impacto 6>5", WOUNDED],
  "wk-krusha-plates": "rival -Letal 5+",

  "xv26-stealth-battlesuits-strat-1": [["", {}], ["+Equilibrado", SPENT_FOE]],
  "xv26-patient-shot": ["+Equilibrado, +Saturación", SPENT_FOE],
  "xv26-kauyon": [["+Preciso 1", {}], ["+Preciso 3", { option: "3" }]],
  "xv26-designated": "+Severo",
  "xv26-marked": "+Severo",
  "xv-multitrackers": '-Ráfaga 1", +Ráfaga 2"',
  "xv26-focused-markerlight": "Impacto 4>3",

  "ks-sniper-cloak": "rival -Saturación, cover choice",
  "es-piercing": "rival -Penetración 1",
  "es-vhane": [["", {}], ["+Equilibrado", WEAK_FOE]],
  "cv-fate-dealer": "rival -Saturación, cover choice",
  "gp-glitchling": "rival -Penetración 1",
  "ph-incursor": "no oscurecido",
  // Daño de antes de tirar.
  "bok-mandiblasters": [["opening 2", {}], ["rival Impacto 3>4, opening 2, rival herido", { foe: { damage: 4 } }]],
  "dw-digital-weapons": ["opening 1", ["rival Impacto 3>4, opening 1, rival herido", { foe: { damage: 5 } }]],
  // Defensas, bloqueos y daño que se rebaja.
  dueller: "duels",
  resolute: "steady",
  hardy: "critSave 5",
  "aod-hardy-reply": "3+ normal: -1 una vez",
  stealthy: "cover choice",
  "aod-eliminator-stealth": "cover choice",
  "aod-eliminator-double-stealth": "cover both",
  "dw-strat-escudo-que-mata": "4+: -1",
  "dw-aggressive-force": "3+: -1",
  "pm-resilient": "3+: -1 con 4+",
  "pm-sickening-resilience": "+3+: -1 mínimo 2, 1 PM",
  "pm-still-resilient": "3+: -1 mínimo 2",
  "pm-repulsive-fortitude": "critSave 5",
  "battleclade-strat-2": "3+: -1 con 4+",
  "brood-brothers-strat-3": "cover extra",
  "bb-resilient": "3+ normal: -1",
  "celestian-insidiants-strat-4": "4+: -1",
  "cult-invigoration": "4+: -1",
  "cult-regeneration": "3+: -1 con 5+",
  "edm-mercurial-speed": [["kept normal", {}], ["kept crit", { tokens: 2 }]],
  "gm-brutish": "1+: normal",
  "goremongers-strat-1": "1+: half una vez mínimo 2",
  "hernkyn-yaegirs-strat-3": "1+: half una vez mínimo 2",
  "ia-zealot": "3+: -1 con 5+",
  "mandrakes-strat-2": "Salva 5>4, kept normal",
  "mk-oubliex": "1+: all con 5+ una vez",
  "murderwing-strat-4": "3+ normal: -1",
  "nc-skinning-pits": "3+: -1",
  "nm-ard-git": "3+: -1",
  "rat-improvised-armour": "critSave 5",
  "rav-chromatospore-camouflage": "cover extra",
  "rav-carapace": "4+: -1",
  "san-sermon": "4+: -1",
  "sc-camo-cloak": "cover extra",
  "sp-camo-cloaks": "cover choice",
  "vespid-stingwings-strat-1": "4+ normal: -1",
  "vespid-stingwings-strat-2": "1+ normal: all con 5+ una vez",
  "vs-camouflaged": "cover crits",
  "ws-talismanic-trophies": "1+ normal: -1 una vez",
  "wk-reckless": [["", {}], ["4+ normal: -1", { me: { orderState: "conceal" } }]],
  "wk-reckless-engaged": [["4+: -1", {}], ["", { me: { orderState: "conceal" } }]],
  "xv26-stealth-battlesuits-strat-4": "blurred",
  "xv-advanced-blacksun-filters": "keepsObscured",
  "es-zealous": "3+: -1 con 5+",
  "fr-toxhorn": "3+ normal: -1 con 5+",
  "gp-mutant": "1+: normal",
  "gp-hulks": "3+: -1 con 4+",
  "hs-brawler": "4+ normal: -1",
  "hc-bulwark": "3+ normal: -1",
  "nb-emboldened": "3+: -1 con 5+",
  "ks-light-em-up": [["+Severo", { uses: ["light-em-up"] }], ["+Severo", { uses: ["light-em-up"], inCover: true }], ["", { uses: ["light-em-up"], inCover: true, foe: { activated: true } }], ["", {}]],
  "ks-light-em-up-scan": [["+Severo, no oscurecido", { uses: ["light-em-up"], inCover: true, foe: { activated: true } }], ["no oscurecido", { inCover: true, foe: { activated: true } }]],
  "ks-for-cadia": [["firstStrike 1", { uses: ["for-cadia"] }], ["", {}]],
  "ks-ice-in-your-veins": [["3+ normal: -1 una vez", { uses: ["ice-in-your-veins"] }], ["", { uses: ["for-cadia"] }]],
  "lg-nurgle": [["3+ normal: -1 con 5+", {}], ["", { tokens: 0 }]],
  "lg-nurgle-daemon": [["3-3 normal: -1 con 5+", { me: { tokens: both("lg-nurgle", "lg-daemon") } }], ["", {}]],
  "lg-daemon": "4+: -1",
  "lg-daemon-claw": "+Incesante, +Letal 5+",
  "lg-khorne": "+Severo",
  "lg-tzeentch": "+Severo",
  "lg-undivided": "+Incesante",
  "lg-undivided-near": "+Incesante",

  "bl-blooded": "+Preciso 1",
  "bl-whispered": [["+Preciso 1", {}], ["", { tokens: 0 }]],
  "bl-glory-kill": "+Incesante",
  "bl-enraged": "+Implacable",
  "bl-fortified": "3+: -1 con 5+",
  "bl-gaze": [["4>crítico", { as: "bl-chieftain" }], ["4>crítico", { as: "bl-gunner", me: { tokens: both("bl-blooded", "bl-gaze") } }], ["no se ofrece", { as: "bl-gunner" }]],
  "bl-whispered-gaze": [["4>crítico", {}], ["no se ofrece", { me: { tokens: both("bl-blooded", "bl-gaze") } }]],

  "cv-warding-shield": "1+ normal: all una vez",
  "dk-take-aim": "+Incesante",
  "dk-fix-bayonets": "+Incesante",
  "dk-dig-in": [["repite iguales", { inCover: true }], ["no se ofrece", {}]],
  "es-marked": "+Castigador",
  "es-veriscant": "+Letal 5+, +Severo",
  "fk-mark": "+Equilibrado",
  "fk-shriek": "+Equilibrado",
  "fk-vengeance": "+Implacable",
  "fr-frenzy": [["undying", {}], ["", { tokens: 0 }]],
  "hota-pain": [["repite iguales", {}], ["no se ofrece", { tokens: 0 }]],
  "hota-painbringer": "3+: -1 con 6+",
  "hc-reinforce": "3+: -1",
  "ks-auspex": "no oscurecido",
  "pf-mark-1": "+Saturación, +Equilibrado",
  "pf-mark-2": [["Impacto 4>3", { as: "pathfinders-comms-specialist" }], ["", { as: "pathfinders-shasui" }], ["", { as: "pathfinders-comms-specialist", tokens: 1 }]],
  "pf-mark-3": [["no oscurecido", {}], ["", { tokens: 2 }]],
  "pf-mark-4": [["+Buscar ligera", {}], ["", { tokens: 3 }]],
  "pf-mark-5": [["+Buscar", {}], ["", { tokens: 4 }]],
  "wc-alight": "+Incesante",
  "wb-soulsight": "+Saturación, no oscurecido",
  "wb-soulsight-dagger": "+Brutal, +Equilibrado",

  "wc-herd-banner": "3+ normal: -1",
  "bl-camo-cloak": "cover extra",
  "wb-cult-agent": "rival -Penetración 1, rival -Saturación, cover choice",
  // Lo que impide repetir al rival.
  "blades-of-khaine-fire-8": "el rival no repite",
  "exodite-dragon-masters-strat-3": "el rival no repite",
  "gm-gory-totem": "el rival no repite",
  "ia-hexorcise": "el rival no repite",
  "nc-screecher": "el rival no repite",
  "rav-neuro-crest": "el rival no repite",
  // Después de tirar, con los dados 2, 2, 1, 3, 4 y 5.
  "ue-ammo-cache": "repite 1",
  "angels-of-death-strat-2": "2>éxito, 2 descartado",
  "angels-of-death-fire-7": [
    ["3>crítico, 1 PM", { as: "aod-grenadier" }],
    ["no se ofrece", { as: "aod-grenadier", commandPoints: 0 }],
    ["3>crítico", { as: "aod-captain", commandPoints: 0 }],
  ],
  "angels-of-death-fire-8": [["+Choque, primer golpe +1, 1 PM", { as: "aod-grenadier" }]],
  "aod-purity-seals": ["2>éxito, 2 descartado", ["no se ofrece", { uses: ["aod-purity-seals"] }]],
  "aod-iron-halo": "1 dado normal ignorado",
  "battleclade-strat-1": "repite 1",
  "bc-recovery-defence": "repite 1",
  "blades-of-khaine-strat-1": ["repite iguales", ["no se ofrece", { me: { activated: true } }]],
  "bok-wraithbone-talisman": "2>éxito, 2 descartado",
  "bok-rune-of-shielding": "1 dado normal ignorado",
  "bb-crossfire": [["repite 1", {}], ["repite 1", { tokens: 1 }], ["repite los que quieras", { tokens: 9 }], ["no se ofrece", { tokens: 0 }]],
  "bb-psiren": "repite 1",
  "brood-brothers-fire-7": [
    ["2>éxito, 1 PM", { as: "bb-gunner" }],
    ["no se ofrece", { as: "bb-commander" }],
    ["2>éxito, 1 PM", { as: "bb-commander", mates: [{ templateId: "bb-magus" }] }],
  ],
  "bb-cult-talisman": "5>crítico",
  "canoptek-circle-strat-1": "repite iguales",
  "canoptek-circle-fire-5": "1 dado normal ignorado, 1 PM",
  "celestian-insidiants-strat-3": ["repite 1", ["no se ofrece", { me: { orderState: "conceal" } }]],
  "celestian-insidiants-fire-8": [["+Incesante, 1 PM", { against: "kommandos" }], "no se ofrece"],
  "ci-hatred-relentless": [["+Implacable, 1 PM", { against: "plague-marines" }], "no se ofrece"],
  "cult-ecstasy-save": ["repite 1", WOUNDED],
  "cult-unholy-talisman": "5>crítico",
  "cult-vile-blessing": "1 dado normal ignorado",
  "dw-strat-larga-vigilia": "repite 1",
  "dw-fire-transhumana": [["2>crítico, 1 PM", { as: "egida" }], ["2>crítico", { as: "egida", mates: [{ templateId: "sargento-vigia" }] }]],
  "dw-fire-xenos": [
    ["+Implacable, 1 PM", { as: "egida", against: "kommandos" }],
    ["+Incesante, 1 PM", { as: "egida", against: "plague-marines" }],
    "no se ofrece",
    ["+Implacable", { as: "egida", against: "kommandos", commandPoints: 0, uses: ["dw-fire-xenos"] }],
  ],
  "exodite-dragon-masters-fire-8": [["repite los que quieras, 1 PM", { foe: { damage: 9 } }], "no se ofrece"],
  "edm-clan-talismans": "2>éxito, 2 descartado",
  "edm-dragonscale-mesh": "3>crítico",
  "goremongers-strat-4": [["repite 1", {}], ["repite los que quieras", { tokens: 2 }], ["no se ofrece", { tokens: 0 }]],
  "gm-apotheosis": "1 dado normal ignorado",
  "hy-kv-ceramide-undersuit": [["repite 1", { foeRules: ['Área 2"'] }], "no se ofrece"],
  "hy-no-kin": [["2>éxito", { uses: ["hernkyn-yaegirs-fire-7"] }], "no se ofrece"],
  "inquisitorial-agents-strat-4": [["repite 1", { option: "near" }], ["repite iguales", { option: "contests" }]],
  "ia-armoured-bodysuits": ["4>éxito", ["no se ofrece", { as: "inquisitorial-gun-servitor" }]],
  "ia-guide": "2>éxito",
  "ia-protection": "2>éxito",
  "lod-burning-malice": [["repite 1", { round: 3 }], "no se ofrece", ["no se ofrece", { round: 3, uses: ["lod-burning-malice", "lod-burning-malice", "lod-burning-malice"] }]],
  "legion-of-the-damned-fire-8": "+Incesante, 1 PM",
  "lod-wrath-manifested": "+Implacable, 1 PM",
  "lod-seals-of-execration": "2>éxito, 2 descartado",
  "lod-iron-halo": "1 dado normal ignorado",
  "mandrakes-strat-4": "repite 1",
  "murderwing-strat-2": "repite 1",
  "nemesis-claw-strat-2": [["repite 1", WEAK_FOE], "no se ofrece"],
  "nemesis-claw-fire-6": [
    "+Incesante, 1 PM",
    ["+Implacable, 1 PM", { against: "deathwatch" }],
    ["no se ofrece", { against: "kommandos" }],
  ],
  "nc-portent": "1 dado normal ignorado",
  "nm-riled": [["primer golpe +1D3", {}], ["no se ofrece", { me: { orderState: "conceal" } }], ["no se ofrece", { tokens: 0 }]],
  "nobz-mob-strat-4": "repite 1",
  "nobz-mob-fire-7": "sin bloqueos, 1 PM",
  "rat-purloined-rations": "3>éxito",
  "rat-lucky-round": "+Severo",
  "raveners-strat-3": [["repite 1", { option: "dug" }], ["repite iguales", { option: "inside" }]],
  "sanctifiers-strat-1": "repite iguales",
  "sanctifiers-fire-5": "1 dado normal ignorado, 1 PM",
  "sanctifiers-fire-6": "repite los que quieras, 1 PM",
  "san-purity-seals": "2>éxito, 2 descartado",
  "scout-squad-strat-1": "repite 1",
  "scout-squad-fire-7": "4>crítico, 1 PM",
  "sc-target": "repite 1",
  "sp-weapon-assist": "repite 1",
  "tempestus-aquilons-strat-3": "repite 1",
  "tempestus-aquilons-fire-5": [["repite los que quieras, 1 PM", { as: "precursor" }], ["repite los que quieras", { as: "tempestor" }]],
  "vs-communion": "repite 1",
  "wolf-scouts-strat-1": "repite 1",
  "wolf-scouts-fire-6": "repite los que quieras, 1 PM",
  "wolf-scouts-fire-8": "3>crítico, 1 PM",
  "ws-wolfteeth-necklaces": "2>éxito, 2 descartado",
  "wrecka-krew-strat-4": "repite 1",
  "wrecka-krew-fire-7": "1 dado normal ignorado, 1 PM",
  "wk-rampage": "2>éxito, 2>éxito",
  "es-hardy": "1 dado normal ignorado",
  "hs-weavefield": "1 dado normal ignorado",
  "hs-grudge": [["4>crítico", {}], ["4>crítico, 5>crítico", { tokens: 3 }], ["no se ofrece", { tokens: 0 }]],
  "nov-guidance": "repite 1",
  "nov-blessing": "4>crítico",
  "nov-intervention": "2>éxito",
  "nov-guidance-save": "repite 1",
  "nov-blessing-save": "3>crítico",
  "nov-intervention-save": "2>éxito",
};

const casesOf = (cases: Case | Case[]): [string, Trial][] => {
  if (typeof cases === "string") return [[cases, {}]];
  const single = cases.length === 2 && typeof cases[1] !== "string" && !Array.isArray(cases[1]);
  return (single ? [cases as Case] : (cases as Case[])).map((item) => (typeof item === "string" ? [item, {}] : item));
};

const effect = (id: string): AutoEffect => {
  const found = AUTO_EFFECTS.find((item) => item.id === id);
  assert.ok(found, id);
  return found;
};

describe("lo que cambia cada regla", () => {
  for (const item of AUTO_EFFECTS) {
    test(`${item.factionId}: ${item.id}`, () => {
      assert.ok(CASES[item.id], "falta su fila en CASES");
      for (const [change, trial] of casesOf(CASES[item.id])) assert.equal(changeOf(item, trial), change, JSON.stringify(trial));
    });
  }

  test("no hay filas de reglas que ya no existen ni reglas repetidas", () => {
    const ids = AUTO_EFFECTS.map((item) => item.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(Object.keys(CASES).filter((id) => !ids.includes(id)), []);
  });
});

test("cada regla apunta a agentes, ardides, equipo y tácticas que existen", () => {
  for (const { id, factionId, onlyFor = [], except = [], needs, ploys = [], gear, upgrade, tactic, limit, token } of AUTO_EFFECTS) {
    if (token) assert.equal(TOKEN_BY_ID.get(token.id)?.factionId, factionId, `${id}: ${token.id}`);
    if (factionId === ANY_TEAM) {
      assert.ok(UNIVERSAL_EQUIPMENT.some((item) => item.id === gear), id);
      continue;
    }
    const faction = FACTION_MAP[factionId];
    const agents = faction.operatives.map((item) => item.id);
    for (const agent of [...onlyFor, ...except, ...(needs ? [needs] : [])]) assert.ok(agents.includes(agent), `${id}: ${agent}`);
    for (const ploy of [...ploys, ...(limit?.ploy ? [limit.ploy] : [])]) {
      const found = faction.ploys.find((item) => item.id === ploy);
      assert.ok(found, `${id}: ${ploy}`);
      if (limit?.ploy) assert.equal(limit.cost, found.cpCost, id);
    }
    const loadout = FACTION_LOADOUTS[factionId];
    if (gear) assert.ok(loadout?.equipment.some((item) => item.id === gear), `${id}: ${gear}`);
    if (upgrade) assert.ok(loadout?.upgrades?.some(({ options }) => options.some((item) => item.id === upgrade)), `${id}: ${upgrade}`);
    if (tactic) assert.ok(loadout?.choices?.some(({ options }) => options.some((item) => item.id === tactic)), `${id}: ${tactic}`);
  }
  const ploys = Object.values(FACTION_MAP).flatMap((faction) => faction.ploys.map((ploy) => ploy.id));
  for (const id of [...Object.keys(PLOY_OPTIONS), ...Object.entries(PLOY_NEEDS).flat()]) assert.ok(ploys.includes(id), id);
});

describe("cuándo se ofrece una regla", () => {
  const without = (item: AutoEffect, change: (scene: CombatScene) => CombatScene) =>
    resolveEffects(change(sceneFor(item))).choices.some((choice) => choice.key === keyOf(item));
  const attacker = (scene: CombatScene, change: Partial<SideScene>): CombatScene => ({ ...scene, attacker: { ...scene.attacker, ...change } });

  test("sin usar el ardid, sin llevar el equipo o sin la táctica no aparece", () => {
    assert.equal(without(effect("nobz-mob-strat-1"), (scene) => scene), true);
    assert.equal(without(effect("nobz-mob-strat-1"), (scene) => attacker(scene, { uses: [] })), false);
    assert.equal(without(effect("sc-targeting-oculars"), (scene) => attacker(scene, { loadout: null })), false);
    assert.equal(without(effect("siege-specialist"), (scene) => attacker(scene, { loadout: { choices: {}, equipment: [] } })), false);
    assert.equal(without(effect("siege-specialist"), (scene) => attacker(scene, { loadout: { choices: { secondary: "siege-specialist" }, equipment: [] } })), true);
  });

  test("las mejoras de montura solo valen para quien las eligió", () => {
    for (const id of ["edm-up-speartip-first", "edm-up-bladed-stance", "edm-up-focused-reflection", "edm-up-spectral-nimbus"]) {
      assert.equal(without(effect(id), (scene) => scene), true, id);
      const side = effect(id).when[0] === "target" ? "defender" : "attacker";
      const unpicked = (scene: CombatScene) => ({ ...scene, [side]: { ...scene[side], loadout: { choices: {}, equipment: [] } } });
      assert.equal(without(effect(id), unpicked), false, id);
    }
  });

  test("un ardid de otro punto de inflexión ya no vale", () => {
    assert.equal(without(effect("nobz-mob-strat-1"), (scene) => attacker(scene, { round: 3 })), false);
  });

  test("si cae el agente del que sale la regla, desaparece", () => {
    const marked = effect("xv26-designated");
    assert.equal(without(marked, (scene) => scene), true);
    const fallen = (scene: CombatScene) =>
      attacker(scene, { team: scene.attacker.team.map((mate) => (mate.templateId === marked.needs ? { ...mate, damage: 99 } : mate)) });
    assert.equal(without(marked, fallen), false);
  });

  test("lo que pide una ficha se aplica solo si la lleva, y si es del dueño de la regla", () => {
    const toxic = effect("pm-toxic");
    const scene = sceneFor(toxic, { as: "warrior", weapon: "Bólter" });
    const offered = (foe: Partial<OperativeState>) =>
      resolveEffects({ ...scene, defender: { ...scene.defender, op: { ...scene.defender.op, ...foe } } }).choices.find((choice) => choice.key === keyOf(toxic));
    assert.deepEqual([offered({})?.kind, offered({})?.on], ["auto", true]);
    assert.equal(offered({ tokens: [] }), undefined);
    assert.equal(offered({ tokens: [{ id: "pm-poison", playerId: "otro", count: 1, round: 2, ready: true }] }), undefined);
  });

  test("las condiciones de la mesa empiezan apagadas y lo que siempre vale, puesto", () => {
    const [far] = resolveEffects(sceneFor(effect("aod-doctrine-devastator"))).choices;
    assert.deepEqual([far.kind, far.on], ["fact", false]);
    const always = resolveEffects(sceneFor(effect("nobz-mob-strat-1")));
    assert.deepEqual([always.choices[0].kind, always.choices[0].on], ["auto", true]);
    assert.deepEqual(always.attacker.effects.lines?.length, 1);
  });

  test("Tácticas adaptativas cambia la táctica secundaria solo ese punto de inflexión", () => {
    const side = { loadout: { choices: { primary: "dueller", secondary: "hardy" }, equipment: [] }, round: 2 };
    const use = { id: "angels-of-death-strat-4", playerId: "me", operativeId: null, round: 2, choice: "siege-specialist" };
    assert.deepEqual(chapterTactics({ ...side, uses: [use] }), ["dueller", "siege-specialist"]);
    assert.deepEqual(chapterTactics({ ...side, uses: [use], round: 3 }), ["dueller", "hardy"]);
  });
});

describe("usos y PM", () => {
  const run = (id: string, change: Partial<SideScene> = {}, scene: Partial<CombatScene> = {}) => {
    const item = effect(id);
    const start = sceneFor(item, id === "dw-fire-auspex" ? { as: "egida" } : {});
    const full = { ...start, attacker: { ...start.attacker, ...change }, picks: { [keyOf(item)]: true }, ...scene };
    const resolved = resolveEffects(full);
    return { resolved, choice: resolved.choices.find((entry) => entry.key === keyOf(item)), op: full.attacker.op };
  };

  test("un ardid de tiroteo pide sus PM y deja apuntado el pago", () => {
    const { resolved, choice, op } = run("dw-fire-auspex", { commandPoints: 1 });
    assert.equal(choice?.cost, 1);
    assert.deepEqual(resolved.uses.map(({ id, ploy, operativeId }) => ({ id, ploy, operativeId })), [
      { id: "dw-fire-auspex", ploy: "dw-fire-auspex", operativeId: op.id },
    ]);
  });

  test("sin PM, o si quien lanza no es su dueño, no se ofrece", () => {
    assert.equal(run("dw-fire-auspex", { commandPoints: 0 }).choice, undefined);
    assert.equal(run("dw-fire-auspex", { canPay: false }).choice, undefined);
  });

  test("gratis por su Sargento: 0 PM, apunta la regla y sigue siendo cosa de su dueño", () => {
    const { op } = run("dw-fire-auspex");
    const team = [op, { ...op, id: "sargento", templateId: "sargento-vigia" }];
    const { resolved, choice } = run("dw-fire-auspex", { team, commandPoints: 0 });
    assert.equal(choice?.cost, 0);
    assert.deepEqual(resolved.uses.map(({ cost, free }) => [cost, free?.id]), [[0, "dw-sergeant-firefight"]]);
    assert.equal(run("dw-fire-auspex", { team, canPay: false }).choice, undefined);
  });

  test("el arma compartida del equipo gasta su uso, una vez aunque alcance a más blancos", () => {
    const start = sceneFor(effect("sp-tvid-feed-triangulation"));
    const { weapon } = start.attacker;
    assert.ok(weapon);
    const scene = { ...start, attacker: { ...start.attacker, weapon: { ...weapon, sharedGear: "sp-sniper-overwatch" } } };
    const spent = (change: Partial<CombatScene> = {}) => resolveEffects({ ...scene, ...change }).uses.map(({ id }) => id);
    assert.deepEqual(spent(), ["sp-sniper-overwatch"]);
    assert.deepEqual(spent({ spread: { primaryId: "a", doneIds: ["a", "b"] } }), []);
  });

  test("si el ardid se pagó en la hoja de ardides, se ofrece apagado y no se cobra otra vez", () => {
    const uses = [{ id: "dw-fire-auspex", playerId: "me", operativeId: null, round: 2 }];
    const { resolved, choice } = run("dw-fire-auspex", { uses, commandPoints: 0 });
    assert.deepEqual([choice?.cost, resolved.uses], [0, []]);
    assert.equal(run("dw-fire-auspex", { uses }, { picks: {} }).choice?.on, false);
  });

  test("ya usado en el punto de inflexión por otro agente no se repite, y vuelve en el siguiente", () => {
    const used = { id: "sp-tvid-feed-triangulation", playerId: "me", operativeId: "otro", round: 2 };
    assert.equal(run("sp-tvid-feed-triangulation", { uses: [used] }).choice, undefined);
    assert.ok(run("sp-tvid-feed-triangulation", { uses: [used], round: 3 }).choice);
  });

  test("dos usos por punto de inflexión son dos", () => {
    const used = { id: "sc-targeting-oculars", playerId: "me", operativeId: "otro", round: 2 };
    assert.ok(run("sc-targeting-oculars", { uses: [used] }).choice);
    assert.equal(run("sc-targeting-oculars", { uses: [used, used] }).choice, undefined);
  });

  test("lo que dura toda la activación sigue gratis para el mismo agente, y acaba con ella", () => {
    const { op } = run("dw-fire-auspex");
    const uses = [{ id: "dw-fire-auspex", playerId: "me", operativeId: op.id, round: 2 }];
    const second = run("dw-fire-auspex", { uses, commandPoints: 0 });
    assert.deepEqual([second.choice?.cost, second.choice?.on, second.resolved.uses.length], [0, true, 0]);
    assert.equal(run("dw-fire-auspex", { uses, op: { ...op, activated: true } }).choice, undefined);
  });

  test("lo que dura hasta su siguiente activación aguanta hasta que vuelve a activarse", () => {
    const item = effect("scout-squad-fire-6");
    const op = { ...sceneFor(item, WOUNDED).attacker.op };
    const uses = [{ id: "scout-squad-fire-6", playerId: "me", operativeId: op.id, round: 2 }];
    const at = (round: number, activated: boolean) => run("scout-squad-fire-6", { uses, op: { ...op, activated }, round, commandPoints: 0 }).choice;
    assert.ok(at(2, true));
    assert.ok(at(3, false));
    assert.equal(at(3, true), undefined);
    assert.equal(at(4, false), undefined);
  });

  test("los demás blancos de una Ráfaga no vuelven a gastar el uso", () => {
    const used = { id: "sp-tvid-feed-triangulation", playerId: "me", operativeId: "otro", round: 2 };
    const spread = { primaryId: "a", doneIds: ["a", "b"] };
    const { resolved, choice } = run("sp-tvid-feed-triangulation", { uses: [used] }, { spread });
    assert.equal(choice?.on, true);
    assert.deepEqual(resolved.uses, []);
  });

  test("la segunda técnica de un comando de un solo Aspecto también vale", () => {
    const used = { id: "bok-avenger-vigilance", playerId: "me", operativeId: "otro", round: 2 };
    assert.ok(run("bok-avenger-vigilance", { uses: [used] }).choice);
    const { attacker } = sceneFor(effect("bok-avenger-vigilance"));
    const mixed = [...attacker.team, { ...attacker.op, id: "m", templateId: "bok-banshee-warrior" }];
    assert.equal(run("bok-avenger-vigilance", { uses: [used], team: mixed }).choice, undefined);
  });
});
