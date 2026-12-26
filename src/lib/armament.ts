import { optionExtra, weaponNumber, weaponOptionsOf, type ArmedCopy, type WeaponOption } from "../data/weaponOptions";
import type { Squad } from "../data/rosterLimits";
import type { ActionLogEntry, FactionData, OperativeState, OperativeTemplate } from "../types/game";
import type { LogActionInput, OperativeSeedInput } from "./backend";

/** Opción elegida por miniatura, con la clave de `copyKey`. */
export type WeaponChoices = Readonly<Record<string, number>>;

export const copyKey = (templateId: string, copy: number): string => `${templateId}#${copy}`;

/** Las miniaturas de la escuadra en el orden en que se crean los operativos. */
export const squadCopies = (faction: FactionData, squad: Squad, choices: WeaponChoices = {}): Array<ArmedCopy & { key: string }> =>
  faction.operatives.flatMap(({ id }) =>
    Array.from({ length: squad[id] ?? 0 }, (_, copy) => {
      const key = copyKey(id, copy);
      return { key, templateId: id, choice: choices[key] };
    }),
  );

const pickWeapons = (template: OperativeTemplate, numbers: readonly number[]) =>
  template.weapons.filter((weapon) => numbers.includes(weaponNumber(weapon.id)));

/** Nombres de las armas de la opción, sin repetir los perfiles de una misma arma. */
export function optionLabel(factionId: string, template: OperativeTemplate, option: WeaponOption): string {
  const names = pickWeapons(template, option).map((weapon) => weapon.name.replace(/\s*\([^)]*\)$/, ""));
  const extra = optionExtra(factionId, template.id, option);
  return [...new Set(names), ...(extra ? [extra] : [])].join(" + ");
}

export interface ArmamentRecord {
  factionId: string;
  /** Por `sortOrder` del operativo. */
  picks: Record<string, { templateId: string; weapons: number[] }>;
}

/** Registro que guarda las armas elegidas; null si ningún operativo tenía que elegir. */
export function armamentEntry(playerId: string, factionId: string, seeds: readonly OperativeSeedInput[]): LogActionInput | null {
  const picks = Object.fromEntries(
    seeds.flatMap(({ sortOrder, templateId, weapons }) =>
      weapons && sortOrder !== undefined ? [[sortOrder, { templateId, weapons: [...weapons] }]] : [],
    ),
  );
  if (Object.keys(picks).length === 0) return null;
  return { playerId, kind: "system", summary: "Armas del comando elegidas.", payload: { weaponPicks: { factionId, picks } } };
}

const SORCERER = "warpcoven-hechicero";

/** Los tres hechiceros del Warpcoven eran una sola ficha: el arma psíquica guardada dice cuál era cada uno. */
const sorcererOf = (templateId: string, weapons: readonly number[]): string => {
  if (templateId !== SORCERER) return templateId;
  if (weapons.includes(4)) return `${SORCERER}-tempyrion`;
  return weapons.includes(5) || weapons.includes(6) ? `${SORCERER}-fuego` : templateId;
};

/** Operativos guardados con la ficha única: pasan a la del hechicero que dice su registro de armas. */
export function currentTemplates(
  operatives: OperativeState[],
  armament: Readonly<Record<string, ArmamentRecord>>,
): OperativeState[] {
  return operatives.map((op) => {
    const pick = op.templateId === SORCERER ? armament[op.playerId]?.picks[op.sortOrder] : undefined;
    return pick?.templateId.startsWith(SORCERER) ? { ...op, templateId: pick.templateId } : op;
  });
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseArmament(value: unknown): ArmamentRecord | null {
  if (!isObject(value) || typeof value.factionId !== "string" || !isObject(value.picks)) return null;
  const picks: ArmamentRecord["picks"] = {};
  for (const [sortOrder, pick] of Object.entries(value.picks)) {
    if (!isObject(pick) || typeof pick.templateId !== "string" || !Array.isArray(pick.weapons)) continue;
    const weapons = pick.weapons.filter((n): n is number => typeof n === "number");
    picks[sortOrder] = { templateId: sorcererOf(pick.templateId, weapons), weapons };
  }
  return { factionId: value.factionId, picks };
}

/** Manda el último registro de cada jugador. La revancha conserva los operativos y por tanto sus armas. */
export function armamentFromLogs(
  logs: readonly Pick<ActionLogEntry, "playerId" | "payload" | "createdAt">[],
): Record<string, ArmamentRecord> {
  const records: Record<string, ArmamentRecord> = {};
  for (const { playerId, payload } of [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (!playerId || records[playerId]) continue;
    const record = parseArmament(payload.weaponPicks);
    if (record) records[playerId] = record;
  }
  return records;
}

/** La ficha con solo las armas elegidas. Sin registro válido (partidas anteriores) quedan todas. */
export function armedTemplate(
  template: OperativeTemplate,
  factionId: string,
  { templateId, sortOrder }: Pick<OperativeState, "templateId" | "sortOrder">,
  record: ArmamentRecord | undefined,
): OperativeTemplate {
  const pick = record?.factionId === factionId ? record.picks[sortOrder] : undefined;
  if (!pick || pick.templateId !== templateId || template.id !== templateId) return template;
  const isLegal = weaponOptionsOf(factionId, templateId).some(
    (option) => option.length === pick.weapons.length && option.every((weapon) => pick.weapons.includes(weapon)),
  );
  if (!isLegal) return template;
  const weapons = pickWeapons(template, pick.weapons);
  const { baseByWeapon, baseNote, ...sheet } = template;
  if (!baseByWeapon) return { ...template, weapons };
  const { baseOval } = baseByWeapon;
  const isOval = baseByWeapon.weapons.some((weapon) => pick.weapons.includes(weapon));
  return { ...sheet, weapons, ...(isOval ? { baseMm: baseOval[0], baseOval } : {}) };
}
