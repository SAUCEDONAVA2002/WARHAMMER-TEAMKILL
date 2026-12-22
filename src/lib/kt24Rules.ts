import type {
  CombatRollState,
  DiceDieResult,
  OperativeState,
  OperativeTemplate,
} from "../types/game";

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
  shock: boolean;
  shield: boolean;
  rending: boolean;
  accurate: number;
  balanced: boolean;
  ceaseless: boolean;
  relentless: boolean;
  severe: boolean;
  stun: boolean;
  brutal: boolean;
  silent: boolean;
  heavy: boolean;
  blast: number;
  torrent: number;
  range: number | null;
}

export interface ShootingCombatParams {
  seed: string;
  atk: number;
  hit: number;
  dmgNormal: number;
  dmgCrit: number;
  save: number;
  rules: string[];
  attackerWounded?: boolean;
  inCover?: boolean;
  obscured?: boolean;
  defenderHasStormShield?: boolean;
  defenderRules?: string[];
  attackRollsOverride?: number[];
  defenseRollsOverride?: number[];
  hotRollOverride?: number;
}

export interface ShootingCombatResolution {
  hitThreshold: number;
  critThreshold: number;
  saveThreshold: number;
  piercingApplied: number;
  dmgNormal: number;
  dmgCrit: number;
  inCover: boolean;
  obscured: boolean;
  parsedRules: ParsedWeaponRules;
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  hotRoll: CombatRollState["hotRoll"];
  devastatingDamage: number;
  strikeDamage: number;
  resolvedDamage: number;
  hasCriticalBanner: "attack" | "defense" | null;
}

export interface MeleeCombatantInput {
  atk: number;
  hit: number;
  dmgNormal: number;
  dmgCrit: number;
  rules: string[];
  wounded?: boolean;
  woundsRemaining?: number;
}

export interface MeleeCombatParams {
  seed: string;
  attacker: MeleeCombatantInput;
  defender: MeleeCombatantInput;
  attackRollsOverride?: number[];
  defenseRollsOverride?: number[];
}

export interface MeleeCombatResolution {
  attackerHitThreshold: number;
  attackerCritThreshold: number;
  defenderHitThreshold: number;
  defenderCritThreshold: number;
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  meleePairs: NonNullable<CombatRollState["meleePairs"]>;
  resolvedDamage: number;
  attackerDamageTaken: number;
  hasCriticalBanner: "attack" | "defense" | null;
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
  const mov = wounded ? Math.max(2, template.mov - 2) : template.mov;
  const hitModifier = wounded ? 1 : 0;
  const apl = Math.min(4, Math.max(1, state.baseApl + state.aplModifier));

  return {
    mov,
    hitModifier,
    apl,
    save: template.save,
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
    shock: false,
    shield: false,
    rending: false,
    accurate: 0,
    balanced: false,
    ceaseless: false,
    relentless: false,
    severe: false,
    stun: false,
    brutal: false,
    silent: false,
    heavy: false,
    blast: 0,
    torrent: 0,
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
      /^(?:penetracion\s+(?:de\s+)?crit(?:ic[oa]s?)?|crit(?:ic[oa]s?)?\s+penetracion|piercing\s+crits?)\b/.test(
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

    if (/^(?:devastador(?:a|es|as)?|devastating)\b/.test(token)) {
      parsed.devastating = Math.max(
        parsed.devastating,
        extractTrailingInt(token, 1),
      );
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

    if (/^(?:certer[oa]|precision|accurate)\b/.test(token)) {
      parsed.accurate = Math.max(parsed.accurate, extractTrailingInt(token, 1));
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

    if (/^(?:area|explosion|blast)\b/.test(token)) {
      parsed.blast = Math.max(parsed.blast, extractTrailingInt(token, 2));
      continue;
    }

    if (/^(?:torrente|torrent)\b/.test(token)) {
      parsed.torrent = Math.max(parsed.torrent, extractTrailingInt(token, 1));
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

function rollAndProcessAttackPool(options: {
  idPrefix: string;
  seed: string;
  atk: number;
  hitThreshold: number;
  critThreshold: number;
  parsed: ParsedWeaponRules;
  obscured?: boolean;
  overrideRolls?: number[];
}): DiceDieResult[] {
  const {
    idPrefix,
    seed,
    atk,
    hitThreshold,
    critThreshold,
    parsed,
    obscured = false,
    overrideRolls,
  } = options;

  const accurateCount = Math.min(Math.max(0, atk), Math.max(0, parsed.accurate));
  const rollCount = Math.max(0, atk - accurateCount);

  const values = overrideRolls
    ? overrideRolls.slice(0, rollCount)
    : seededRollD6(seed, rollCount);

  while (values.length < rollCount) {
    values.push(seededRollD6(`${seed}:pad:${values.length}`, 1)[0]);
  }

  // Apply KT24 reroll rules only when not manually overridden
  if (!overrideRolls && values.length > 0) {
    const failedIndices = values
      .map((v, idx) => (v < hitThreshold ? idx : -1))
      .filter((idx) => idx >= 0);

    if (parsed.relentless && failedIndices.length > 0) {
      const rerolls = seededRollD6(`${seed}:relentless`, failedIndices.length);
      failedIndices.forEach((dieIdx, rIdx) => {
        values[dieIdx] = rerolls[rIdx];
      });
    } else if (parsed.ceaseless && failedIndices.length > 0) {
      const counts = new Map<number, number[]>();
      for (const idx of failedIndices) {
        const val = values[idx];
        const bucket = counts.get(val) ?? [];
        bucket.push(idx);
        counts.set(val, bucket);
      }
      let bestIndices: number[] = [];
      let bestFace = 7;
      for (const [face, idxs] of counts.entries()) {
        if (
          idxs.length > bestIndices.length ||
          (idxs.length === bestIndices.length && face < bestFace)
        ) {
          bestIndices = idxs;
          bestFace = face;
        }
      }
      const rerolls = seededRollD6(`${seed}:ceaseless`, bestIndices.length);
      bestIndices.forEach((dieIdx, rIdx) => {
        values[dieIdx] = rerolls[rIdx];
      });
    } else if (parsed.balanced && failedIndices.length > 0) {
      const reroll = seededRollD6(`${seed}:balanced`, 1)[0];
      values[failedIndices[0]] = reroll;
    }
  }

  const dice: DiceDieResult[] = [];

  for (let i = 0; i < accurateCount; i += 1) {
    dice.push({
      id: `${idPrefix}-${dice.length}`,
      value: hitThreshold,
      isSuccess: true,
      isCrit: false,
      cancelledBy: null,
      autoRetained: true,
    });
  }

  for (const val of values) {
    const isCrit = !obscured && val >= critThreshold;
    const isSuccess = val >= hitThreshold || isCrit;
    dice.push({
      id: `${idPrefix}-${dice.length}`,
      value: val,
      isSuccess,
      isCrit,
      cancelledBy: null,
    });
  }

  // Obscured degrades critical successes to normal successes; Severe / Rending
  // cannot produce retained crits when obscured.
  if (!obscured) {
    const hasCrit = dice.some((d) => d.isCrit);
    if (parsed.severe && !hasCrit) {
      const firstNormal = dice.find((d) => d.isSuccess && !d.isCrit);
      if (firstNormal) {
        firstNormal.isCrit = true;
      }
    } else if (parsed.rending && hasCrit) {
      const firstNormal = dice.find((d) => d.isSuccess && !d.isCrit);
      if (firstNormal) {
        firstNormal.isCrit = true;
      }
    }
  }

  return dice;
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

export function resolveShootingCombat(
  params: ShootingCombatParams,
): ShootingCombatResolution {
  const parsed = parseWeaponRules(params.rules);
  const hitThreshold = getEffectiveHit(params.hit, Boolean(params.attackerWounded));
  const critThreshold = parsed.lethal;
  const saveThreshold = Math.min(6, Math.max(2, params.save));
  const inCover = Boolean(params.inCover);
  const obscured = Boolean(params.obscured);

  const attackDice = rollAndProcessAttackPool({
    idPrefix: "atk",
    seed: `${params.seed}:atk`,
    atk: params.atk,
    hitThreshold,
    critThreshold,
    parsed,
    obscured,
    overrideRolls: params.attackRollsOverride,
  });

  const retainedCrits = attackDice.filter((d) => d.isCrit).length;
  const devastatingDamage = retainedCrits * parsed.devastating;

  const basePiercing = Math.max(
    parsed.piercing,
    retainedCrits > 0 ? parsed.piercingCrits : 0,
  );
  const defenderParsed = params.defenderRules
    ? parseWeaponRules(params.defenderRules)
    : null;
  const hasStormShield =
    Boolean(params.defenderHasStormShield) || Boolean(defenderParsed?.shield);
  const stormShieldReduction = hasStormShield ? 1 : 0;
  const piercingApplied = Math.max(0, basePiercing - stormShieldReduction);

  const defensePoolSize = Math.max(0, 3 - piercingApplied);
  const autoCoverCount = inCover && !parsed.saturate && defensePoolSize > 0 ? 1 : 0;
  const defenseRollCount = Math.max(0, defensePoolSize - autoCoverCount);

  const defenseRolls = params.defenseRollsOverride
    ? params.defenseRollsOverride.slice(0, defenseRollCount)
    : seededRollD6(`${params.seed}:def`, defenseRollCount);

  while (defenseRolls.length < defenseRollCount) {
    defenseRolls.push(
      seededRollD6(`${params.seed}:def:pad:${defenseRolls.length}`, 1)[0],
    );
  }

  const defenseDice: DiceDieResult[] = [];
  if (autoCoverCount === 1) {
    defenseDice.push({
      id: "def-0",
      value: saveThreshold,
      isSuccess: true,
      isCrit: false,
      cancelledBy: null,
      autoRetained: true,
    });
  }

  for (const val of defenseRolls) {
    const isCrit = val === 6;
    const isSuccess = val >= saveThreshold || isCrit;
    defenseDice.push({
      id: `def-${defenseDice.length}`,
      value: val,
      isSuccess,
      isCrit,
      cancelledBy: null,
    });
  }

  const plan = solveOptimalDefenseCancellation(
    attackDice,
    defenseDice,
    params.dmgNormal,
    params.dmgCrit,
  );

  for (const pair of plan.assignments) {
    const defIds = pair.defenseIndices.map((idx) => defenseDice[idx].id);
    attackDice[pair.attackIndex].cancelledBy = defIds.join(",");
  }

  let strikeDamage = 0;
  for (const die of attackDice) {
    if (!die.isSuccess || die.cancelledBy) continue;
    strikeDamage += die.isCrit ? params.dmgCrit : params.dmgNormal;
  }

  const resolvedDamage = devastatingDamage + strikeDamage;

  let hotRoll: CombatRollState["hotRoll"] = null;
  if (parsed.hot) {
    const hotDie =
      params.hotRollOverride ?? seededRollD6(`${params.seed}:hot`, 1)[0];
    const triggered = hotDie < hitThreshold;
    hotRoll = {
      triggered,
      dieValue: hotDie,
      selfDamage: triggered ? 2 * hotDie : 0,
      threshold: hitThreshold,
    };
  }

  const hasUncancelledAttackCrit = attackDice.some(
    (d) => d.isCrit && !d.cancelledBy,
  );
  const hasDefenseCritCancel = attackDice.some((d) => {
    if (!d.cancelledBy) return false;
    return d.cancelledBy.split(",").some((defId) => {
      const defDie = defenseDice.find((dd) => dd.id === defId);
      return Boolean(defDie?.isCrit);
    });
  });

  let hasCriticalBanner: "attack" | "defense" | null = null;
  if (hasDefenseCritCancel && !hasUncancelledAttackCrit) {
    hasCriticalBanner = "defense";
  } else if (hasUncancelledAttackCrit) {
    hasCriticalBanner = "attack";
  } else if (hasDefenseCritCancel) {
    hasCriticalBanner = "defense";
  }

  return {
    hitThreshold,
    critThreshold,
    saveThreshold,
    piercingApplied,
    dmgNormal: params.dmgNormal,
    dmgCrit: params.dmgCrit,
    inCover,
    obscured,
    parsedRules: parsed,
    attackDice,
    defenseDice,
    hotRoll,
    devastatingDamage,
    strikeDamage,
    resolvedDamage,
    hasCriticalBanner,
  };
}

export function resolveMeleeCombat(
  params: MeleeCombatParams,
): MeleeCombatResolution {
  const atkParsed = parseWeaponRules(params.attacker.rules);
  const defParsed = parseWeaponRules(params.defender.rules);

  const attackerHitThreshold = getEffectiveHit(
    params.attacker.hit,
    Boolean(params.attacker.wounded),
  );
  const attackerCritThreshold = atkParsed.lethal;
  const defenderHitThreshold = getEffectiveHit(
    params.defender.hit,
    Boolean(params.defender.wounded),
  );
  const defenderCritThreshold = defParsed.lethal;

  const attackDice = rollAndProcessAttackPool({
    idPrefix: "matk",
    seed: `${params.seed}:melee-atk`,
    atk: params.attacker.atk,
    hitThreshold: attackerHitThreshold,
    critThreshold: attackerCritThreshold,
    parsed: atkParsed,
    overrideRolls: params.attackRollsOverride,
  });

  const defenseDice = rollAndProcessAttackPool({
    idPrefix: "mdef",
    seed: `${params.seed}:melee-def`,
    atk: params.defender.atk,
    hitThreshold: defenderHitThreshold,
    critThreshold: defenderCritThreshold,
    parsed: defParsed,
    overrideRolls: params.defenseRollsOverride,
  });

  const atkPool = attackDice.filter((d) => d.isSuccess);
  const defPool = defenseDice.filter((d) => d.isSuccess);
  const consumedIds = new Set<string>();
  const meleePairs: NonNullable<CombatRollState["meleePairs"]> = [];

  let defenderHp = params.defender.woundsRemaining ?? Number.MAX_SAFE_INTEGER;
  let attackerHp = params.attacker.woundsRemaining ?? Number.MAX_SAFE_INTEGER;
  let resolvedDamage = 0;
  let attackerDamageTaken = 0;
  let atkShockUsed = false;
  let defShockUsed = false;
  let defenderCritBlocked = false;
  let attackerCritStruck = false;

  const getUnresolved = (pool: DiceDieResult[]): DiceDieResult[] =>
    pool.filter((d) => !consumedIds.has(d.id));

  const pickBestStrike = (pool: DiceDieResult[]): DiceDieResult | undefined =>
    pool.find((d) => d.isCrit) ?? pool[0];

  let turn: "attacker" | "defender" = "attacker";

  while (defenderHp > 0 && attackerHp > 0) {
    const remAtk = getUnresolved(atkPool);
    const remDef = getUnresolved(defPool);
    if (remAtk.length === 0 && remDef.length === 0) break;

    if (turn === "attacker" && remAtk.length === 0) {
      turn = "defender";
      continue;
    }
    if (turn === "defender" && remDef.length === 0) {
      turn = "attacker";
      continue;
    }

    const isAttackerTurn: boolean = turn === "attacker";
    const myRem = isAttackerTurn ? remAtk : remDef;
    const oppRem = isAttackerTurn ? remDef : remAtk;
    const myParsed = isAttackerTurn ? atkParsed : defParsed;
    const oppParsed = isAttackerTurn ? defParsed : atkParsed;
    const myDmgNorm = isAttackerTurn
      ? params.attacker.dmgNormal
      : params.defender.dmgNormal;
    const myDmgCrit = isAttackerTurn
      ? params.attacker.dmgCrit
      : params.defender.dmgCrit;
    const oppDmgNorm = isAttackerTurn
      ? params.defender.dmgNormal
      : params.attacker.dmgNormal;
    const oppDmgCrit = isAttackerTurn
      ? params.defender.dmgCrit
      : params.attacker.dmgCrit;
    const myHp = isAttackerTurn ? attackerHp : defenderHp;
    const oppHp = isAttackerTurn ? defenderHp : attackerHp;

    const myCrit = myRem.find((d) => d.isCrit);
    const myNorm = myRem.find((d) => !d.isCrit);
    const oppCrit = oppRem.find((d) => d.isCrit);
    const oppNorm = oppRem.find((d) => !d.isCrit);

    // Check lethal strike opportunity first
    const bestStrike = pickBestStrike(myRem);
    const bestStrikeDmg = bestStrike
      ? bestStrike.isCrit
        ? myDmgCrit
        : myDmgNorm
      : 0;

    // Can a block legally cancel an opponent die? (Brutal forces crit-only blocks)
    const canBlockCritWith = (blocker: DiceDieResult): boolean => blocker.isCrit;
    const canBlockNormWith = (blocker: DiceDieResult): boolean =>
      !oppParsed.brutal || blocker.isCrit;

    const findBestBlock = (): {
      blocker: DiceDieResult;
      targets: DiceDieResult[];
      prevented: number;
    } | null => {
      if (oppRem.length === 0) return null;

      // Evaluate blocking with myCrit vs myNorm
      const candidates: Array<{
        blocker: DiceDieResult;
        targets: DiceDieResult[];
        prevented: number;
      }> = [];

      const maxTargets = myParsed.shield ? 2 : 1;

      if (myCrit) {
        const validTargets: DiceDieResult[] = [];
        const sortedOpp = [
          ...oppRem.filter((d) => d.isCrit),
          ...oppRem.filter((d) => !d.isCrit),
        ];
        for (const t of sortedOpp) {
          if (validTargets.length >= maxTargets) break;
          if (t.isCrit ? canBlockCritWith(myCrit) : canBlockNormWith(myCrit)) {
            validTargets.push(t);
          }
        }
        if (validTargets.length > 0) {
          const prevented = validTargets.reduce(
            (sum, t) => sum + (t.isCrit ? oppDmgCrit : oppDmgNorm),
            0,
          );
          candidates.push({ blocker: myCrit, targets: validTargets, prevented });
        }
      }

      if (myNorm && !oppParsed.brutal) {
        const validNorms = oppRem.filter((d) => !d.isCrit).slice(0, maxTargets);
        if (validNorms.length > 0) {
          const prevented = validNorms.length * oppDmgNorm;
          candidates.push({ blocker: myNorm, targets: validNorms, prevented });
        }
      }

      if (candidates.length === 0) return null;
      candidates.sort((a, b) => b.prevented - a.prevented);
      return candidates[0];
    };

    const bestBlock = findBestBlock();
    const oppNextThreat = oppCrit ? oppDmgCrit : oppNorm ? oppDmgNorm : 0;

    let shouldBlock = false;
    if (bestStrikeDmg < oppHp && bestBlock !== null) {
      if (myHp <= oppNextThreat) {
        shouldBlock = true;
      } else if (!isAttackerTurn && bestBlock.prevented >= bestStrikeDmg) {
        shouldBlock = true;
      } else if (myParsed.shield && bestBlock.targets.length === 2 && bestBlock.prevented > bestStrikeDmg) {
        shouldBlock = true;
      }
    }

    if (shouldBlock && bestBlock) {
      consumedIds.add(bestBlock.blocker.id);
      for (const target of bestBlock.targets) {
        consumedIds.add(target.id);
        target.cancelledBy = bestBlock.blocker.id;
        meleePairs.push({
          actor: turn,
          action: "block",
          dieId: bestBlock.blocker.id,
          targetDieId: target.id,
          damageDealt: 0,
        });
        if (!isAttackerTurn && bestBlock.blocker.isCrit) {
          defenderCritBlocked = true;
        }
      }
    } else if (bestStrike) {
      consumedIds.add(bestStrike.id);
      const dmg = bestStrike.isCrit ? myDmgCrit : myDmgNorm;

      if (isAttackerTurn) {
        resolvedDamage += dmg;
        defenderHp -= dmg;
        if (bestStrike.isCrit) attackerCritStruck = true;
      } else {
        attackerDamageTaken += dmg;
        attackerHp -= dmg;
      }

      // Shock: first critical strike discards 1 unresolved opponent success (normal first, else crit)
      let shockTargetId: string | undefined;
      if (bestStrike.isCrit && myParsed.shock) {
        const alreadyShocked = isAttackerTurn ? atkShockUsed : defShockUsed;
        if (!alreadyShocked) {
          if (isAttackerTurn) atkShockUsed = true;
          else defShockUsed = true;

          const oppRemainingAfter = getUnresolved(oppRem);
          const shockTarget =
            oppRemainingAfter.find((d) => !d.isCrit) ?? oppRemainingAfter[0];
          if (shockTarget) {
            consumedIds.add(shockTarget.id);
            shockTarget.cancelledBy = bestStrike.id;
            shockTargetId = shockTarget.id;
          }
        }
      }

      meleePairs.push({
        actor: turn,
        action: "strike",
        dieId: bestStrike.id,
        targetDieId: shockTargetId,
        damageDealt: dmg,
      });
    }

    turn = isAttackerTurn ? "defender" : "attacker";
  }

  let hasCriticalBanner: "attack" | "defense" | null = null;
  if (defenderCritBlocked && !attackerCritStruck) {
    hasCriticalBanner = "defense";
  } else if (attackerCritStruck) {
    hasCriticalBanner = "attack";
  } else if (defenderCritBlocked) {
    hasCriticalBanner = "defense";
  }

  return {
    attackerHitThreshold,
    attackerCritThreshold,
    defenderHitThreshold,
    defenderCritThreshold,
    attackDice,
    defenseDice,
    meleePairs,
    resolvedDamage,
    attackerDamageTaken,
    hasCriticalBanner,
  };
}
