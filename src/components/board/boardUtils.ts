import { getRemainingWounds, isIncapacitated, isWounded } from "../../lib/kt24Rules";
import type {
  FactionData,
  OperativeState,
  OperativeTemplate,
  PlayerRecord,
  TeamFormat,
} from "../../types/game";

export const MAX_VP_TOTAL = 21;
export { LAST_ROUND } from "../../lib/gameModes";

export type BoardTab = "command" | "rivals" | "combat" | "rules" | "more";
export const TAB_ORDER: readonly BoardTab[] = ["command", "rivals", "combat", "rules", "more"];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Los agentes llegan como «Sargento Vigía (Kael Vorian)». */
export function splitAgentName(raw: string): { name: string; alias: string | null } {
  const match = raw.trim().match(/^(.+?)\s*\(([^()]+)\)$/);
  return match?.[1] && match[2] ? { name: match[1], alias: match[2] } : { name: raw.trim(), alias: null };
}

export function resolvePortrait(op: OperativeState, template: OperativeTemplate): string | null {
  const own = op.portraitUrl?.trim() ?? "";
  const generic = !own || own.includes("/factions/") || own.includes("reglas-breves");
  const chosen = generic ? (template.portraitUrl?.trim() ?? "") : own;
  return chosen && !chosen.includes("reglas-breves") ? chosen : null;
}

function fallbackTemplate(op: OperativeState): OperativeTemplate {
  return {
    id: op.templateId,
    name: op.customName,
    codename: op.customName,
    role: op.role,
    apl: op.baseApl,
    mov: 6,
    save: 3,
    wounds: op.maxWounds,
    baseMm: 32,
    portraitUrl: op.portraitUrl,
    weapons: [],
    rules: [],
    keywords: [op.role],
  };
}

export function resolveTemplate(op: OperativeState, faction?: FactionData): OperativeTemplate {
  return (
    faction?.operatives.find((tpl) => tpl.id === op.templateId) ??
    faction?.operatives[0] ??
    fallbackTemplate(op)
  );
}

export function isStanding(op: OperativeState): boolean {
  return !isIncapacitated(op.maxWounds, op.damage);
}

export function isHurt(op: OperativeState): boolean {
  return isStanding(op) && isWounded(op.maxWounds, op.damage);
}

export interface SquadHealth {
  left: number;
  max: number;
  standing: number;
  total: number;
  pending: number;
}

export function squadHealth(ops: OperativeState[]): SquadHealth {
  return ops.reduce<SquadHealth>(
    (acc, op) => ({
      left: acc.left + getRemainingWounds(op.maxWounds, op.damage),
      max: acc.max + op.maxWounds,
      standing: acc.standing + (isStanding(op) ? 1 : 0),
      total: acc.total + 1,
      pending: acc.pending + (isStanding(op) && !op.activated ? 1 : 0),
    }),
    { left: 0, max: 0, standing: 0, total: 0, pending: 0 },
  );
}

/** Agentes en pie sin activar de cada jugador, para avisar antes de cerrar la ronda. Null si no queda ninguno. */
export function pendingText(players: PlayerRecord[], operatives: OperativeState[], viewerId: string): string | null {
  const parts = players.flatMap((player) => {
    const { pending } = squadHealth(operatives.filter((op) => op.playerId === player.id));
    if (pending === 0) return [];
    return `${pending} ${pending === 1 ? "agente" : "agentes"} de ${player.id === viewerId ? "tu comando" : player.displayName}`;
  });
  return parts.length > 0 ? `Sin activar: ${new Intl.ListFormat("es").format(parts)}.` : null;
}

export function teamOf(player: PlayerRecord): "A" | "B" {
  return player.teamGroup ?? (player.teamSlot <= 2 ? "A" : "B");
}

/** En 2 contra 2 los turnos alternan entre equipos. */
export function turnOrder(players: PlayerRecord[], format: TeamFormat): PlayerRecord[] {
  if (format !== "2v2") return players;
  const teams = (["A", "B"] as const).map((team) => players.filter((p) => teamOf(p) === team));
  return players
    .flatMap((_, i) => teams.map((members) => members[i]))
    .filter((p): p is PlayerRecord => p !== undefined);
}

/** El siguiente con agentes por jugar; null si solo le quedan a quien tiene el turno. */
export function nextToPlay(
  order: PlayerRecord[],
  activePlayerId: string | null,
  operatives: OperativeState[],
): PlayerRecord | null {
  const from = order.findIndex((p) => p.id === activePlayerId);
  const following = [...order.slice(from + 1), ...order.slice(0, Math.max(0, from))];
  return (
    following.find((p) => operatives.some((op) => op.playerId === p.id && isStanding(op) && !op.activated)) ?? null
  );
}

export type AgentAction =
  | { kind: "down" }
  | { kind: "play" }
  | { kind: "played" }
  | { kind: "react" }
  | { kind: "reacted" }
  | { kind: "no-react" };

export function resolveAgentAction(
  op: OperativeState,
  reactionMode: boolean,
  canReact: boolean,
): AgentAction {
  if (!isStanding(op)) return { kind: "down" };
  if (!op.activated) return { kind: "play" };
  if (!reactionMode) return { kind: "played" };
  if (op.reacted) return { kind: "reacted" };
  return { kind: canReact ? "react" : "no-react" };
}

/** Sin red, fetch lanza un TypeError con texto del navegador en inglés. */
export function actionErrorText(err: unknown, fallback: string): string {
  return err instanceof Error && !(err instanceof TypeError) ? err.message : fallback;
}
