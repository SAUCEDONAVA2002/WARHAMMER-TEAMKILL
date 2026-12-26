import type {
  CombatRollState,
  DiceDieResult,
  OperativeState,
  OperativeTemplate,
} from "../types/game";
import { aplChange, tokenStats } from "./tokens";

export interface EffectiveOperativeStats {
  mov: number;
  hitModifier: number;
  apl: number;
  save: number;
  maxWounds: number;
  remainingWounds: number;
  wounded: boolean;
  incapacitated: boolean;
}

export interface ParsedWeaponRules {
  lethal: number;
  piercing: number;
  piercingCrits: number;
  saturate: boolean;
  hot: boolean;
  devastating: number;
  /** Pulgadas a las que Devastadora también alcanza a otros agentes; 0 si solo hiere al blanco. */
  devastatingRange: number;
  shock: boolean;
  shield: boolean;
  rending: boolean;
  punishing: boolean;
  accurate: number;
  balanced: boolean;
  ceaseless: boolean;
  relentless: boolean;
  severe: boolean;
  stun: boolean;
  brutal: boolean;
  silent: boolean;
  heavy: boolean;
  seek: "full" | "light" | null;
  limited: number;
  psychic: boolean;
  blast: number;
  torrent: number;
  /** Tope de blancos de la Ráfaga gemela; null si no lo tiene. */
  torrentTargets: number | null;
  range: number | null;
}

export type RetentionRule = "severe" | "rending" | "punishing";

export interface ShotResolution {
  attackDice: DiceDieResult[];
  devastatingDamage: number;
  strikeDamage: number;
  resolvedDamage: number;
  hasCriticalBanner: CombatRollState["hasCriticalBanner"];
}

export function getRemainingWounds(maxWounds: number, damage: number): number {
  return Math.max(0, maxWounds - damage);
}

/**
 * Official KT24 Wounded rule: an operative is Wounded strictly when
 * remaining wounds are less than half of max wounds (and still > 0).
 */
export function isWounded(maxWounds: number, damage: number): boolean {
  const remaining = getRemainingWounds(maxWounds, damage);
  return remaining > 0 && remaining * 2 < maxWounds;
}

export function becomesWounded(maxWounds: number, damageBefore: number, damageAfter: number): boolean {
  return !isWounded(maxWounds, damageBefore) && isWounded(maxWounds, damageAfter);
}

export function isIncapacitated(maxWounds: number, damage: number): boolean {
  return maxWounds - damage <= 0;
}

export function getEffectiveHit(baseHit: number, wounded: boolean): number {
  return Math.min(6, Math.max(2, baseHit + (wounded ? 1 : 0)));
}

export function getEffectiveStats(
  template: OperativeTemplate,
  state: OperativeState,
): EffectiveOperativeStats {
  const maxWounds = state.maxWounds > 0 ? state.maxWounds : template.wounds;
  const remainingWounds = getRemainingWounds(maxWounds, state.damage);
  const wounded = isWounded(maxWounds, state.damage);
  const incapacitated = isIncapacitated(maxWounds, state.damage);
  const tokens = tokenStats(state);
  const lost = ((wounded && !tokens.sureFooted) || tokens.slowed ? 2 : 0) - tokens.mov;
  const mov = lost > 0 ? Math.max(2, template.mov - lost) : template.mov - lost;
  const hitModifier = wounded || tokens.worsened ? 1 : 0;
  const apl = Math.min(4, Math.max(1, state.baseApl + aplChange(state)));

  return {
    mov,
    hitModifier,
    apl,
    save: tokens.save ?? template.save,
    maxWounds,
    remainingWounds,
    wounded,
    incapacitated,
  };
}

/**
 * Official KT24 Counteract eligibility:
 * 1) All of the player's standing operatives have activated === true.
 * 2) At least one rival has a standing operative with activated === false.
 * 3) The candidate operative is standing, on Engage ("engage"), and has reacted === false.
 */
export function canCounteract(
  myOperatives: OperativeState[],
  rivalOperatives: OperativeState[],
  operative: OperativeState,
  anyOrder = false,
): boolean {
  if (isIncapacitated(operative.maxWounds, operative.damage)) return false;
  if (operative.orderState !== "engage" && !anyOrder) return false;
  if (operative.reacted) return false;
  if (!operative.activated) return false;

  const standingMine = myOperatives.filter(
    (op) => !isIncapacitated(op.maxWounds, op.damage),
  );
  if (standingMine.length === 0) return false;
  if (!standingMine.every((op) => op.activated)) return false;

  return rivalOperatives.some(
    (op) => !isIncapacitated(op.maxWounds, op.damage) && !op.activated,
  );
}

function normalizeRuleToken(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[*]/g, "")
    .trim();
}

function extractTrailingInt(text: string, fallback: number): number {
  const match = text.match(/(\d+)/);
  if (!match) return fallback;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseWeaponRules(rules: string[]): ParsedWeaponRules {
  const parsed: ParsedWeaponRules = {
    lethal: 6,
    piercing: 0,
    piercingCrits: 0,
    saturate: false,
    hot: false,
    devastating: 0,
    devastatingRange: 0,
    shock: false,
    shield: false,
    rending: false,
    punishing: false,
    accurate: 0,
    balanced: false,
    ceaseless: false,
    relentless: false,
    severe: false,
    stun: false,
    brutal: false,
    silent: false,
    heavy: false,
    seek: null,
    limited: 0,
    psychic: false,
    blast: 0,
    torrent: 0,
    torrentTargets: null,
    range: null,
  };

  const tokens = rules
    .flatMap((entry) => entry.split(/[;,]/))
    .map(normalizeRuleToken)
    .filter((t) => t.length > 0);

  for (const token of tokens) {
    if (/^(?:letal|lethal)\b/.test(token)) {
      const val = extractTrailingInt(token, 5);
      parsed.lethal = Math.min(parsed.lethal, Math.min(6, Math.max(2, val)));
      continue;
    }

    if (
      /^(?:penetracion\s+(?:de\s+)?crit(?:ic[oa]s?)?|crit(?:ic[oa]s?)?\s+(?:de\s+)?penetracion|piercing\s+crits?)\b/.test(
        token,
      )
    ) {
      parsed.piercingCrits = Math.max(
        parsed.piercingCrits,
        extractTrailingInt(token, 1),
      );
      continue;
    }

    if (/^(?:penetracion|piercing|ap)(?:\b|\d)/.test(token)) {
      parsed.piercing = Math.max(parsed.piercing, extractTrailingInt(token, 1));
      continue;
    }

    if (/^(?:saturar|saturacion|saturate)\b/.test(token)) {
      parsed.saturate = true;
      continue;
    }

    if (/^(?:sobrecalentamiento|caliente|hot)\b/.test(token)) {
      parsed.hot = true;
      continue;
    }

    const devastating = token.match(/^(?:(\d+)\s*["”″]\s*)?(?:devastador(?:a|es|as)?|devastating)\b(.*)$/);
    if (devastating) {
      parsed.devastating = Math.max(parsed.devastating, extractTrailingInt(devastating[2], 1));
      parsed.devastatingRange = Math.max(parsed.devastatingRange, extractTrailingInt(devastating[1] ?? "", 0));
      continue;
    }

    if (/^(?:choque|shock)\b/.test(token)) {
      parsed.shock = true;
      continue;
    }

    if (/^(?:escudo(?:\s+de\s+tormenta)?|storm\s+shield|shield)\b/.test(token)) {
      parsed.shield = true;
      continue;
    }

    if (/^(?:desgarrador(?:a)?|rending)\b/.test(token)) {
      parsed.rending = true;
      continue;
    }

    if (/^(?:castigador(?:a)?|punishing)\b/.test(token)) {
      parsed.punishing = true;
      continue;
    }

    if (/^(?:certer[oa]|precis[oa]|precision|accurate)\b/.test(token)) {
      parsed.accurate = parsed.accurate > 0 ? 2 : extractTrailingInt(token, 1);
      continue;
    }

    if (/^(?:equilibrad[oa]|balanced)\b/.test(token)) {
      parsed.balanced = true;
      continue;
    }

    if (/^(?:incesante|ceaseless)\b/.test(token)) {
      parsed.ceaseless = true;
      continue;
    }

    if (/^(?:implacable|relentless)\b/.test(token)) {
      parsed.relentless = true;
      continue;
    }

    if (/^(?:sever[oa]|severe)\b/.test(token)) {
      parsed.severe = true;
      continue;
    }

    if (/^(?:aturdidor(?:a)?|aturdir|stun)\b/.test(token)) {
      parsed.stun = true;
      continue;
    }

    if (/^brutal\b/.test(token)) {
      parsed.brutal = true;
      continue;
    }

    if (/^(?:silencios[oa]|silent)\b/.test(token)) {
      parsed.silent = true;
      continue;
    }

    if (/^(?:pesad[oa]|heavy)\b/.test(token)) {
      parsed.heavy = true;
      continue;
    }

    if (/^(?:buscar|seek)\b/.test(token)) {
      if (!/liger[oa]|light/.test(token)) parsed.seek = "full";
      else parsed.seek ??= "light";
      continue;
    }

    if (/^(?:limitad[oa]|limited)\b/.test(token)) {
      parsed.limited = extractTrailingInt(token, 1);
      continue;
    }

    if (/^(?:psiquic[oa]|psychic)\b/.test(token)) {
      parsed.psychic = true;
      continue;
    }

    if (/^(?:area|explosion|blast)\b/.test(token)) {
      parsed.blast = Math.max(parsed.blast, extractTrailingInt(token, 2));
      continue;
    }

    if (/^(?:torrente|rafaga|torrent)\b/.test(token)) {
      parsed.torrent = Math.max(parsed.torrent, extractTrailingInt(token, 1));
      if (/gemel[oa]|twin/.test(token)) parsed.torrentTargets = 2;
      continue;
    }

    if (/^(?:alcance|rango|range)\b/.test(token)) {
      const val = extractTrailingInt(token, 0);
      if (val > 0) {
        parsed.range = val;
      }
    }
  }

  return parsed;
}

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(seedInt: number): () => number {
  let state = seedInt >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRollD6(seed: string, count: number): number[] {
  if (count <= 0) return [];
  const seedFactory = xmur3(seed || "kt24-seed");
  const rand = mulberry32(seedFactory());
  const rolls: number[] = [];
  for (let i = 0; i < count; i += 1) {
    rolls.push(Math.floor(rand() * 6) + 1);
  }
  return rolls;
}

export function createSeed(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Resultado suelto de un dado, antes de retenerlo. El 6 es crítico siempre; el 1 falla siempre. */
export function readDie(value: number, hit: number, crit: number, obscured = false): Pick<DiceDieResult, "isSuccess" | "isCrit"> {
  const isCrit = value === 6 || (value !== 1 && value >= crit);
  return { isSuccess: isCrit || (value !== 1 && value >= hit), isCrit: isCrit && !obscured };
}

export function rollAttackPool(options: {
  idPrefix: string;
  seed: string;
  atk: number;
  hit: number;
  crit: number;
  accurate: number;
  obscured?: boolean;
}): DiceDieResult[] {
  const { idPrefix, seed, hit, crit, obscured } = options;
  const atk = Math.max(1, options.atk);
  const accurate = Math.min(atk, options.accurate);
  const kept: DiceDieResult[] = Array.from({ length: accurate }, (_, i) => ({
    id: `${idPrefix}-${i}`,
    value: hit,
    isSuccess: true,
    isCrit: false,
    cancelledBy: null,
    autoRetained: true,
  }));
  const rolled: DiceDieResult[] = seededRollD6(seed, atk - accurate).map((value, i) => ({
    id: `${idPrefix}-${accurate + i}`,
    value,
    ...readDie(value, hit, crit, obscured),
    cancelledBy: null,
  }));
  return [...kept, ...rolled];
}

/**
 * Cierra la tirada de ataque. Oscurecido manda sobre cualquier otra regla: los críticos cuentan como
 * éxitos normales y se descarta uno. Sin estarlo, `discards` quita uno al final, normal si lo hay. El crítico que da Severo no activa Desgarradora ni Castigadora.
 */
export function retainAttack(
  dice: DiceDieResult[],
  parsed: ParsedWeaponRules,
  obscured: boolean,
  discards = obscured,
): DiceDieResult[] {
  if (!obscured) {
    const kept = keepAttack(dice, parsed);
    const discarded = discards && (kept.find((die) => die.isSuccess && !die.isCrit) ?? kept.find((die) => die.isCrit));
    if (discarded) discarded.cancelledBy = "obscured";
    return kept;
  }
  const kept = dice.map((die) => ({ ...die }));
  const discarded = discards && kept.find((die) => die.isSuccess && !die.isCrit && !die.cancelledBy);
  if (discarded) discarded.cancelledBy = "obscured";
  return kept;
}

function keepAttack(dice: DiceDieResult[], parsed: ParsedWeaponRules): DiceDieResult[] {
  const kept = dice.map((die) => ({ ...die }));
  const normal = () => kept.find((die) => die.isSuccess && !die.isCrit && !die.cancelledBy);
  const upgrade = (rule: RetentionRule) => {
    const die = normal();
    if (die) Object.assign(die, { isCrit: true, retainedBy: rule });
  };
  if (!kept.some((die) => die.isCrit)) {
    if (parsed.severe) upgrade("severe");
    return kept;
  }
  if (parsed.punishing) {
    const fail = kept.find((die) => !die.isSuccess && !die.settled);
    if (fail) Object.assign(fail, { isSuccess: true, retainedBy: "punishing" });
  }
  if (parsed.rending) upgrade("rending");
  return kept;
}

export const retainedCrits = (dice: DiceDieResult[]): number =>
  dice.filter((die) => die.isCrit && die.cancelledBy !== "obscured").length;

/** Dados de defensa que quedan tras Penetración, contando el que la cobertura guarda. */
export function defenseCount(parsed: ParsedWeaponRules, hasCrit: boolean, stormShield: boolean): number {
  const piercing = Math.max(parsed.piercing, hasCrit ? parsed.piercingCrits : 0);
  return Math.max(0, 3 - Math.max(0, piercing - (stormShield ? 1 : 0)));
}

/** Contra Vantage el defensor guarda su cobertura como un crítico, o guarda una más. */
export type VantageCover = "crit" | "extra";

/** Lo que guarda la cobertura: uno normal, o la mejora. "both", un crítico y un normal; "crits", dos críticos. */
export type CoverGuard = VantageCover | "both" | "crits";

const GUARD_CRITS: Record<CoverGuard | "plain", boolean[]> = {
  plain: [false],
  crit: [true],
  extra: [false, false],
  both: [true, false],
  crits: [true, true],
};

/** Los dados de defensa que no se tiran: los de cobertura y el que da otra regla, sin pasar de los que hay. */
export function keptDefense(
  options: { save: number; inCover: boolean; saturate: boolean; improved?: CoverGuard; kept?: "normal" | "crit" },
  count: number,
): DiceDieResult[] {
  const { save, inCover, saturate, improved, kept } = options;
  const crits = [...(inCover && !saturate ? GUARD_CRITS[improved ?? "plain"] : []), ...(kept ? [kept === "crit"] : [])];
  return crits
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, count)
    .map((isCrit, i) => ({
      id: `def-${i}`,
      value: isCrit ? 6 : save,
      isSuccess: true,
      isCrit,
      cancelledBy: null,
      autoRetained: true,
    }));
}

export function rollDefensePool(options: {
  seed: string;
  attackDice: DiceDieResult[];
  parsed: ParsedWeaponRules;
  save: number;
  inCover: boolean;
  stormShield: boolean;
  improved?: CoverGuard;
  kept?: "normal" | "crit";
  critSave?: number;
}): DiceDieResult[] {
  const { seed, attackDice, parsed, save, stormShield, critSave = 6 } = options;
  const count = defenseCount(parsed, retainedCrits(attackDice) > 0, stormShield);
  const cover = keptDefense({ ...options, saturate: parsed.saturate }, count);
  const rolled: DiceDieResult[] = seededRollD6(seed, count - cover.length).map((value, i) => ({
    id: `def-${cover.length + i}`,
    value,
    ...readDie(value, save, critSave),
    cancelledBy: null,
  }));
  return [...cover, ...rolled];
}

/** Dado aparte: si sale menos que el Impacto del arma, quien la usa sufre el doble de lo que salió. */
export function rollHot(seed: string, hit: number): NonNullable<CombatRollState["hotRoll"]> {
  const [dieValue] = seededRollD6(seed, 1);
  const triggered = dieValue < hit;
  return { triggered, dieValue, selfDamage: triggered ? dieValue * 2 : 0, threshold: hit };
}

interface CancellationPlan {
  damagePrevented: number;
  uncancelledCrits: number;
  diceUsed: number;
  assignments: Array<{ attackIndex: number; defenseIndices: number[] }>;
}

function solveOptimalDefenseCancellation(
  attackDice: DiceDieResult[],
  defenseDice: DiceDieResult[],
  dmgNormal: number,
  dmgCrit: number,
): CancellationPlan {
  const activeAtkIndices = attackDice
    .map((d, idx) => (d.isSuccess ? idx : -1))
    .filter((idx) => idx >= 0);

  const atkCritIndices = activeAtkIndices.filter((i) => attackDice[i].isCrit);
  const atkNormIndices = activeAtkIndices.filter((i) => !attackDice[i].isCrit);

  const defCritIndices = defenseDice
    .map((d, idx) => (d.isSuccess && d.isCrit ? idx : -1))
    .filter((idx) => idx >= 0);
  const defNormIndices = defenseDice
    .map((d, idx) => (d.isSuccess && !d.isCrit ? idx : -1))
    .filter((idx) => idx >= 0);

  let best: CancellationPlan = {
    damagePrevented: -1,
    uncancelledCrits: atkCritIndices.length,
    diceUsed: Number.MAX_SAFE_INTEGER,
    assignments: [],
  };

  function isBetter(candidate: CancellationPlan, current: CancellationPlan): boolean {
    if (candidate.damagePrevented !== current.damagePrevented) {
      return candidate.damagePrevented > current.damagePrevented;
    }
    if (candidate.uncancelledCrits !== current.uncancelledCrits) {
      return candidate.uncancelledCrits < current.uncancelledCrits;
    }
    return candidate.diceUsed < current.diceUsed;
  }

  function search(
    dcPos: number,
    dnPos: number,
    acPos: number,
    anPos: number,
    prevented: number,
    used: number,
    acc: Array<{ attackIndex: number; defenseIndices: number[] }>,
  ): void {
    const remainingAtkCrits = atkCritIndices.length - acPos;
    const remainingAtkNorms = atkNormIndices.length - anPos;
    const hasDefCrit = dcPos < defCritIndices.length;
    const remainingDefNorms = defNormIndices.length - dnPos;

    // Base check: evaluate current partial plan
    const snapshot: CancellationPlan = {
      damagePrevented: prevented,
      uncancelledCrits: remainingAtkCrits,
      diceUsed: used,
      assignments: [...acc],
    };
    if (isBetter(snapshot, best)) {
      best = snapshot;
    }

    if ((remainingAtkCrits === 0 && remainingAtkNorms === 0) || (!hasDefCrit && remainingDefNorms === 0)) {
      return;
    }

    if (hasDefCrit) {
      const defIdx = defCritIndices[dcPos];
      // Option A: defCrit cancels 1 atkCrit
      if (remainingAtkCrits > 0) {
        acc.push({ attackIndex: atkCritIndices[acPos], defenseIndices: [defIdx] });
        search(dcPos + 1, dnPos, acPos + 1, anPos, prevented + dmgCrit, used + 1, acc);
        acc.pop();
      }
      // Option B: defCrit cancels 1 atkNorm
      if (remainingAtkNorms > 0) {
        acc.push({ attackIndex: atkNormIndices[anPos], defenseIndices: [defIdx] });
        search(dcPos + 1, dnPos, acPos, anPos + 1, prevented + dmgNormal, used + 1, acc);
        acc.pop();
      }
      // Option C: skip defCrit (only needed if nothing left or already covered above)
      return;
    }

    // Only normal defense dice remain
    if (remainingDefNorms >= 2 && remainingAtkCrits > 0) {
      const d1 = defNormIndices[dnPos];
      const d2 = defNormIndices[dnPos + 1];
      acc.push({ attackIndex: atkCritIndices[acPos], defenseIndices: [d1, d2] });
      search(dcPos, dnPos + 2, acPos + 1, anPos, prevented + dmgCrit, used + 2, acc);
      acc.pop();
    }

    if (remainingDefNorms >= 1 && remainingAtkNorms > 0) {
      const d1 = defNormIndices[dnPos];
      acc.push({ attackIndex: atkNormIndices[anPos], defenseIndices: [d1] });
      search(dcPos, dnPos + 1, acPos, anPos + 1, prevented + dmgNormal, used + 1, acc);
      acc.pop();
    }
  }

  search(0, 0, 0, 0, 0, 0, []);
  return best;
}

export function resolveShot(options: {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  parsed: ParsedWeaponRules;
  dmgNormal: number;
  dmgCrit: number;
}): ShotResolution {
  const { defenseDice, parsed, dmgNormal, dmgCrit } = options;
  const attackDice = options.attackDice.map((die) => ({ ...die }));
  const active = attackDice.filter((die) => die.isSuccess && !die.cancelledBy);
  const plan = solveOptimalDefenseCancellation(active, defenseDice, dmgNormal, dmgCrit);

  let defenseCritUsed = false;
  for (const { attackIndex, defenseIndices } of plan.assignments) {
    const blockers = defenseIndices.map((index) => defenseDice[index]);
    active[attackIndex].cancelledBy = blockers.map((die) => die.id).join(",");
    if (blockers.some((die) => die.isCrit)) defenseCritUsed = true;
  }

  const strikes = active.filter((die) => !die.cancelledBy);
  const strikeDamage = strikes.reduce((sum, die) => sum + (die.isCrit ? dmgCrit : dmgNormal), 0);
  const devastatingDamage = retainedCrits(attackDice) * parsed.devastating;

  return {
    attackDice,
    devastatingDamage,
    strikeDamage,
    resolvedDamage: devastatingDamage + strikeDamage,
    hasCriticalBanner: strikes.some((die) => die.isCrit) ? "attack" : defenseCritUsed ? "defense" : null,
  };
}
