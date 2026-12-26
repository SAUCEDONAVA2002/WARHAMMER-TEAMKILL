import assert from "node:assert/strict";
import { test } from "node:test";
import { FACTION_MAP } from "../../../data/factions";
import { resolveEffects } from "../../../lib/autoEffects";
import type { SideScene } from "../../../lib/effectDraft";
import type { OperativeState, WeaponProfile } from "../../../types/game";
import { settleFight, startCombat } from "../../../lib/combatStages";
import { buildFight, buildShooting, type Fighter } from "./buildCombat";
import { weaponChoices } from "./useCombatFlow";

function fighter(factionId: string, templateId: string, change: Partial<OperativeState> = {}): Fighter {
  const template = FACTION_MAP[factionId].operatives.find((item) => item.id === templateId);
  assert.ok(template);
  const op: OperativeState = {
    id: templateId, roomId: "r", playerId: factionId, templateId, customName: template.name, role: template.role,
    maxWounds: template.wounds, damage: 0, baseApl: template.apl, aplModifier: 0, apSpent: 0, orderState: "engage",
    activated: false, reacted: false, medicSavedThisRound: false, portraitUrl: "", sortOrder: 0, updatedAt: "", ...change,
  };
  return { op, template };
}

const side = ({ op, template }: Fighter, factionId: string, weapon: WeaponProfile | null, change: Partial<SideScene> = {}): SideScene => ({
  op, template, factionId, weapon, loadout: null, team: [op], uses: [], round: 4, commandPoints: 0, canPay: false, ...change,
});

const weaponOf = ({ template }: Fighter, kind: WeaponProfile["kind"]): WeaponProfile => {
  const weapon = template.weapons.find((item) => item.kind === kind);
  assert.ok(weapon);
  return weapon;
};

test("la tirada sale con los números ya cambiados y sin tocar la ficha", () => {
  const attacker = fighter("legion-of-the-damned", "legion-of-the-damned-spectral-legionnaire");
  const defender = fighter("mandrakes", "mandrakes-warrior");
  const weapon = weaponOf(attacker, "ranged");
  const sheet = structuredClone(weapon);
  const resolved = resolveEffects({
    kind: "shoot",
    attacker: side(attacker, "legion-of-the-damned", { ...weapon, rules: [...weapon.rules, "Penetración 1"] }),
    defender: side(defender, "mandrakes", null),
    inCover: false,
    obscured: false,
    picks: { "defender:shadow": true },
  });
  const shot = buildShooting({ attacker, defender, weapon, physical: false, resolved, inCover: false, obscured: false });
  assert.deepEqual([shot.dmgNormal, shot.dmgCrit], [sheet.dmgNormal + 1, sheet.dmgCrit + 1]);
  assert.equal(shot.saveThreshold, defender.template.save - 1);
  assert.equal(shot.weaponRules.includes("Penetración 1"), false);
  assert.equal(shot.effects?.attacker?.lines?.length, 1);
  assert.equal(shot.effects?.defender?.lines?.length, 2);
  assert.deepEqual(weapon, sheet);
});

test("en cuerpo a cuerpo cambian los dos lados", () => {
  const attacker = fighter("blades-of-khaine", "bok-banshee-warrior");
  const defender = fighter("legion-of-the-damned", "legion-of-the-damned-spectral-legionnaire");
  const [weapon, defenderWeapon] = [weaponOf(attacker, "melee"), weaponOf(defender, "melee")];
  const resolved = resolveEffects({
    kind: "fight",
    attacker: side(attacker, "blades-of-khaine", weapon),
    defender: side(defender, "legion-of-the-damned", defenderWeapon),
    inCover: false,
    obscured: false,
    picks: {},
  });
  const fight = buildFight({ attacker, defender, weapon, defenderWeapon, physical: false, resolved });
  assert.equal(fight.saveThreshold, defenderWeapon.hit + 1);
  assert.equal(fight.reply?.dmgNormal, defenderWeapon.dmgNormal + 1);
});

test("con un arma a distancia no se combate y quien no lleva otra no replica", () => {
  const sentry = fighter("tempestus-aquilons", "tempestus-aquilons-servo-sentry");
  assert.deepEqual([...new Set(weaponChoices(sentry.template.weapons).map(({ mode }) => mode))], ["shoot"]);

  const attacker = fighter("blades-of-khaine", "bok-banshee-warrior");
  const input = buildFight({ attacker, defender: sentry, weapon: weaponOf(attacker, "melee"), defenderWeapon: null, physical: false });
  assert.equal(input.reply, undefined);

  const nobody = { commandPoints: 0, teamAttackReroll: null, teamDefenseReroll: null, woundsRemaining: 10 };
  const context = { attacker: nobody, defender: nobody };
  const combat = startCombat({ ...input, weaponRules: [] }, "sin-replica", context);
  assert.deepEqual(combat.defenseDice, []);
  assert.ok(combat.meleePairs ?? settleFight(combat, context)?.meleePairs);
});
