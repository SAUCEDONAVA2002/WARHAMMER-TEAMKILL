import { CORE_ACTIONS } from "../data/glossary";
import { ACTIVATES_TWICE, OPERATIVE_ACTIONS, type SheetAction } from "../data/operativeActions";
import type { ActionLogEntry, OperativeState, OperativeTemplate } from "../types/game";
import { sinceRematch } from "./strategyPhase";

export interface ActionUse {
  logId: string;
  operativeId: string;
  actionId: string;
  name: string;
  cost: number;
  round: number;
}

export interface SheetActionState {
  action: SheetAction;
  cost: number;
  /** Por qué no se puede hacer ahora; null si se puede. */
  blocked: string | null;
}

/** Las comunes a todos y, después, las propias de esa ficha. */
export function actionsOf(factionId: string | undefined, template: OperativeTemplate): SheetAction[] {
  const common = CORE_ACTIONS.filter((action) => action.category !== "especial");
  const fromRules = template.rules.flatMap(({ name, apCost, perActivation = 1 }) =>
    apCost === undefined ? [] : [{ id: name, name, apCost, perActivation }],
  );
  return [...common, ...fromRules, ...(OPERATIVE_ACTIONS[factionId ?? ""]?.[template.id] ?? [])];
}

export const actionCost = (action: SheetAction, op: OperativeState): number =>
  op.orderState === "conceal" ? (action.concealedApCost ?? action.apCost) : action.apCost;

export const actionEntry = (op: OperativeState, action: SheetAction) => {
  const cost = actionCost(action, op);
  return {
    playerId: op.playerId,
    operativeId: op.id,
    kind: "action" as const,
    summary: `${op.customName}: ${action.name} (${cost} PA).`,
    apCost: cost,
    payload: {
      opAction: action.id,
      opActionName: action.name,
      opActionCost: cost,
      ...(action.perBattle === undefined ? {} : { opActionBattle: true }),
    },
  };
};

/** Devuelve los PA y libera el uso. */
export const actionUndoEntry = (op: OperativeState, use: ActionUse) => ({
  playerId: op.playerId,
  operativeId: op.id,
  kind: "action" as const,
  summary: `${op.customName}: se corrige ${use.name} (devuelve ${use.cost} PA).`,
  apCost: -use.cost,
  payload: { opActionUndo: use.logId },
});

/** Usos en pie, del más antiguo al más reciente. */
export function actionUses(
  logs: readonly Pick<ActionLogEntry, "id" | "playerId" | "operativeId" | "round" | "payload" | "createdAt">[],
): ActionUse[] {
  const current = sinceRematch(logs);
  const undone = new Set(current.map((log) => log.payload.opActionUndo));
  return current
    .filter((log) => !undone.has(log.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .flatMap(({ id, operativeId, round, payload: { opAction, opActionName, opActionCost } }) =>
      operativeId && typeof opAction === "string" && typeof opActionCost === "number"
        ? [{ logId: id, operativeId, round, actionId: opAction, name: String(opActionName ?? opAction), cost: opActionCost }]
        : [],
    );
}

export const lastUse = (uses: readonly ActionUse[], operativeId: string, round: number): ActionUse | null =>
  uses.filter((use) => use.operativeId === operativeId && use.round === round).at(-1) ?? null;

export function sheetActions({
  op,
  template,
  factionId,
  uses,
  round,
}: {
  op: OperativeState;
  template: OperativeTemplate;
  factionId: string | undefined;
  uses: readonly ActionUse[];
  round: number;
}): SheetActionState[] {
  const actions = actionsOf(factionId, template);
  const own = uses.filter((use) => use.operativeId === op.id);
  const thisRound = own.filter((use) => use.round === round);
  // La contraacción no es una activación: lo hecho antes no la limita.
  const separate = op.reacted || ACTIVATES_TWICE[factionId ?? ""]?.includes(template.id);
  const thisActivation = separate ? [] : thisRound;

  const reached = (action: SheetAction, list: readonly ActionUse[], max: number | undefined) =>
    max !== undefined && list.filter((use) => use.actionId === action.id).length >= max;
  const clash = (action: SheetAction) =>
    actions.find(
      (other) =>
        (action.notWith?.includes(other.id) || other.notWith?.includes(action.id)) &&
        thisActivation.some((use) => use.actionId === other.id),
    );

  return actions.map((action) => {
    const other = clash(action);
    let blocked: string | null = null;
    if (reached(action, own, action.perBattle)) blocked = "Agotada en esta partida";
    else if (round < (action.fromRound ?? 1)) blocked = `Desde la ronda ${action.fromRound}`;
    else if (reached(action, thisRound, action.perRound)) blocked = "Ya usada esta ronda";
    else if (reached(action, thisActivation, action.perActivation)) blocked = "Ya usada en esta activación";
    else if (other) blocked = `No se combina con ${other.name}`;
    return { action, cost: actionCost(action, op), blocked };
  });
}
