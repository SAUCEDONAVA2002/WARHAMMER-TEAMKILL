import {
  FIXED_GRENADES,
  GRENADE_BANS,
  GRENADE_KINDS,
  GRENADE_NAMES,
  GRENADE_PROFILES,
  GRENADE_SPLITS,
  GRENADIERS,
  ONCE_PER_ROUND_THROWERS,
  type GrenadeKind,
} from "../data/grenades";
import type { ActionLogEntry, OperativeState, OperativeTemplate, RoomSnapshot, WeaponProfile } from "../types/game";
import type { Loadout } from "./loadout";
import { sinceRematch } from "./strategyPhase";

export interface GrenadeUse {
  playerId: string;
  kind: GrenadeKind;
  free: boolean;
  round: number;
}

export interface GrenadeState {
  kind: GrenadeKind;
  /** Este uso no descuenta nada al equipo. */
  free: boolean;
  /** Usos del equipo que quedan y que se eligieron. Sin sentido si es gratis. */
  left: number;
  total: number;
  /** Por qué no se puede usar ahora; null si se puede. */
  blocked: string | null;
  notice?: string;
}

export const NO_GRENADE_MESSAGE = "Ese agente ya no puede usar esa granada.";

export const isUtilityGrenade = (kind: GrenadeKind): boolean => !GRENADE_PROFILES[kind];

export const grenadeNote = ({ free, left, total, blocked }: GrenadeState): string =>
  blocked ?? (free ? "Sin gastar usos" : `Quedan ${left} de ${total}`);

const isKind = (value: unknown): value is GrenadeKind => GRENADE_KINDS.some((kind) => kind === value);

/** Usos en pie de esta partida: sin los corregidos ni los de tiradas descartadas. */
export function grenadeUses(
  logs: readonly Pick<ActionLogEntry, "id" | "playerId" | "round" | "payload" | "createdAt">[],
): GrenadeUse[] {
  const current = sinceRematch(logs);
  const undone = new Set(current.map((log) => log.payload.opActionUndo));
  const discarded = new Set(current.flatMap(({ payload }) => (payload.combatDiscarded === true ? [payload.combatId] : [])));
  return current.flatMap(({ id, playerId, round, payload: { grenade, grenadeFree, combatId } }) =>
    playerId && isKind(grenade) && !undone.has(id) && !discarded.has(combatId)
      ? [{ playerId, kind: grenade, free: grenadeFree === true, round }]
      : [],
  );
}

/** Lo que el equipo elegido da a todo el comando. */
function grenadeTotals(loadout: Loadout | null | undefined): Partial<Record<GrenadeKind, number>> {
  const totals: Partial<Record<GrenadeKind, number>> = {};
  for (const id of loadout?.equipment ?? []) {
    const granted = FIXED_GRENADES[id] ?? GRENADE_SPLITS[id]?.find((split) => split.id === loadout?.choices[id])?.grenades;
    for (const kind of GRENADE_KINDS) if (granted?.[kind]) totals[kind] = granted[kind];
  }
  return totals;
}

export function grenadeStates({
  factionId,
  templateId,
  playerId,
  loadout,
  uses,
  round,
}: {
  factionId: string;
  templateId: string;
  playerId: string;
  loadout: Loadout | null | undefined;
  uses: readonly GrenadeUse[];
  round: number;
}): GrenadeState[] {
  const ban = GRENADE_BANS[factionId]?.[templateId];
  const grenadier = GRENADIERS[factionId]?.[templateId];
  const totals = grenadeTotals(loadout);
  const own = uses.filter((use) => use.playerId === playerId);

  return GRENADE_KINDS.flatMap((kind): GrenadeState[] => {
    if (ban === "all" || ban === (isUtilityGrenade(kind) ? "actions" : "weapons")) return [];
    const total = totals[kind] ?? 0;
    const left = Math.max(0, total - own.filter((use) => use.kind === kind && !use.free).length);
    const free = { kind, free: true, left, total, blocked: null };
    if (grenadier?.free.includes(kind)) return [{ ...free, notice: grenadier.notice }];
    const thrower = isUtilityGrenade(kind) && ONCE_PER_ROUND_THROWERS[factionId] === templateId;
    if (thrower && !own.some((use) => use.free && use.kind === kind && use.round === round)) return [free];
    if (total > 0) return [{ kind, free: false, left, total, blocked: left === 0 ? "Sin usos en el equipo" : null }];
    return thrower ? [{ kind, free: false, left, total, blocked: "Ya usada en este punto de inflexión" }] : [];
  });
}

type GrenadeSnapshot = Pick<RoomSnapshot, "players" | "operatives" | "loadouts" | "grenadeUses" | "room">;

export function grenadesOf(snapshot: GrenadeSnapshot, operativeId: string): GrenadeState[] {
  const op = snapshot.operatives.find((item) => item.id === operativeId);
  const player = op && snapshot.players.find((item) => item.id === op.playerId);
  if (!op || !player) return [];
  return grenadeStates({
    factionId: player.factionId,
    templateId: op.templateId,
    playerId: player.id,
    loadout: snapshot.loadouts?.revealed?.[player.id],
    uses: snapshot.grenadeUses ?? [],
    round: snapshot.room.round,
  });
}

/** El estado con que ese agente puede usarla ahora; null si no puede. */
export function usableGrenade(snapshot: GrenadeSnapshot, operativeId: string, kind: unknown): GrenadeState | null {
  const state = grenadesOf(snapshot, operativeId).find((item) => item.kind === kind);
  return state && !state.blocked ? state : null;
}

/** Los demás blancos de un disparo de Área son el mismo uso. */
export const spendsGrenade = (shot: { grenade?: GrenadeKind; spread?: { doneIds: string[] } }): boolean =>
  shot.grenade !== undefined && (shot.spread?.doneIds.length ?? 1) <= 1;

export const grenadeShotEntry = (
  op: Pick<OperativeState, "id" | "playerId" | "customName">,
  { kind, free, left, total }: GrenadeState,
  combatId: string,
) => ({
  playerId: op.playerId,
  operativeId: op.id,
  kind: "combat" as const,
  summary: `${op.customName}: ${GRENADE_NAMES[kind]} (${free ? "sin gastar usos" : `quedan ${left - 1} de ${total}`}).`,
  payload: { grenade: kind, grenadeFree: free, combatId },
});

/** Añade a la ficha las granadas que ese agente puede lanzar como arma, también las ya gastadas. */
export function withGrenades(
  template: OperativeTemplate,
  factionId: string,
  states: readonly GrenadeState[],
): OperativeTemplate {
  const grenadier = GRENADIERS[factionId]?.[template.id];
  const weapons = states.flatMap(({ kind }): WeaponProfile[] => {
    const profile = GRENADE_PROFILES[kind];
    if (!profile) return [];
    return [
      {
        ...profile,
        id: `grenade-${kind}`,
        grenade: kind,
        name: GRENADE_NAMES[kind],
        kind: "ranged",
        hit: grenadier?.betterHit ? profile.hit - 1 : profile.hit,
        rules: grenadier?.toxic && kind === "blight" ? [...profile.rules, "Tóxica*"] : [...profile.rules],
      },
    ];
  });
  return weapons.length === 0 ? template : { ...template, weapons: [...template.weapons, ...weapons] };
}
