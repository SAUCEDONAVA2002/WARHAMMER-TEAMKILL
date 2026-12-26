import { CHOICE_COSTS, PLOY_WAIVERS, RISING_PLOYS, type PloyWaiver } from "../data/ployCosts";
import type { FactionPloy, OperativeState } from "../types/game";
import { standing, type SideDraft } from "./effectDraft";

type PricedPloy = Pick<FactionPloy, "id" | "kind" | "cpCost">;
export type PloyPayer = Pick<SideDraft, "factionId" | "loadout" | "team" | "uses" | "round">;

export interface PloyPrice {
  cost: number;
  /** Regla que lo deja gratis. */
  free?: Pick<PloyWaiver, "id" | "name">;
}

const pickedBefore = ({ id, picks }: PloyWaiver, ploy: string, payer: PloyPayer): boolean =>
  picks !== undefined && payer.uses.some((use) => use.id === id && use.choice === ploy);

function isOpen(waiver: PloyWaiver, ploy: PricedPloy, payer: PloyPayer): boolean {
  const { id, factionId, ploys, kind, gear, by, limit, picks } = waiver;
  const used = payer.uses.filter((use) => use.id === id);
  return (
    factionId === payer.factionId &&
    (ploys?.includes(ploy.id) ?? (kind === undefined || kind === ploy.kind)) &&
    (!gear || Boolean(payer.loadout?.equipment.includes(gear))) &&
    (!by || standing(payer).some((mate) => mate.templateId === by)) &&
    (!limit || used.filter((use) => limit.per === "battle" || use.round === payer.round).length < (limit.times ?? 1)) &&
    (!picks || pickedBefore(waiver, ploy.id, payer) || new Set(used.map((use) => use.choice)).size < picks(payer.team))
  );
}

const questionOf = (waiver: PloyWaiver, ploy: string, payer: PloyPayer): string | undefined =>
  pickedBefore(waiver, ploy, payer) ? waiver.askAgain : waiver.ask;

/** Lo que cuesta ahora. Con `operative`, el ardid se usa sobre ese agente. */
export function ployPrice(
  ploy: PricedPloy,
  payer: PloyPayer,
  { choice, operative }: { choice?: string; operative?: Pick<OperativeState, "templateId"> } = {},
): PloyPrice {
  const free = PLOY_WAIVERS.find(
    (waiver) =>
      isOpen(waiver, ploy, payer) &&
      (waiver.choice === undefined || waiver.choice === choice) &&
      (waiver.self ? waiver.by === operative?.templateId : questionOf(waiver, ploy.id, payer) === undefined),
  );
  if (free) return { cost: 0, free: { id: free.id, name: free.name } };
  const fixed = CHOICE_COSTS[ploy.id];
  if (choice !== undefined && fixed?.[choice] !== undefined) return { cost: fixed[choice] };
  const before = RISING_PLOYS.has(ploy.id)
    ? payer.uses.filter((use) => use.id === ploy.id && (use.choice === undefined || fixed?.[use.choice] !== 0)).length
    : 0;
  return { cost: ploy.cpCost + before };
}

/** Las que lo dejan gratis si se cumple algo que la app no ve. */
export const ployQuestions = (ploy: PricedPloy, payer: PloyPayer): { waiver: PloyWaiver; ask: string }[] =>
  PLOY_WAIVERS.flatMap((waiver) => {
    const ask = questionOf(waiver, ploy.id, payer);
    return ask && isOpen(waiver, ploy, payer) ? [{ waiver, ask }] : [];
  });
