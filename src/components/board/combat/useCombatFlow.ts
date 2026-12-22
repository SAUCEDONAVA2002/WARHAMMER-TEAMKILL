import { useEffect, useRef, useState } from "react";
import { getRemainingWounds } from "../../../lib/kt24Rules";
import type { CombatMode, OperativeState, WeaponProfile } from "../../../types/game";
import { actionErrorText, isStanding } from "../boardUtils";
import type { BoardState } from "../useBoardState";
import { replyDamage } from "./meleeResolution";
import { buildFight, buildShooting, FALLBACK_MELEE_WEAPON, type Fighter } from "./buildCombat";

export type CombatStep = "attacker" | "weapon" | "target" | "dice";
export const STEP_ORDER: readonly CombatStep[] = ["attacker", "weapon", "target", "dice"];

export interface WeaponChoice {
  weapon: WeaponProfile;
  mode: CombatMode;
}

export interface CombatOutcome {
  combatId: string;
  weaponName: string;
  attackerId: string;
  defenderId: string;
  defenderBefore: number;
  attackerBefore: number;
  /** Lo que la réplica hizo a quien atacó. La sala no lo aplica sola. */
  replyDamage: number;
}

/** Quien no lleva arma cuerpo a cuerpo pelea con el perfil de la que tiene. */
export function weaponChoices(weapons: WeaponProfile[]): WeaponChoice[] {
  const ranged = weapons.filter((w) => w.kind === "ranged");
  const melee = weapons.filter((w) => w.kind === "melee");
  return [
    ...ranged.map((weapon) => ({ weapon, mode: "shoot" as const })),
    ...(melee.length > 0 ? melee : ranged).map((weapon) => ({ weapon, mode: "fight" as const })),
  ];
}

export function useCombatFlow(board: BoardState, onError: (message: string) => void) {
  const [attackerId, setAttackerId] = useState<string | null>(null);
  const [choice, setChoice] = useState<{ weaponId: string; mode: CombatMode } | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [defenderWeaponId, setDefenderWeaponId] = useState<string | null>(null);
  const [inCover, setInCover] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [step, setStep] = useState<CombatStep>("attacker");
  const [direction, setDirection] = useState<"fx-next" | "fx-prev">("fx-next");
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<CombatOutcome | null>(null);
  const [freeRoll, setFreeRoll] = useState(false);
  const [launching, setLaunching] = useState(false);

  const standing = (id: string | null) =>
    board.operatives.find((op) => op.id === id && isStanding(op)) ?? null;
  const asFighter = (op: OperativeState | null): Fighter | null =>
    op ? { op, template: board.templateOf(op) } : null;

  const attacker = asFighter(standing(attackerId));
  const targets = attacker ? board.enemiesOf(attacker.op.playerId).filter(isStanding) : [];
  const target = asFighter(targets.find((op) => op.id === targetId) ?? null);
  const choices = attacker ? weaponChoices(attacker.template.weapons) : [];
  const selected =
    choices.find((c) => c.weapon.id === choice?.weaponId && c.mode === choice.mode) ?? null;

  const defenderMelee = target?.template.weapons.filter((w) => w.kind === "melee") ?? [];
  const defenderWeapons = defenderMelee.length > 0 ? defenderMelee : [FALLBACK_MELEE_WEAPON];
  const defenderWeapon =
    defenderWeapons.find((w) => w.id === defenderWeaponId) ?? defenderWeapons[0] ?? FALLBACK_MELEE_WEAPON;

  const firstGap: CombatStep = !attacker ? "attacker" : !selected ? "weapon" : !target ? "target" : "dice";
  const shownStep = STEP_ORDER.indexOf(step) > STEP_ORDER.indexOf(firstGap) ? firstGap : step;

  const goTo = (next: CombatStep) => {
    setDirection(STEP_ORDER.indexOf(next) >= STEP_ORDER.indexOf(shownStep) ? "fx-next" : "fx-prev");
    setStep(next);
  };

  const pickAttacker = (op: OperativeState) => {
    setAttackerId(op.id);
    if (op.id !== attackerId) {
      const options = weaponChoices(board.templateOf(op).weapons);
      const only = options.length === 1 ? options[0] : undefined;
      setChoice(only ? { weaponId: only.weapon.id, mode: only.mode } : null);
      if (attacker && attacker.op.playerId !== op.playerId) setTargetId(null);
      goTo(only ? "target" : "weapon");
      return;
    }
    goTo("weapon");
  };

  const pickWeapon = ({ weapon, mode }: WeaponChoice) => {
    setChoice({ weaponId: weapon.id, mode });
    goTo(target ? "dice" : "target");
  };

  const pickTarget = (op: OperativeState) => {
    setTargetId(op.id);
    if (op.id !== targetId) {
      setDefenderWeaponId(null);
      setInCover(false);
      setObscured(false);
    }
    goTo("dice");
  };

  const openWith = (op: OperativeState, weapon: WeaponProfile) => {
    setFreeRoll(false);
    setOutcome(null);
    if (pending) setDismissedId(pending.id);
    setAttackerId(op.id);
    setChoice({ weaponId: weapon.id, mode: weapon.kind === "melee" ? "fight" : "shoot" });
    setTargetId(null);
    setDirection("fx-next");
    setStep("target");
  };

  const launch = async () => {
    if (!attacker || !target || !selected) return;
    const base = { attacker, defender: target, weapon: selected.weapon, roomCode: board.room.code };
    setLaunching(true);
    try {
      await board.createCombat(
        selected.mode === "shoot"
          ? buildShooting({ ...base, inCover, obscured })
          : buildFight({ ...base, defenderWeapon }),
      );
    } catch (err: unknown) {
      onError(actionErrorText(err, "No se lanzaron los dados. Revisa la conexión y repítelo."));
    } finally {
      setLaunching(false);
    }
  };

  const { combat } = board;
  const pending = combat && combat.status !== "resolved" ? combat : null;
  const live = pending && pending.id !== dismissedId ? pending : null;
  const woundsOf = (id: string) => {
    const op = board.operatives.find((o) => o.id === id);
    return op ? getRemainingWounds(op.maxWounds, op.damage) : 0;
  };

  // El resultado se enseña a toda la sala, también en el teléfono que no aplicó el daño.
  const tracked = useRef<CombatOutcome | null>(null);
  useEffect(() => {
    if (live) {
      if (tracked.current?.combatId !== live.id) {
        tracked.current = {
          combatId: live.id,
          weaponName: live.weaponName,
          attackerId: live.attackerOperativeId,
          defenderId: live.defenderOperativeId,
          attackerBefore: woundsOf(live.attackerOperativeId),
          defenderBefore: woundsOf(live.defenderOperativeId),
          replyDamage: 0,
        };
        setOutcome(null);
        setFreeRoll(false);
      }
      tracked.current.replyDamage = replyDamage(live);
      return;
    }
    if (tracked.current && combat?.id === tracked.current.combatId && combat.status === "resolved") {
      setOutcome(tracked.current);
    }
    tracked.current = null;
  });

  const restart = () => {
    setOutcome(null);
    setTargetId(null);
    setInCover(false);
    setObscured(false);
    setStep("attacker");
    setAttackerId(null);
    setChoice(null);
  };

  return {
    step: shownStep,
    direction,
    goTo,
    attacker,
    choices,
    selected,
    targets,
    target,
    defenderWeapons,
    defenderWeapon,
    setDefenderWeaponId,
    inCover,
    setInCover,
    obscured,
    setObscured,
    pickAttacker,
    pickWeapon,
    pickTarget,
    openWith,
    launch,
    launching,
    live,
    dismiss: () => live && setDismissedId(live.id),
    revealedId,
    reveal: (id: string) => setRevealedId(id),
    outcome,
    restart,
    freeRoll,
    setFreeRoll,
  };
}

export type CombatFlow = ReturnType<typeof useCombatFlow>;
