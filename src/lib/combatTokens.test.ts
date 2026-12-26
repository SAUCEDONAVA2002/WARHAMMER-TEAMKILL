import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TOKENS } from "../data/tokens";
import type { CombatRollState, DiceDieResult, OperativeState, PlayerRecord, RoomRecord } from "../types/game";
import { combatTokens } from "./combatTokens";

const operative = (id: string, playerId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id, roomId: "r", playerId, templateId: id, customName: id, role: "", maxWounds: 10, damage: 0, baseApl: 2, aplModifier: 0, apSpent: 0,
  orderState: "engage", activated: false, reacted: false, medicSavedThisRound: false, portraitUrl: "", sortOrder: 0, updatedAt: "", ...change,
});

const die = (id: string, kind: "crit" | "normal" | "fail", change: Partial<DiceDieResult> = {}): DiceDieResult => ({
  id, value: kind === "crit" ? 6 : kind === "normal" ? 4 : 1, isSuccess: kind !== "fail", isCrit: kind === "crit", cancelledBy: null, ...change,
});

const shot = (change: Partial<CombatRollState>): CombatRollState => ({
  id: "c", roomId: "r", mode: "shoot", attackerPlayerId: "me", defenderPlayerId: "foe", attackerOperativeId: "a", defenderOperativeId: "d",
  weaponName: "Arma", weaponRules: [], seed: "s", hitThreshold: 4, critThreshold: 6, saveThreshold: 4, dmgNormal: 3, dmgCrit: 4, piercing: 0,
  inCover: false, obscured: false, attackDice: [die("atk-0", "normal")], defenseDice: [], hotRoll: null, resolvedDamage: 3,
  hasCriticalBanner: null, status: "defense_ready", createdAt: "", ...change,
});

interface Sides {
  me?: string;
  foe?: string;
  a?: Partial<OperativeState>;
  d?: Partial<OperativeState>;
}

/** Lo que gana cada uno: "d pm-poison". Con "?" lo que la app no puede saber. */
function gained(combat: CombatRollState, { me = "plague-marines", foe = "death-korps", a, d }: Sides = {}): string[] {
  const { changes, unsure } = combatTokens(combat, {
    players: [{ id: "me", factionId: me }, { id: "foe", factionId: foe }] as PlayerRecord[],
    operatives: [operative("a", "me", a), operative("d", combat.defenderPlayerId, d)],
    room: { round: 1, activeOperativeId: null } as RoomRecord,
  });
  const text = ({ carrier, def }: (typeof changes)[number]) => `${carrier.id} ${def.id}`;
  return [...changes.map(text), ...unsure.map((change) => `?${text(change)}`)];
}

describe("Veneno de los Marines de Plaga", () => {
  const poison = { weaponRules: ["Veneno*"] };

  test("lo gana quien sufre daño y sigue en pie", () => {
    assert.deepEqual(gained(shot(poison)), ["d pm-poison"]);
    assert.deepEqual(gained(shot({ ...poison, resolvedDamage: 0 })), []);
    assert.deepEqual(gained(shot({ ...poison, resolvedDamage: 10 })), []);
    assert.deepEqual(gained(shot({ weaponRules: ["Tóxica*"] })), []);
  });

  test("un Marine de Plaga alcanzado por su propia Área no lo gana", () => {
    assert.deepEqual(gained(shot({ ...poison, defenderPlayerId: "me" })), []);
  });

  test("al replicar también lo pone, sobre quien atacó", () => {
    const fight = shot({
      mode: "fight",
      resolvedDamage: 0,
      attackDice: [die("atk-0", "fail", { setup: { reply: { name: "Cuchillo", dmgNormal: 3, dmgCrit: 4, rules: ["Veneno*"] } } })],
      defenseDice: [die("def-0", "normal")],
      meleePairs: [{ actor: "defender", action: "strike", dieId: "def-0", damageDealt: 3 }],
    });
    assert.deepEqual(gained(fight, { me: "death-korps", foe: "plague-marines" }), ["a pm-poison"]);
  });

  test("con dados de verdad basta el daño anotado", () => {
    const physical = { attackDice: [die("setup", "fail", { setup: { physical: { attacks: 4, replyAttacks: 0 } } })] };
    assert.deepEqual(gained(shot({ ...poison, ...physical })), ["d pm-poison"]);
    assert.deepEqual(gained(shot({ weaponRules: ["Aturdidor"], ...physical })), ["?d stunned"]);
  });
});

describe("Aturdidor", () => {
  test("lo pone un crítico retenido, aunque lo paren", () => {
    const stun = { weaponRules: ["Aturdidor"], resolvedDamage: 0 };
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "crit", { cancelledBy: "def-0" })] })), ["d stunned"]);
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "normal")] })), []);
    assert.deepEqual(gained(shot({ ...stun, attackDice: [die("atk-0", "crit", { cancelledBy: "obscured" })] })), []);
  });
});

test("espera a la siguiente activación si quien la recibe ya se activó o está atacando", () => {
  const change = (d: Partial<OperativeState>) =>
    combatTokens(shot({ weaponRules: ["Aturdidor"], attackDice: [die("atk-0", "crit")] }), {
      players: [{ id: "me", factionId: "kommandos" }, { id: "foe", factionId: "death-korps" }] as PlayerRecord[],
      operatives: [operative("a", "me"), operative("d", "foe", d)],
      room: { round: 1, activeOperativeId: null } as RoomRecord,
    }).changes[0];
  assert.deepEqual([change({}).ready, change({ activated: true }).ready], [true, false]);
});

test("toda ficha que se gana sola dice con qué", () => {
  for (const { id, gain } of TOKENS) if (gain) assert.ok(gain.rule || gain.weapon || gain.onlyFor || gain.acting, id);
});
