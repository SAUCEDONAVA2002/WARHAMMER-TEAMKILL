import { FALL_RULES, type FallRule } from "../data/fallRules";
import type { OperativeState, PlayerRecord } from "../types/game";
import { isIncapacitated } from "./kt24Rules";
import { isUndying, tokensOn } from "./tokens";

const MAX_GRADE = 5;

/** Agentes que el rival ignora para la operación de bajas, caídos o en pie. */
const IGNORED_FOR_KILL_OP: ReadonlySet<string> = new Set([
  "canoptek-warrior",
  "gellerpox-cursemite",
  "gellerpox-sludge-grub",
  "inquisitorial-tome-skull",
  "spectre-squad-vox-relay-beacon",
  "wrecka-krew-garrapato-bomba",
  "xv26-stealth-battlesuits-gun-drone",
  "xv26-stealth-battlesuits-marker-drone",
]);

export interface KillTally {
  /** Enemigos caídos que cuentan. */
  down: number;
  /** Enemigos que cuentan desde el inicio. */
  total: number;
  grade: number;
  /** Bajas necesarias para el siguiente punto, o null con el grado al máximo. */
  nextAt: number | null;
  /** Punto extra al terminar con el grado más alto. */
  bonus: number;
}

export function killThresholds(enemies: number): number[] {
  // La tabla oficial (5 a 14 enemigos) es este redondeo, salvo la fila del 6.
  if (enemies === 6) return [1, 2, 3, 5, 6];
  return Array.from({ length: MAX_GRADE }, (_, i) => Math.max(1, Math.round((enemies * (i + 1)) / MAX_GRADE)));
}

function tallyOf(enemies: OperativeState[]): KillTally {
  const counted = enemies.filter((op) => !IGNORED_FOR_KILL_OP.has(op.templateId));
  // Para el rival cuenta como baja desde que gana la ficha que lo mantiene en juego.
  const down = counted.filter((op) => isIncapacitated(op.maxWounds, op.damage) || isUndying(op)).length;
  const thresholds = counted.length > 0 ? killThresholds(counted.length) : [];
  return {
    down,
    total: counted.length,
    grade: thresholds.filter((needed) => down >= needed).length,
    nextAt: thresholds.find((needed) => down < needed) ?? null,
    bonus: 0,
  };
}

const NO_KILLS: KillTally = { down: 0, total: 0, grade: 0, nextAt: null, bonus: 0 };

/** En 2 contra 2 las bajas se apuntan una sola vez por equipo, a su primer jugador. */
export function killTallies(
  players: PlayerRecord[],
  operatives: OperativeState[],
  options: { sideOf: (player: PlayerRecord) => string; finished: boolean },
): Record<string, KillTally> {
  const { sideOf, finished } = options;
  const fighting = players.filter((p) => !p.isSpectator).sort((a, b) => a.teamSlot - b.teamSlot);
  const sideByPlayer = new Map(fighting.map((p) => [p.id, sideOf(p)]));
  const sides = [...new Set(sideByPlayer.values())];
  const bySide = new Map(
    sides.map((side) => [
      side,
      tallyOf(
        operatives.filter((op) => {
          const owner = sideByPlayer.get(op.playerId);
          return owner !== undefined && owner !== side;
        }),
      ),
    ]),
  );
  const gradeOf = (side: string) => bySide.get(side)?.grade ?? 0;
  const leads = (side: string) =>
    sides.length > 1 && sides.every((other) => other === side || gradeOf(side) > gradeOf(other));

  const scored = new Set<string>();
  return Object.fromEntries(
    fighting.map((player) => {
      const side = sideOf(player);
      const tally = bySide.get(side) ?? NO_KILLS;
      if (scored.has(side)) return [player.id, NO_KILLS];
      scored.add(side);
      return [player.id, { ...tally, bonus: finished && leads(side) ? 1 : 0 }];
    }),
  );
}

export function withKillOp(player: PlayerRecord, tally: KillTally | undefined): PlayerRecord {
  if (!tally) return player;
  const killOp = tally.grade + tally.bonus;
  if (killOp === player.vpBreakdown.killOp) return player;
  return {
    ...player,
    victoryPoints: Math.max(0, player.victoryPoints - player.vpBreakdown.killOp) + killOp,
    vpBreakdown: { ...player.vpBreakdown, killOp },
  };
}

export function fallRulesFor(
  viewer: PlayerRecord,
  fallen: { op: OperativeState; side: "own" | "enemy"; before?: OperativeState },
  squad: OperativeState[],
): FallRule[] {
  return FALL_RULES.filter(
    (rule) =>
      rule.factionId === viewer.factionId &&
      rule.fallen === fallen.side &&
      (!rule.token || tokensOn(fallen.op, rule.token, viewer.id) > 0) &&
      !fallen.before?.tokens?.some(({ id }) => id === rule.unlessHad) &&
      (!rule.onlyFor || rule.onlyFor.includes(fallen.op.templateId)) &&
      (!rule.needs ||
        squad.some((op) => op.templateId === rule.needs && !isIncapacitated(op.maxWounds, op.damage))),
  );
}
