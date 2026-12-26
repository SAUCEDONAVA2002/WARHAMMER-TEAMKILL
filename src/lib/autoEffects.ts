import { AUTO_EFFECTS } from "../data/autoEffects";
import { FACTION_MAP } from "../data/factions";
import { TOKEN_BY_ID } from "../data/tokens";
import type { CombatSpread, WeaponProfile } from "../types/game";
import {
  ANY_TEAM,
  ownTokens,
  standing,
  type AutoEffect,
  type EffectContext,
  type EffectOption,
  type ShotDraft,
  type SideDraft,
  type SideScene,
  type Situation,
} from "./effectDraft";
import type { EffectUse } from "./effectUses";
import type { CombatSide } from "./fight";
import { isWounded } from "./kt24Rules";
import { ployPrice, type PloyPrice } from "./ployCost";
import { tokenStats } from "./tokens";

/** Respuestas de quien lanza, por clave de elección. */
export type Picks = Readonly<Record<string, boolean | string>>;

export interface EffectChoice {
  key: string;
  side: CombatSide;
  title: string;
  texts: string[];
  on: boolean;
  /** Por qué se enseña: ya vale, depende de la mesa o gasta un uso. */
  kind: "auto" | "fact" | "use";
  cost: number;
  options: readonly EffectOption[];
  picked: string | undefined;
}

export interface PendingUse {
  id: string;
  name: string;
  playerId: string;
  operativeId: string;
  ploy: string | undefined;
  cost: number;
  /** Regla que deja gratis ese ardid. */
  free: PloyPrice["free"];
  choice: string | undefined;
}

export interface CombatScene {
  kind: "shoot" | "fight";
  attacker: SideScene;
  defender: SideScene;
  inCover: boolean;
  obscured: boolean;
  spread?: CombatSpread;
  picks: Picks;
}

export interface ResolvedEffects extends ShotDraft {
  attacker: SideDraft;
  defender: SideDraft;
  choices: EffectChoice[];
  uses: PendingUse[];
}

const NO_WEAPON: WeaponProfile = { id: "none", name: "", kind: "melee", atk: 0, hit: 6, dmgNormal: 0, dmgCrit: 0, rules: [] };

/** Las fichas que ya cambian su Impacto se cuentan aquí, y se dice cuáles son. */
const tokenLines = ({ op }: SideScene): string[] =>
  (op.tokens ?? []).flatMap(({ id }) => {
    const def = TOKEN_BY_ID.get(id);
    return def?.stats?.worsened ? [`${def.name}: empeora 1 su Impacto (no se suma a estar Herido).`] : [];
  });

const draftOf = (side: SideScene): SideDraft => ({
  ...side,
  weapon: side.weapon ? { ...side.weapon, rules: [...side.weapon.rules] } : { ...NO_WEAPON },
  allegiance: FACTION_MAP[side.factionId]?.allegiance,
  wounded: isWounded(side.op.maxWounds, side.op.damage),
  worsened: tokenStats(side.op).worsened,
  hitCap: 6,
  save: tokenStats(side.op).save ?? side.template.save,
  effects: side.weapon && tokenLines(side).length > 0 ? { lines: tokenLines(side) } : {},
});

const lastPloy = (side: SideDraft, ploys: readonly string[]): EffectUse | undefined =>
  side.uses.filter((use) => use.round === side.round && ploys.includes(use.id)).at(-1);

const ADAPTIVE_TACTICS = "angels-of-death-strat-4";

/** Las dos Tácticas de Capítulo del comando, con la secundaria que haya puesto Tácticas adaptativas. */
export function chapterTactics(side: Pick<SideDraft, "loadout" | "uses" | "round">): string[] {
  const { primary, secondary } = side.loadout?.choices ?? {};
  const adapted = side.uses.filter((use) => use.round === side.round && use.id === ADAPTIVE_TACTICS).at(-1)?.choice;
  return [primary, adapted ?? secondary].filter((tactic) => tactic !== undefined);
}

function applies(effect: AutoEffect, situation: Situation, context: EffectContext): boolean {
  const { me } = context;
  return (
    (effect.factionId === ANY_TEAM || effect.factionId === me.factionId) &&
    effect.when.includes(situation) &&
    (!effect.onlyFor || effect.onlyFor.includes(me.op.templateId)) &&
    !effect.except?.includes(me.op.templateId) &&
    (!effect.needs || standing(me).some((mate) => mate.templateId === effect.needs)) &&
    (!effect.weapon || effect.weapon.test(me.weapon.name)) &&
    (!effect.gear || Boolean(me.loadout?.equipment.includes(effect.gear))) &&
    (!effect.upgrade || Boolean(me.loadout?.upgrades?.includes(effect.upgrade))) &&
    (!effect.tactic || chapterTactics(me).includes(effect.tactic)) &&
    (!effect.ploys || hasPloy(effect, me)) &&
    (!effect.token || ownTokens(context, effect.token.on, effect.token.id) >= (effect.token.min ?? 1)) &&
    (!effect.onlyIf || effect.onlyIf(context))
  );
}

function hasPloy({ ploys = [], chosen }: AutoEffect, me: SideDraft): boolean {
  const use = lastPloy(me, ploys);
  return use !== undefined && (chosen === undefined || use.choice === chosen);
}

type Limited = Pick<AutoEffect, "id" | "limit">;

/** Ardid pagado desde la hoja de ardides en este punto de inflexión: no dice qué agente lo usa. */
const paidOnSheet = ({ limit }: Limited, me: SideDraft): EffectUse | undefined =>
  limit?.ploy ? me.uses.find((use) => use.id === limit.ploy && use.round === me.round && use.operativeId === null) : undefined;

/** Un uso anterior del mismo agente que todavía dura. */
function running({ id, limit }: Limited, me: SideDraft): EffectUse | undefined {
  if (!limit?.lasts) return undefined;
  const untilNext = limit.lasts === "nextActivation";
  return me.uses
    .filter(
      (use) =>
        use.id === (limit.ploy ?? id) &&
        use.operativeId === me.op.id &&
        (use.round === me.round ? untilNext || !me.op.activated : untilNext && use.round === me.round - 1 && !me.op.activated),
    )
    .at(-1);
}

function spent({ id, limit }: Limited, me: SideDraft): boolean {
  if (!limit) return false;
  const times = typeof limit.times === "function" ? limit.times(me) : (limit.times ?? 1);
  const used = me.uses.filter((use) => use.id === (limit.ploy ?? id) && (limit.per === "battle" || use.round === me.round));
  return used.length >= times;
}

/** Lo que paga el agente que la usa: un ardid le puede salir gratis. */
const priceOf = ({ limit }: Limited, me: SideDraft): PloyPrice =>
  limit?.ploy
    ? ployPrice({ id: limit.ploy, kind: "firefight", cpCost: limit.cost ?? 0 }, me, { operative: me.op })
    : { cost: limit?.cost ?? 0 };

const FREE_USE: PloyPrice = { cost: 0 };

/** Reglas que valen en este ataque y cómo queda después de aplicar las que están puestas. */
export function resolveEffects(scene: CombatScene): ResolvedEffects {
  const sides = { attacker: draftOf(scene.attacker), defender: draftOf(scene.defender) };
  const secondary = (scene.spread?.doneIds.length ?? 1) > 1;
  const shot: ShotDraft = { inCover: scene.inCover, obscured: scene.obscured, secondary, softerPiercing: false };
  const situation = { attacker: scene.kind, defender: scene.kind === "shoot" ? "target" : "reply" } as const;
  const choices = new Map<string, EffectChoice>();
  const uses: PendingUse[] = [];

  const offer = (effect: AutoEffect, context: EffectContext): void => {
    if (!effect.power) return;
    const { id, name, text, limit } = effect;
    const paid = paidOnSheet(effect, context.me) !== undefined;
    const { cost, free } = paid ? FREE_USE : priceOf(effect, context.me);
    const group = effect.group ?? limit?.ploy;
    (context.me.effects.powers ??= []).push({
      id,
      name,
      text: free ? `${text} 0 PM: ${free.name}.` : text,
      cost,
      ...(limit?.ploy && !paid ? { ploy: limit.ploy } : {}),
      ...(free ? { free: free.id } : {}),
      ...(group ? { group } : {}),
      tracked: limit !== undefined && !paid,
      action: effect.power(context),
    });
  };

  const consider = (effect: AutoEffect, side: CombatSide) => {
    const me = sides[side];
    const context: EffectContext = { me, foe: sides[side === "attacker" ? "defender" : "attacker"], shot, option: undefined };
    if (!applies(effect, situation[side], context)) return;
    const { fact, limit, power } = effect;
    if (power && limit && spent(effect, me) && !paidOnSheet(effect, me)) return;
    if (power && !fact) return offer(effect, context);
    const key = `${side}:${fact?.id ?? effect.id}`;
    const still = running(effect, me);
    // El disparo de una Ráfaga o un Área es uno solo: el uso ya se apuntó con el primer blanco.
    const carried = secondary && side === "attacker";
    const settled = still !== undefined || carried || paidOnSheet(effect, me) !== undefined;
    if (limit && !settled && spent(effect, me)) return;
    const { cost, free } = settled ? FREE_USE : priceOf(effect, me);
    const spends = cost > 0 || (limit?.ploy !== undefined && !settled);
    if (spends && (!me.canPay || me.commandPoints < cost)) return;

    const options = fact?.options ?? limit?.options ?? [];
    const pick = scene.picks[key];
    const initial = still ? (still.choice ?? true) : (fact?.initial ?? (!fact && !limit));
    const answer = pick ?? initial;
    const picked = options.length > 0 && typeof answer === "string" ? answer : undefined;
    const on = options.length > 0 ? picked !== undefined : answer === true;

    const text = `${effect.name}: ${effect.text}`;
    const shown = choices.get(key);
    if (shown) shown.texts.push(text);
    else {
      choices.set(key, {
        key,
        side,
        title: fact?.title ?? effect.name,
        texts: [fact ? text : effect.text, ...(free ? [`0 PM: ${free.name}.`] : [])],
        on,
        kind: fact ? "fact" : limit ? "use" : "auto",
        cost,
        options,
        picked,
      });
    }
    if (!on) return;
    if (power) return offer(effect, { ...context, option: picked });
    effect.apply?.({ ...context, option: picked });
    if (effect.ward) (me.effects.wards ??= []).push({ name: effect.name, ...effect.ward });
    const chosen = options.find(({ id }) => id === picked)?.label;
    (me.effects.lines ??= []).push(chosen ? `${effect.name} (${chosen}): ${effect.text}` : text);
    if (limit && !settled) {
      const { id: operativeId, playerId } = me.op;
      uses.push({ id: effect.id, name: effect.name, playerId, operativeId, ploy: limit.ploy, cost, free, choice: picked });
    }
  };

  for (const last of [false, true]) {
    for (const effect of AUTO_EFFECTS) {
      if (Boolean(effect.last) !== last) continue;
      consider(effect, "attacker");
      consider(effect, "defender");
    }
  }
  const { weapon, op } = scene.attacker;
  if (weapon?.sharedGear && !secondary) {
    const { id: operativeId, playerId } = op;
    uses.push({ id: weapon.sharedGear, name: weapon.name, playerId, operativeId, ploy: undefined, cost: 0, free: undefined, choice: undefined });
  }
  return { ...sides, ...shot, choices: [...choices.values()], uses };
}
