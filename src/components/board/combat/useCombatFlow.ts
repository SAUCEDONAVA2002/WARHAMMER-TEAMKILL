import { useLayoutEffect, useRef, useState } from "react";
import { concealedShot } from "../../../data/combatRules";
import { resolveEffects, type Picks, type ResolvedEffects } from "../../../lib/autoEffects";
import { combatTokens, type CombatTokens } from "../../../lib/combatTokens";
import { combatSetup, isDiscarded, replyDamage } from "../../../lib/combatStages";
import type { SideScene } from "../../../lib/effectDraft";
import { getRemainingWounds, parseWeaponRules } from "../../../lib/kt24Rules";
import { isHiddenInCover, needsCoverTerrain, withVantage, type CoverTerrain, type VantageDrop } from "../../../lib/vantage";
import type { CombatMode, CombatRollState, CombatSpread, OperativeState, WeaponProfile } from "../../../types/game";
import { actionErrorText, isStanding } from "../boardUtils";
import type { BoardState } from "../useBoardState";
import { buildFight, buildShooting, FALLBACK_MELEE_WEAPON, type Fighter } from "./buildCombat";

export type CombatStep = "attacker" | "weapon" | "target" | "dice";
export const STEP_ORDER: readonly CombatStep[] = ["attacker", "weapon", "target", "dice"];

export interface WeaponChoice {
  weapon: WeaponProfile;
  mode: CombatMode;
}

const NOTHING_LANDED: ReadonlySet<string> = new Set();

const spreads = (rules: string[]): boolean => {
  const { blast, torrent } = parseWeaponRules(rules);
  return blast > 0 || torrent > 0;
};

export interface CombatOutcome {
  combatId: string;
  weaponName: string;
  attackerId: string;
  defenderId: string;
  defenderBefore: number;
  attackerBefore: number;
  /** Lo que la réplica hizo a quien atacó. La sala no lo aplica sola. */
  replyDamage: number;
  /** Fichas que puso y gastó la tirada, y las que falta confirmar. */
  tokens: CombatTokens;
  /** Ráfaga o Área: el disparo puede seguir con otros blancos. */
  spread: SpreadShot | null;
}

export interface SpreadShot extends CombatSpread {
  kind: "torrent" | "blast";
  range: number;
  /** Total de blancos que admite; null si no hay tope. */
  limit: number | null;
  inCover: boolean;
  obscured: boolean;
  vantageCover: boolean;
}

function spreadOf(combat: CombatRollState): SpreadShot | null {
  const { spread, vantageCover } = combatSetup(combat);
  if (!spread) return null;
  const { blast, torrent, torrentTargets } = parseWeaponRules(combat.weaponRules);
  return {
    ...spread,
    kind: blast > 0 ? "blast" : "torrent",
    range: blast || torrent,
    limit: blast > 0 ? null : torrentTargets,
    inCover: combat.inCover,
    obscured: combat.obscured,
    vantageCover: Boolean(vantageCover),
  };
}

/** Quien no lleva arma cuerpo a cuerpo pelea con el perfil de la que tiene. */
export function weaponChoices(weapons: WeaponProfile[]): WeaponChoice[] {
  const ranged = weapons.filter((w) => w.kind === "ranged");
  const melee = weapons.filter((w) => w.kind === "melee");
  return [
    ...ranged.map((weapon) => ({ weapon, mode: "shoot" as const })),
    ...(melee.length > 0 ? melee : ranged.filter((w) => !w.grenade)).map((weapon) => ({ weapon, mode: "fight" as const })),
  ];
}

export function useCombatFlow(board: BoardState, onError: (message: string) => void, onNotice: (message: string) => void) {
  const [attackerId, setAttackerId] = useState<string | null>(null);
  const [choice, setChoice] = useState<{ weaponId: string; mode: CombatMode } | null>(null);
  const [targetId, setTargetId] = useState<string | null>(null);
  const [defenderWeaponId, setDefenderWeaponId] = useState<string | null>(null);
  const [inCover, setInCover] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [vantage, setVantage] = useState<VantageDrop>(0);
  const [coverExempt, setCoverExempt] = useState(false);
  const [picks, setPicks] = useState<Picks>({});
  const [coverTerrain, setCoverTerrain] = useState<CoverTerrain | null>(null);
  const [step, setStep] = useState<CombatStep>("attacker");
  const [direction, setDirection] = useState<"fx-next" | "fx-prev">("fx-next");
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [landed, setLanded] = useState<{ combatId: string; keys: ReadonlySet<string> } | null>(null);
  /** Quien combate ve la tirada en cuanto existe; el resto de la sala la abre si quiere. */
  const [stage, setStage] = useState<{ combatId: string; open: boolean } | null>(null);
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

  const sceneOf = ({ op, template }: Fighter, weapon: WeaponProfile | null): SideScene => ({
    op,
    template,
    weapon,
    factionId: board.playersById[op.playerId]?.factionId ?? "",
    loadout: board.loadoutOf(op.playerId),
    team: board.opsOf(op.playerId),
    uses: board.effectUsesOf(op.playerId),
    round: board.room.round,
    commandPoints: board.playersById[op.playerId]?.commandPoints ?? 0,
    canPay: op.playerId === board.current?.id,
  });
  const resolved =
    attacker && target && selected
      ? resolveEffects({
          kind: selected.mode,
          attacker: sceneOf(attacker, selected.weapon),
          defender: sceneOf(target, selected.mode === "fight" ? defenderWeapon : null),
          inCover,
          obscured,
          picks,
        })
      : null;

  const concealed =
    attacker && selected?.mode === "shoot"
      ? concealedShot(board.playersById[attacker.op.playerId]?.factionId ?? "", attacker.op, selected.weapon)
      : "clear";
  const grenade =
    attacker && selected?.weapon.grenade
      ? board.grenadesOf(attacker.op).find((state) => state.kind === selected.weapon.grenade)
      : undefined;
  /** Disparar obliga a activarse En guardia: al lanzar se corrige la orden que quedó de antes. */
  const engagesOnLaunch = concealed === "pending" && attacker?.op.playerId === board.current?.id;
  const ownRules = resolved?.attacker.weapon.rules ?? selected?.weapon.rules ?? [];
  const asksCoverTerrain =
    selected?.mode === "shoot" &&
    !!target &&
    needsCoverTerrain(target.op.orderState, inCover, ownRules, vantage);
  const hiddenInCover =
    selected?.mode === "shoot" &&
    !!target &&
    isHiddenInCover(target.op.orderState, inCover, ownRules, vantage, coverTerrain);
  const attackRules =
    selected?.mode === "shoot" && target ? withVantage(ownRules, vantage, target.op.orderState) : ownRules;
  const canLaunch =
    !launching &&
    !board.busy &&
    concealed !== "blocked" &&
    !(asksCoverTerrain && !coverTerrain) &&
    (!hiddenInCover || coverExempt) &&
    !grenade?.blocked;

  const firstGap: CombatStep = !attacker ? "attacker" : !selected ? "weapon" : !target ? "target" : "dice";
  const shownStep = STEP_ORDER.indexOf(step) > STEP_ORDER.indexOf(firstGap) ? firstGap : step;

  const goTo = (next: CombatStep) => {
    setDirection(STEP_ORDER.indexOf(next) >= STEP_ORDER.indexOf(shownStep) ? "fx-next" : "fx-prev");
    setStep(next);
  };

  const pickAttacker = (op: OperativeState) => {
    setAttackerId(op.id);
    if (op.id !== attackerId) {
      setVantage(0);
      setPicks({});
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
      setVantage(0);
      setCoverExempt(false);
      setPicks({});
      setCoverTerrain(null);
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
    setVantage(0);
    setPicks({});
    setDirection("fx-next");
    setStep("target");
  };

  const inLaunch = useRef(false);
  const launch = async () => {
    if (!attacker || !target || !selected || !resolved || !canLaunch || live || inLaunch.current) return;
    inLaunch.current = true;
    const base = { attacker, defender: target, weapon: selected.weapon, physical: board.physicalDice, resolved };
    const spread = spreads(ownRules) ? { primaryId: target.op.id, doneIds: [target.op.id] } : undefined;
    if (engagesOnLaunch) board.setOrder(attacker.op, "engage");
    setLaunching(true);
    try {
      await board.createCombat(
        selected.mode === "shoot"
          ? buildShooting({ ...base, inCover, obscured, vantage, coverTerrain, spread })
          : buildFight({ ...base, defenderWeapon }),
        resolved.uses,
      );
    } catch (err: unknown) {
      onError(actionErrorText(err, "No se lanzaron los dados. Revisa la conexión y repítelo."));
    } finally {
      inLaunch.current = false;
      setLaunching(false);
    }
  };

  const nextInSpread = (op: OperativeState, against: Pick<SpreadShot, "inCover" | "obscured">) => {
    const shooter = asFighter(standing(outcome?.attackerId ?? null));
    const weapon = shooter?.template.weapons.find((w) => w.kind === "ranged" && w.name === outcome?.weaponName);
    if (!shooter || !weapon || !outcome?.spread) return null;
    const { primaryId, doneIds } = outcome.spread;
    const spread = { primaryId, doneIds: [...doneIds, op.id] };
    const defender = { op, template: board.templateOf(op) };
    const effects: ResolvedEffects = resolveEffects({
      kind: "shoot",
      attacker: sceneOf(shooter, weapon),
      defender: sceneOf(defender, null),
      ...against,
      spread,
      picks,
    });
    return { shooter, weapon, defender, spread, effects };
  };

  /** El mismo disparo contra otro blanco: no gasta otra activación. */
  const spreadTo = async (
    op: OperativeState,
    against: {
      inCover: boolean;
      obscured: boolean;
      vantage: VantageDrop;
      coverTerrain?: CoverTerrain | null;
      vantageCover?: boolean;
    },
  ) => {
    const next = nextInSpread(op, against);
    if (!next) return;
    setLaunching(true);
    try {
      await board.createCombat(
        buildShooting({
          attacker: next.shooter,
          defender: next.defender,
          weapon: next.weapon,
          physical: board.physicalDice,
          ...against,
          spread: next.spread,
          resolved: next.effects,
        }),
        next.effects.uses,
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
  const tracked = useRef<Omit<CombatOutcome, "tokens"> | null>(null);
  const beforeResolving = useRef<BoardState | null>(null);
  useLayoutEffect(() => {
    if (live) {
      beforeResolving.current = board;
      if (tracked.current?.combatId !== live.id) {
        tracked.current = {
          combatId: live.id,
          weaponName: live.weaponName,
          attackerId: live.attackerOperativeId,
          defenderId: live.defenderOperativeId,
          attackerBefore: woundsOf(live.attackerOperativeId),
          defenderBefore: woundsOf(live.defenderOperativeId),
          replyDamage: 0,
          spread: spreadOf(live),
        };
        setOutcome(null);
        setFreeRoll(false);
      }
      return;
    }
    if (tracked.current && combat?.id === tracked.current.combatId && combat.status === "resolved") {
      if (isDiscarded(combat)) onNotice(`Tirada con ${combat.weaponName} descartada, sin daño`);
      else {
        setOutcome({
          ...tracked.current,
          replyDamage: replyDamage(combat),
          tokens: combatTokens(combat, beforeResolving.current ?? board),
        });
      }
    }
    tracked.current = null;
  });

  const shownId = live?.id ?? outcome?.combatId ?? null;
  const fighting = combat !== null && [combat.attackerPlayerId, combat.defenderPlayerId].includes(board.current?.id ?? "");
  const stageOpen = shownId !== null && (stage?.combatId === shownId ? stage.open : fighting);

  const restart = () => {
    setOutcome(null);
    setTargetId(null);
    setInCover(false);
    setObscured(false);
    setVantage(0);
    setCoverExempt(false);
    setPicks({});
    setCoverTerrain(null);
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
    grenade,
    targets,
    target,
    defenderWeapons,
    defenderWeapon,
    setDefenderWeaponId,
    inCover,
    setInCover,
    vantage,
    setVantage,
    attackRules,
    resolved,
    pickEffect: (key: string, value: boolean | string) => setPicks((prev) => ({ ...prev, [key]: value })),
    /** Lo contestado sobre un blanco no vale para el siguiente. */
    clearTargetPicks: () =>
      setPicks((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => key.startsWith("attacker:")))),
    rulesInSpread: (op: OperativeState, against: Pick<SpreadShot, "inCover" | "obscured">) =>
      nextInSpread(op, against)?.effects.attacker.weapon.rules ?? [],
    effectsInSpread: (op: OperativeState, against: Pick<SpreadShot, "inCover" | "obscured">) =>
      nextInSpread(op, against)?.effects.choices ?? [],
    hiddenInCover,
    asksCoverTerrain,
    coverTerrain,
    setCoverTerrain,
    coverExempt,
    setCoverExempt,
    obscured,
    setObscured,
    pickAttacker,
    pickWeapon,
    pickTarget,
    openWith,
    launch,
    launching,
    canLaunch,
    concealed,
    engagesOnLaunch,
    spreadTo,
    endSpread: () => setOutcome((prev) => (prev ? { ...prev, spread: null } : prev)),
    live,
    landed: live && landed?.combatId === live.id ? landed.keys : NOTHING_LANDED,
    land: (keys: string[]) => {
      if (!live) return;
      setLanded((prev) => ({
        combatId: live.id,
        keys: new Set([...(prev?.combatId === live.id ? prev.keys : []), ...keys]),
      }));
    },
    stageOpen,
    openStage: () => shownId && setStage({ combatId: shownId, open: true }),
    closeStage: () => {
      if (outcome) setOutcome(null);
      else if (shownId) setStage({ combatId: shownId, open: false });
    },
    outcome,
    restart,
    freeRoll,
    setFreeRoll,
  };
}

export type CombatFlow = ReturnType<typeof useCombatFlow>;
