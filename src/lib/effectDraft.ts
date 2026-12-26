import type { DamageWard, OperativeState, OperativeTemplate, PowerAction, SideEffects, WeaponProfile } from "../types/game";
import type { EffectUse } from "./effectUses";
import { parseWeaponRules } from "./kt24Rules";
import type { Loadout } from "./loadout";
import { tokensOn } from "./tokens";

/** Lo que está haciendo el agente que lleva la regla. */
export type Situation = "shoot" | "fight" | "reply" | "target";

export interface SideScene {
  op: OperativeState;
  template: OperativeTemplate;
  factionId: string;
  /** El arma con la que tira; null si solo se defiende de un disparo. */
  weapon: WeaponProfile | null;
  loadout: Loadout | null;
  /** Todos los operativos de su comando, también los caídos. */
  team: readonly OperativeState[];
  uses: readonly EffectUse[];
  round: number;
  commandPoints: number;
  /** Quien lanza la tirada solo puede gastar sus propios PM. */
  canPay: boolean;
}

export interface SideDraft extends Omit<SideScene, "weapon"> {
  weapon: WeaponProfile;
  allegiance: string | undefined;
  wounded: boolean;
  /** El rival le empeora el Impacto; no se suma a estar herido. */
  worsened: boolean;
  /** Peor Impacto que puede llegar a tener. */
  hitCap: number;
  save: number;
  effects: SideEffects;
}

export interface ShotDraft {
  inCover: boolean;
  obscured: boolean;
  /** Otro blanco de la misma Ráfaga o Área. */
  secondary: boolean;
  /** Mejora en 1 la Penetración sufrida, como el escudo de tormenta. */
  softerPiercing: boolean;
}

export interface EffectContext {
  me: SideDraft;
  foe: SideDraft;
  shot: ShotDraft;
  /** Opción elegida al usar el ardid o al responder a la condición. */
  option: string | undefined;
}

export interface EffectOption {
  id: string;
  label: string;
}

/** Condición de la mesa que la app no ve: la responde quien juega. */
export interface TableFact {
  id: string;
  title: string;
  options?: readonly EffectOption[];
  /** Opción puesta de entrada, cuando la regla siempre conviene y solo hay que elegir cómo. */
  initial?: string;
}

export interface EffectLimit {
  per: "round" | "battle";
  times?: number | ((me: SideDraft) => number);
  /** Ardid que se paga al usarla. */
  ploy?: string;
  cost?: number;
  /** Sigue activa para el mismo agente: hasta acabar su activación o hasta que empiece la siguiente. */
  lasts?: "activation" | "nextActivation";
  options?: readonly EffectOption[];
}

export interface AutoEffect {
  id: string;
  factionId: string;
  name: string;
  /** Qué hace, en una línea. */
  text: string;
  when: readonly Situation[];
  onlyFor?: readonly string[];
  except?: readonly string[];
  /** Agente propio que debe seguir en pie. */
  needs?: string;
  weapon?: RegExp;
  /** Ardid usado en este punto de inflexión. Con varios, manda el último. */
  ploys?: readonly string[];
  /** Opción que se eligió al usar ese ardid. */
  chosen?: string;
  gear?: string;
  /** Mejora de ficha elegida antes de la partida. */
  upgrade?: string;
  /** Táctica de Capítulo del comando. */
  tactic?: string;
  /** Ficha propia que tiene que llevar encima quien aplica la regla, su rival o alguno de su comando en pie. */
  token?: { on: "me" | "foe" | "team"; id: string; min?: number };
  /** Condición que la app sí conoce. */
  onlyIf?: (context: EffectContext) => boolean;
  fact?: TableFact;
  limit?: EffectLimit;
  /** Mira el resultado de otras reglas y por eso va al final. */
  last?: true;
  /** Cambia la tirada antes de lanzarla. */
  apply?: (context: EffectContext) => void;
  /** Rebaja el daño que recibe. */
  ward?: Omit<DamageWard, "name">;
  /** Se ofrece a su dueño después de tirar, con su límite y su precio. */
  power?: (context: EffectContext) => PowerAction;
  /** De los poderes del mismo grupo solo se usa uno por tirada. */
  group?: string;
}

/** Equipo universal: lo puede llevar cualquier comando. */
export const ANY_TEAM = "*";

/** Impacto con el que tira: las reglas del rival no se suman a estar herido. */
export const hitOf = ({ weapon, wounded, worsened, hitCap }: SideDraft): number =>
  Math.min(hitCap, weapon.hit + (wounded || worsened ? 1 : 0));

/** Fichas de quien aplica la regla que lleva uno de los dos. */
export const ownTokens = ({ me, foe }: Pick<EffectContext, "me" | "foe">, on: "me" | "foe" | "team", id: string): number =>
  (on === "team" ? standing(me) : [(on === "me" ? me : foe).op]).reduce((sum, op) => sum + tokensOn(op, id, me.op.playerId), 0);

export const standing = ({ team }: Pick<SideDraft, "team">): OperativeState[] =>
  team.filter((mate) => mate.damage < mate.maxWounds);

/** Añade reglas de arma sin repetir las que ya tiene. */
export function addRules(side: SideDraft, ...rules: string[]): void {
  for (const rule of rules) if (!side.weapon.rules.includes(rule)) side.weapon.rules.push(rule);
}

export const hasRule = (side: SideDraft, rule: "balanced" | "ceaseless" | "relentless" | "saturate" | "hot"): boolean =>
  parseWeaponRules(side.weapon.rules)[rule];

/** Quita las reglas del arma cuyo nombre casa. */
export function dropRules(side: SideDraft, name: RegExp): void {
  side.weapon.rules = side.weapon.rules.filter((rule) => !name.test(rule));
}
