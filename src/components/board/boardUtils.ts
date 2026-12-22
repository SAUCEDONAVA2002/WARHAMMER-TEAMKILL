import { getRemainingWounds, isIncapacitated, isWounded } from "../../lib/kt24Rules";
import type {
  FactionData,
  OperativeState,
  OperativeTemplate,
  PlayerRecord,
} from "../../types/game";

export const MAX_VP_TOTAL = 21;
export const LAST_ROUND = 4;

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

export function teamOf(player: PlayerRecord): "A" | "B" {
  return player.teamGroup ?? (player.teamSlot <= 2 ? "A" : "B");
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
