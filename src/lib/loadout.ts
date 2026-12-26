import { GRENADE_SPLITS } from "../data/grenades";
import { FACTION_LOADOUTS, MAX_EQUIPMENT, MAX_UPGRADES, UNIVERSAL_EQUIPMENT, type LoadoutOption } from "../data/loadouts";
import type { ActionLogEntry, OperativeTemplate, PlayerRecord } from "../types/game";
import { sinceRematch } from "./strategyPhase";

export interface Loadout {
  /** Opción tomada en cada elección obligatoria de la facción y reparto de cada equipo de granadas. */
  choices: Record<string, string>;
  equipment: string[];
  /** Mejoras de ficha elegidas. Sin el campo (partidas anteriores o selección cerrada sin confirmar) quedan todas. */
  upgrades?: string[];
}

export interface LoadoutRecord {
  /** Jugadores que ya confirmaron en esta partida. */
  confirmed: string[];
  /** Null mientras falte alguien: lo que eligió cada uno no se ve hasta que todos confirman. */
  revealed: Record<string, Loadout> | null;
}

type LoadoutLog = Pick<ActionLogEntry, "playerId" | "payload" | "createdAt">;
type Chooser = Pick<PlayerRecord, "id" | "factionId" | "isSpectator">;

export const loadoutChoosers = <T extends Chooser>(players: readonly T[]): T[] =>
  players.filter((player) => !player.isSpectator);

export const equipmentFor = (factionId: string): readonly LoadoutOption[] => [
  ...(FACTION_LOADOUTS[factionId]?.equipment ?? []),
  ...UNIVERSAL_EQUIPMENT,
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Deja solo opciones que existen, cada una una vez y sin pasar del máximo. */
function parseLoadout(factionId: string, value: unknown): Loadout | null {
  if (!isRecord(value) || !Array.isArray(value.equipment) || !isRecord(value.choices)) return null;
  const taken = new Set<unknown>(value.equipment);
  const { choices } = value;
  const equipment = equipmentFor(factionId)
    .filter(({ id }) => taken.has(id))
    .slice(0, MAX_EQUIPMENT)
    .map(({ id }) => id);
  const asked = [
    ...(FACTION_LOADOUTS[factionId]?.choices ?? []),
    ...equipment.flatMap((id) => (GRENADE_SPLITS[id] ? [{ id, options: GRENADE_SPLITS[id] }] : [])),
  ];
  const groups = FACTION_LOADOUTS[factionId]?.upgrades;
  const picked = Array.isArray(value.upgrades) ? new Set<unknown>(value.upgrades) : null;
  const upgrades =
    groups && picked
      ? groups.flatMap(({ options }) => options.filter(({ id }) => picked.has(id)).slice(0, MAX_UPGRADES).map(({ id }) => id))
      : null;
  return {
    ...(upgrades ? { upgrades } : {}),
    choices: Object.fromEntries(
      asked.flatMap(({ id, options }) => {
        const option = options.find((item) => item.id === choices[id]);
        return option ? [[id, option.id]] : [];
      }),
    ),
    equipment,
  };
}

/** Cuenta la primera confirmación de cada jugador. Elegir zona de despliegue también cierra la selección. */
export function loadoutsFromLogs(logs: readonly LoadoutLog[], players: readonly Chooser[]): LoadoutRecord {
  const choosers = new Map(loadoutChoosers(players).map((player) => [player.id, player]));
  const chosen: Record<string, Loadout> = {};
  let closed = false;
  for (const { playerId, payload } of sinceRematch(logs).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    if (payload.loadoutDone === true || "dropZones" in payload) closed = true;
    if (closed) break;
    const chooser = playerId ? choosers.get(playerId) : undefined;
    if (!chooser || chosen[chooser.id]) continue;
    const loadout = parseLoadout(chooser.factionId, payload.loadout);
    if (loadout) chosen[chooser.id] = loadout;
  }
  const confirmed = Object.keys(chosen);
  return { confirmed, revealed: closed || confirmed.length === choosers.size ? chosen : null };
}

/** Quita del registro lo elegido mientras siga en secreto. */
export const hideLoadouts = (logs: ActionLogEntry[], { revealed }: LoadoutRecord): ActionLogEntry[] =>
  revealed ? logs : logs.map((log) => ("loadout" in log.payload ? { ...log, payload: {} } : log));

export const isLoadoutComplete = (factionId: string, { choices, equipment }: Loadout): boolean =>
  (FACTION_LOADOUTS[factionId]?.choices ?? []).every(({ id }) => choices[id] !== undefined) &&
  equipment.every((id) => !GRENADE_SPLITS[id] || choices[id] !== undefined);

/** Lo elegido, con sus textos, en el orden de la ficha. */
export function describeLoadout(factionId: string, loadout: Loadout) {
  const faction = new Set(FACTION_LOADOUTS[factionId]?.equipment);
  return {
    choices: [
      ...(FACTION_LOADOUTS[factionId]?.choices ?? []).flatMap(({ id, title, options }) => {
        const option = options.find((item) => item.id === loadout.choices[id]);
        return option ? [{ title, option }] : [];
      }),
      ...(FACTION_LOADOUTS[factionId]?.upgrades ?? []).flatMap(({ title, options }) =>
        options.filter(({ id }) => loadout.upgrades?.includes(id)).map((option) => ({ title, option })),
      ),
    ],
    equipment: equipmentFor(factionId)
      .filter(({ id }) => loadout.equipment.includes(id))
      .map((option) => {
        const split = GRENADE_SPLITS[option.id]?.find((item) => item.id === loadout.choices[option.id]);
        return {
          option: split ? { ...option, name: `${option.name} (${split.name})` } : option,
          isUniversal: !faction.has(option),
        };
      }),
  };
}

/** La ficha sin las mejoras que no se eligieron. */
export function withUpgrades(template: OperativeTemplate, factionId: string, loadout: Loadout | null): OperativeTemplate {
  const group = FACTION_LOADOUTS[factionId]?.upgrades?.find(({ templateId }) => templateId === template.id);
  const chosen = loadout?.upgrades;
  if (!group || !chosen) return template;
  const dropped = new Set(group.options.filter(({ id }) => !chosen.includes(id)).map(({ name }) => name));
  return {
    ...template,
    rules: template.rules.filter(({ name }) => !dropped.has(name)),
    weapons: template.weapons.filter(({ name }) => !dropped.has(name)),
  };
}

export const loadoutEntry = (player: Pick<PlayerRecord, "id" | "displayName">, loadout: Loadout) => ({
  playerId: player.id,
  kind: "action" as const,
  summary: `${player.displayName} confirma su equipo.`,
  payload: { loadout },
});

export const loadoutDoneEntry = (actorId: string) => ({
  playerId: actorId,
  kind: "action" as const,
  summary: "Selección de equipo cerrada.",
  payload: { loadoutDone: true },
});
