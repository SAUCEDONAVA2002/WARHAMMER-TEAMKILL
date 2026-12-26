import { addRules, dropRules, hasRule, type EffectContext, type SideDraft } from "../../lib/effectDraft";

import type { SideEffects } from "../../types/game";

type Apply = (context: EffectContext) => void;

export const usesSkill =
  (skill: string) =>
  ({ me }: { me: SideDraft }): boolean =>
    me.uses.some((use) => use.id === skill && use.round === me.round);

export const gain =
  (...rules: string[]): Apply =>
  ({ me }) =>
    addRules(me, ...rules);

export const attacks =
  (by: number, max: number): Apply =>
  ({ me }) => {
    me.weapon.atk = Math.max(me.weapon.atk, Math.min(max, me.weapon.atk + by));
  };

export const betterHit =
  (best: number): Apply =>
  ({ me }) => {
    me.weapon.hit = Math.min(me.weapon.hit, Math.max(best, me.weapon.hit - 1));
  };

export const damage =
  (by: number): Apply =>
  ({ me }) => {
    me.weapon.dmgNormal += by;
    me.weapon.dmgCrit += by;
  };

export const both =
  (...parts: Apply[]): Apply =>
  (context) =>
    parts.forEach((part) => part(context));

export const fewerAttacks =
  (min: number): Apply =>
  ({ foe }) => {
    foe.weapon.atk = Math.min(foe.weapon.atk, Math.max(min, foe.weapon.atk - 1));
  };

export const ignoreWound: Apply = ({ me }) => {
  me.wounded = false;
};
export const worsenFoe: Apply = ({ foe }) => {
  foe.worsened = true;
};
export const noRerolls: Apply = ({ foe }) => {
  foe.effects.noRerolls = true;
};
/** Lo que el agente mantiene durante toda la tirada. */
export const hold =
  (effects: SideEffects): Apply =>
  ({ me }) => {
    Object.assign(me.effects, effects);
  };
export const clearSight: Apply = ({ shot }) => {
  shot.obscured = false;
};
export const ignorePiercing: Apply = ({ foe }) => dropRules(foe, /penetración/i);
export const ignoreSaturate: Apply = ({ foe }) => dropRules(foe, /^satura/i);
/** Solo un 6 vale como crítico. Castigadora sigue: da un éxito normal. */
export const onlySixes: Apply = ({ foe }) => dropRules(foe, /^(letal|desgarrador|severo)/i);
export const softenPiercing: Apply = ({ shot }) => {
  shot.softerPiercing = true;
};

/** Si ya tenía Equilibrado, gana Incesante. */
export const balancedOrCeaseless: Apply = ({ me }) => addRules(me, hasRule(me, "balanced") ? "Incesante" : "Equilibrado");
