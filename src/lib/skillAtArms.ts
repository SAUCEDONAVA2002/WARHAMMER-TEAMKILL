import type { ActionLogEntry, OperativeTemplate } from "../types/game";

export type SkillAtArmsId = "light-em-up" | "strike-fast" | "ice-in-your-veins" | "for-cadia";

export const SKILLS_AT_ARMS: ReadonlyArray<{ id: SkillAtArmsId; name: string; englishName: string; text: string }> = [
  {
    id: "light-em-up",
    name: "Fuego a discreción",
    englishName: "Light 'Em Up",
    text: "Las armas a distancia de tus Kasrkin ganan Severo. La app lo aplica sola.",
  },
  {
    id: "strike-fast",
    name: "Golpe rápido",
    englishName: "Strike Fast",
    text: 'Tus Kasrkin suman 1" a su Movimiento cuando se reposicionan.',
  },
  {
    id: "ice-in-your-veins",
    name: "Hielo en las venas",
    englishName: "Ice In Your Veins",
    text: "Cuando un Kasrkin combate o le disparan, el primer dado que le haga 3 o más de daño Normal hace 1 menos. La app lo aplica sola.",
  },
  {
    id: "for-cadia",
    name: "Por Cadia",
    englishName: "For Cadia!",
    text: "Sus armas cuerpo a cuerpo tiran 1 dado más (máximo 4). Cuando un Kasrkin combate, su primer golpe hace 1 de daño más. La app lo aplica sola.",
  },
];

const SKILL_FACTION = "kasrkin";
const RANGED_RULE = "Severo";
const MAX_MELEE_ATK = 4;

export const hasSkillAtArms = (factionId: string | undefined): boolean => factionId === SKILL_FACTION;

export const skillAtArmsById = (id: unknown) => SKILLS_AT_ARMS.find((skill) => skill.id === id) ?? null;

/** Es un gambito de estrategia: lleva los campos de un ardid para reabrir la vuelta de pases. */
export const skillEntry = (playerId: string, round: number, playerName: string, id: SkillAtArmsId) => ({
  playerId,
  kind: "action" as const,
  summary: `${playerName} elige la habilidad con armas ${skillAtArmsById(id)?.name ?? id}.`,
  payload: { skillAtArms: id, ployRound: round, ployKind: "strategy" },
});

/** Habilidad de cada jugador en esta ronda. Manda la primera elección y una revancha borra las anteriores. */
export function skillsInRound(
  logs: readonly Pick<ActionLogEntry, "playerId" | "payload" | "createdAt">[],
  round: number,
): Record<string, SkillAtArmsId> {
  const chosen: Record<string, SkillAtArmsId> = {};
  for (const { playerId, payload } of [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if ("skipVs" in payload) break;
    const skill = skillAtArmsById(payload.skillAtArms);
    if (playerId && skill && payload.ployRound === round) chosen[playerId] = skill.id;
  }
  return chosen;
}

export function withSkillAtArms(template: OperativeTemplate, skill: SkillAtArmsId | null): OperativeTemplate {
  if (skill === "light-em-up") {
    return {
      ...template,
      weapons: template.weapons.map((weapon) =>
        weapon.kind === "ranged" ? { ...weapon, rules: [...weapon.rules, RANGED_RULE] } : weapon,
      ),
    };
  }
  if (skill === "for-cadia") {
    return {
      ...template,
      weapons: template.weapons.map((weapon) =>
        weapon.kind === "melee" && weapon.atk < MAX_MELEE_ATK ? { ...weapon, atk: weapon.atk + 1 } : weapon,
      ),
    };
  }
  return template;
}
