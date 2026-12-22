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

interface PoolDamage {
  dmgNormal: number;
  dmgCrit: number;
}

export interface ShotResolution {
  attackDice: DiceDieResult[];
  devastatingDamage: number;
  strikeDamage: number;
  resolvedDamage: number;
  hasCriticalBanner: CombatRollState["hasCriticalBanner"];
}

export interface FightSide extends PoolDamage {
  dice: DiceDieResult[];
  rules: string[];
  woundsRemaining: number;
}

export interface FightResolution {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  meleePairs: NonNullable<CombatRollState["meleePairs"]>;
  resolvedDamage: number;
  attackerDamageTaken: number;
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
 * éxitos normales y se descarta uno. El crítico que da Severo no activa Desgarradora ni Castigadora.
 */
export function retainAttack(dice: DiceDieResult[], parsed: ParsedWeaponRules, obscured: boolean): DiceDieResult[] {
  const kept = dice.map((die) => ({ ...die }));
  const normal = () => kept.find((die) => die.isSuccess && !die.isCrit && !die.cancelledBy);
  if (obscured) {
    const discarded = normal();
    if (discarded) discarded.cancelledBy = "obscured";
    return kept;
  }
  const upgrade = (rule: RetentionRule) => {
    const die = normal();
    if (die) Object.assign(die, { isCrit: true, retainedBy: rule });
  };
  if (!kept.some((die) => die.isCrit)) {
    if (parsed.severe) upgrade("severe");
    return kept;
  }
  if (parsed.punishing) {
    const fail = kept.find((die) => !die.isSuccess);
    if (fail) Object.assign(fail, { isSuccess: true, retainedBy: "punishing" });
  }
  if (parsed.rending) upgrade("rending");
  return kept;
}

const retainedCrits = (dice: DiceDieResult[]): number =>
  dice.filter((die) => die.isCrit && die.cancelledBy !== "obscured").length;

/** Dados de defensa que quedan tras Penetración, contando el que la cobertura guarda. */
export function defenseCount(parsed: ParsedWeaponRules, hasCrit: boolean, stormShield: boolean): number {
  const piercing = Math.max(parsed.piercing, hasCrit ? parsed.piercingCrits : 0);
  return Math.max(0, 3 - Math.max(0, piercing - (stormShield ? 1 : 0)));
}

export function rollDefensePool(options: {
  seed: string;
  attackDice: DiceDieResult[];
  parsed: ParsedWeaponRules;
  save: number;
  inCover: boolean;
  stormShield: boolean;
}): DiceDieResult[] {
  const { seed, attackDice, parsed, save, inCover, stormShield } = options;
  const count = defenseCount(parsed, retainedCrits(attackDice) > 0, stormShield);
  const cover: DiceDieResult[] =
    inCover && !parsed.saturate && count > 0
      ? [{ id: "def-0", value: save, isSuccess: true, isCrit: false, cancelledBy: null, autoRetained: true }]
      : [];
  const rolled: DiceDieResult[] = seededRollD6(seed, count - cover.length).map((value, i) => ({
    id: `def-${cover.length + i}`,
    value,
    ...readDie(value, save, 6),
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

/** Reparte golpes y bloqueos con los dados ya retenidos por los dos lados. */
export function resolveFight(attacker: FightSide, defender: FightSide): FightResolution {
  const atkParsed = parseWeaponRules(attacker.rules);
  const defParsed = parseWeaponRules(defender.rules);
  const attackDice = attacker.dice.map((die) => ({ ...die }));
  const defenseDice = defender.dice.map((die) => ({ ...die }));

  const atkPool = attackDice.filter((d) => d.isSuccess);
  const defPool = defenseDice.filter((d) => d.isSuccess);
  const consumedIds = new Set<string>();
  const meleePairs: NonNullable<CombatRollState["meleePairs"]> = [];

  let defenderHp = defender.woundsRemaining;
  let attackerHp = attacker.woundsRemaining;
  let resolvedDamage = 0;
  let attackerDamageTaken = 0;
  let atkShockUsed = false;
  let defShockUsed = false;
  let defenderCritBlocked = false;
  let attackerCritStruck = false;

  // Devastadora hiere al retener cada crítico, antes del primer golpe, y el dado sigue contando.
  for (const die of atkPool.filter((d) => d.isCrit && atkParsed.devastating > 0)) {
    meleePairs.push({ actor: "attacker", action: "devastate", dieId: die.id, damageDealt: atkParsed.devastating });
    resolvedDamage += atkParsed.devastating;
    defenderHp -= atkParsed.devastating;
  }
  for (const die of defPool.filter((d) => d.isCrit && defParsed.devastating > 0)) {
    meleePairs.push({ actor: "defender", action: "devastate", dieId: die.id, damageDealt: defParsed.devastating });
    attackerDamageTaken += defParsed.devastating;
    attackerHp -= defParsed.devastating;
  }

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
      ? attacker.dmgNormal
      : defender.dmgNormal;
    const myDmgCrit = isAttackerTurn
      ? attacker.dmgCrit
      : defender.dmgCrit;
    const oppDmgNorm = isAttackerTurn
      ? defender.dmgNormal
      : attacker.dmgNormal;
    const oppDmgCrit = isAttackerTurn
      ? defender.dmgCrit
      : attacker.dmgCrit;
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
      candidates.sort((a, b) => b.prevented - a.prevented || Number(a.blocker.isCrit) - Number(b.blocker.isCrit));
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
    attackDice,
    defenseDice,
    meleePairs,
    resolvedDamage,
    attackerDamageTaken,
    hasCriticalBanner,
  };
}
