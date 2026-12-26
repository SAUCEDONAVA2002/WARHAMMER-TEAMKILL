import type { AutoEffect, Situation, TableFact } from "../../lib/effectDraft";
import { FACTION_MAP } from "../factions";
import { FACTION_LOADOUTS } from "../loadouts";

export const SHOOTS: readonly Situation[] = ["shoot"];
export const FIGHTS: readonly Situation[] = ["fight"];
export const MELEE: readonly Situation[] = ["fight", "reply"];
export const ACTS: readonly Situation[] = ["shoot", "fight"];
export const ATTACKS: readonly Situation[] = ["shoot", "fight", "reply"];
export const SHOT_AT: readonly Situation[] = ["target"];
export const HURT: readonly Situation[] = ["target", "fight", "reply"];
export const ALWAYS: readonly Situation[] = ["shoot", "fight", "reply", "target"];

/** Sin `id` ni `name` se toman del ardid, del equipo o de la táctica de la que sale la regla. */
export type EffectDraft = Omit<AutoEffect, "id" | "name" | "factionId"> & Partial<Pick<AutoEffect, "id" | "name">>;

function sourceName(factionId: string, { ploys, gear, upgrade, tactic, limit }: EffectDraft): string | undefined {
  const ploy = ploys?.[0] ?? limit?.ploy;
  if (ploy) return FACTION_MAP[factionId]?.ploys.find((item) => item.id === ploy)?.name;
  const loadout = FACTION_LOADOUTS[factionId];
  if (gear) return loadout?.equipment.find((item) => item.id === gear)?.name;
  if (upgrade) return loadout?.upgrades?.flatMap((group) => group.options).find((option) => option.id === upgrade)?.name;
  return loadout?.choices?.flatMap((choice) => choice.options).find((option) => option.id === tactic)?.name;
}

/** Fichas que lleva quien aplica la regla o su rival. */
export const mine = (id: string, min?: number): AutoEffect["token"] => ({ on: "me", id, min });
export const theirs = (id: string, min?: number): AutoEffect["token"] => ({ on: "foe", id, min });
export const ours = (id: string): AutoEffect["token"] => ({ on: "team", id });

export const team = (factionId: string, drafts: readonly EffectDraft[]): AutoEffect[] =>
  drafts.map((draft) => {
    const id = draft.id ?? draft.ploys?.[0] ?? draft.limit?.ploy ?? draft.gear ?? draft.upgrade ?? draft.tactic;
    const name = draft.name ?? sourceName(factionId, draft);
    if (!id || !name) throw new Error(`Regla automática sin origen en ${factionId}: ${draft.text}`);
    return { ...draft, id, name, factionId };
  });

export const fact = (id: string, title: string, options?: Record<string, string>, initial?: string): TableFact => ({
  id,
  title,
  ...(options ? { options: Object.entries(options).map(([key, label]) => ({ id: key, label })) } : {}),
  ...(initial ? { initial } : {}),
});
