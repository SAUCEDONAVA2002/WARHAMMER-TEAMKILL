import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Crosshair,
  Crown,
  Dices,
  Flame,
  Shield,
  Swords,
  X,
  Zap,
} from "lucide-react";
import {
  getEffectiveHit,
  getEffectiveStats,
  isIncapacitated,
  parseWeaponRules,
  resolveMeleeCombat,
  resolveShootingCombat,
  seededRollD6,
} from "../lib/kt24Rules";
import type {
  CombatMode,
  CombatRollState,
  DiceDieResult,
  FactionData,
  OperativeState,
  OperativeTemplate,
  PlayerRecord,
  RoomRecord,
  WeaponProfile,
} from "../types/game";
import {
  DICE_THEME_ORDER,
  DICE_THEMES,
  resolveCombatThemes,
  WarhammerDice3D,
  type DiceTheme,
} from "./WarhammerDice3D";

export interface CombatModalProps {
  open: boolean;
  onClose: () => void;
  room: RoomRecord;
  players: PlayerRecord[];
  operatives: OperativeState[];
  factionsById: Record<string, FactionData>;
  currentPlayerId: string | null;
  initialAttackerOperativeId?: string | null;
  initialWeaponId?: string | null;
  activeCombat: CombatRollState | null;
  onCreateCombat: (
    combat: Omit<CombatRollState, "id" | "roomId" | "createdAt">,
  ) => Promise<void>;
  onResolveCombat: (
    combatId: string,
    resolvedDamage: number,
    hotSelfDamage: number,
  ) => Promise<void>;
  onTriggerClash: (
    attackerName: string,
    attackerPortrait: string,
    defenderName: string,
    defenderPortrait: string,
    weaponName: string,
  ) => void;
}

type ModalTab = CombatMode | "sandbox";

const FALLBACK_MELEE_WEAPON: WeaponProfile = {
  id: "fallback-unarmed",
  name: "Combate improvisado",
  kind: "melee",
  atk: 3,
  hit: 4,
  dmgNormal: 2,
  dmgCrit: 3,
  rules: [],
};

function createCombatSeed(roomCode: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${roomCode}-${Date.now()}-${rand}`;
}

function buildSandboxRoll(
  seed: string,
  count: number,
  hit: number,
  versus: boolean,
  rollId: number,
): {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
} {
  const atkRaw = seededRollD6(`${seed}:atk`, count);
  const attackDice: DiceDieResult[] = atkRaw.map((value, idx) => ({
    id: `sb-atk-${rollId}-${idx}`,
    value,
    isCrit: value === 6,
    isSuccess: value >= hit,
    cancelledBy: null,
  }));

  if (!versus) {
    return { attackDice, defenseDice: [] };
  }

  const defRaw = seededRollD6(`${seed}:def`, 3);
  const defenseDice: DiceDieResult[] = defRaw.map((value, idx) => ({
    id: `sb-def-${rollId}-${idx}`,
    value,
    isCrit: value === 6,
    isSuccess: value >= 3,
    cancelledBy: null,
  }));

  for (const def of defenseDice) {
    if (!def.isSuccess) continue;
    const target = def.isCrit
      ? attackDice.find((a) => a.isCrit && !a.cancelledBy) ??
        attackDice.find((a) => a.isSuccess && !a.cancelledBy)
      : attackDice.find((a) => a.isSuccess && !a.isCrit && !a.cancelledBy);
    if (target) {
      target.cancelledBy = def.id;
    }
  }

  return { attackDice, defenseDice };
}

export function CombatModal({
  open,
  onClose,
  room,
  players,
  operatives,
  factionsById,
  currentPlayerId,
  initialAttackerOperativeId,
  initialWeaponId,
  activeCombat,
  onCreateCombat,
  onResolveCombat,
  onTriggerClash,
}: CombatModalProps) {
  const playersById = useMemo(() => {
    const map: Record<string, PlayerRecord> = {};
    for (const p of players) {
      map[p.id] = p;
    }
    return map;
  }, [players]);

  const getTemplate = useMemo(() => {
    return (op: OperativeState | undefined): OperativeTemplate | null => {
      if (!op) return null;
      const owner = playersById[op.playerId];
      if (!owner) return null;
      const faction = factionsById[owner.factionId];
      if (!faction) return null;
      return faction.operatives.find((t) => t.id === op.templateId) ?? null;
    };
  }, [factionsById, playersById]);

  const standingOperatives = useMemo(
    () => operatives.filter((op) => !isIncapacitated(op.maxWounds, op.damage)),
    [operatives],
  );

  const [tab, setTab] = useState<ModalTab>("shoot");
  const [attackerId, setAttackerId] = useState<string>("");
  const [weaponId, setWeaponId] = useState<string>("");
  const [defenderId, setDefenderId] = useState<string>("");
  const [defenderWeaponId, setDefenderWeaponId] = useState<string>("");
  const [inCover, setInCover] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sandboxCount, setSandboxCount] = useState(4);
  const [sandboxHit, setSandboxHit] = useState(3);
  const [sandboxVersus, setSandboxVersus] = useState(true);
  const [sandboxAttackerTheme, setSandboxAttackerTheme] = useState<DiceTheme>(() => {
    const me = currentPlayerId ? playersById[currentPlayerId] : players[0];
    return resolveCombatThemes({
      attackerSlot: me?.teamSlot,
      attackerColor: me?.colorHex,
    }).attackerTheme;
  });
  const [sandboxDefenderTheme, setSandboxDefenderTheme] = useState<DiceTheme>(() => {
    const me = currentPlayerId ? playersById[currentPlayerId] : players[0];
    const rival = players.find((p) => p.id !== me?.id);
    return resolveCombatThemes({
      attackerSlot: me?.teamSlot,
      attackerColor: me?.colorHex,
      defenderSlot: rival?.teamSlot,
      defenderColor: rival?.colorHex,
    }).defenderTheme;
  });
  const [sandboxSeed, setSandboxSeed] = useState("sandbox-init");
  const [sandboxRollKey, setSandboxRollKey] = useState(1);
  const [sandboxRoll, setSandboxRoll] = useState<{
    attackDice: DiceDieResult[];
    defenseDice: DiceDieResult[];
  }>(() => buildSandboxRoll("sandbox-init", 4, 3, true, 1));

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);

    if (activeCombat && activeCombat.status !== "resolved") {
      setTab(activeCombat.mode);
      return;
    }

    const defaultAttacker =
      standingOperatives.find((op) => op.id === initialAttackerOperativeId) ??
      standingOperatives.find((op) => op.playerId === currentPlayerId) ??
      standingOperatives[0];

    if (defaultAttacker) {
      setAttackerId(defaultAttacker.id);
      const tpl = getTemplate(defaultAttacker);
      const matchedWeapon =
        tpl?.weapons.find((w) => w.id === initialWeaponId) ?? tpl?.weapons[0];
      if (matchedWeapon) {
        setWeaponId(matchedWeapon.id);
        setTab(matchedWeapon.kind === "melee" ? "fight" : "shoot");
      }

      const rival =
        standingOperatives.find(
          (op) => op.playerId !== defaultAttacker.playerId,
        ) ??
        standingOperatives.find((op) => op.id !== defaultAttacker.id);
      if (rival) {
        setDefenderId(rival.id);
      } else {
        setDefenderId("");
      }
    } else {
      setTab("sandbox");
    }
  }, [
    open,
    activeCombat,
    initialAttackerOperativeId,
    initialWeaponId,
    currentPlayerId,
    standingOperatives,
    getTemplate,
  ]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const attackerOp = useMemo(
    () => operatives.find((op) => op.id === attackerId),
    [operatives, attackerId],
  );
  const attackerTemplate = getTemplate(attackerOp);

  const availableWeapons = useMemo(() => {
    if (!attackerTemplate) return [];
    if (tab === "sandbox") return attackerTemplate.weapons;
    const preferredKind = tab === "fight" ? "melee" : "ranged";
    const matching = attackerTemplate.weapons.filter(
      (w) => w.kind === preferredKind,
    );
    return matching.length > 0 ? matching : attackerTemplate.weapons;
  }, [attackerTemplate, tab]);

  useEffect(() => {
    if (availableWeapons.length === 0) return;
    if (!availableWeapons.some((w) => w.id === weaponId)) {
      setWeaponId(availableWeapons[0].id);
    }
  }, [availableWeapons, weaponId]);

  const selectedWeapon = useMemo(
    () =>
      availableWeapons.find((w) => w.id === weaponId) ??
      availableWeapons[0] ??
      null,
    [availableWeapons, weaponId],
  );

  const candidateDefenders = useMemo(() => {
    if (!attackerOp) return standingOperatives;
    const rivals = standingOperatives.filter(
      (op) => op.playerId !== attackerOp.playerId,
    );
    if (rivals.length > 0) return rivals;
    return standingOperatives.filter((op) => op.id !== attackerOp.id);
  }, [attackerOp, standingOperatives]);

  useEffect(() => {
    if (candidateDefenders.length === 0) {
      setDefenderId("");
      return;
    }
    if (!candidateDefenders.some((op) => op.id === defenderId)) {
      setDefenderId(candidateDefenders[0].id);
    }
  }, [candidateDefenders, defenderId]);

  const defenderOp = useMemo(
    () => operatives.find((op) => op.id === defenderId),
    [operatives, defenderId],
  );
  const defenderTemplate = getTemplate(defenderOp);

  const defenderMeleeWeapons = useMemo(() => {
    if (!defenderTemplate) return [FALLBACK_MELEE_WEAPON];
    const melees = defenderTemplate.weapons.filter((w) => w.kind === "melee");
    return melees.length > 0 ? melees : [FALLBACK_MELEE_WEAPON];
  }, [defenderTemplate]);

  useEffect(() => {
    if (!defenderMeleeWeapons.some((w) => w.id === defenderWeaponId)) {
      setDefenderWeaponId(defenderMeleeWeapons[0].id);
    }
  }, [defenderMeleeWeapons, defenderWeaponId]);

  const selectedDefenderWeapon = useMemo(
    () =>
      defenderMeleeWeapons.find((w) => w.id === defenderWeaponId) ??
      defenderMeleeWeapons[0],
    [defenderMeleeWeapons, defenderWeaponId],
  );

  const attackerStats = useMemo(
    () =>
      attackerOp && attackerTemplate
        ? getEffectiveStats(attackerTemplate, attackerOp)
        : null,
    [attackerOp, attackerTemplate],
  );

  const defenderStats = useMemo(
    () =>
      defenderOp && defenderTemplate
        ? getEffectiveStats(defenderTemplate, defenderOp)
        : null,
    [defenderOp, defenderTemplate],
  );

  const parsedSelectedRules = useMemo(
    () => parseWeaponRules(selectedWeapon?.rules ?? []),
    [selectedWeapon],
  );

  const isViewingActiveCombat =
    activeCombat !== null && activeCombat.status !== "resolved" && tab !== "sandbox";

  const activeAttackerOp = useMemo(
    () =>
      activeCombat
        ? operatives.find((op) => op.id === activeCombat.attackerOperativeId)
        : undefined,
    [activeCombat, operatives],
  );

  const activeDefenderOp = useMemo(
    () =>
      activeCombat
        ? operatives.find((op) => op.id === activeCombat.defenderOperativeId)
        : undefined,
    [activeCombat, operatives],
  );

  const activeAttackerPlayer = activeCombat
    ? playersById[activeCombat.attackerPlayerId]
    : undefined;
  const activeDefenderPlayer = activeCombat
    ? playersById[activeCombat.defenderPlayerId]
    : undefined;
  const activeCombatThemes = useMemo(
    () =>
      resolveCombatThemes({
        attackerSlot: activeAttackerPlayer?.teamSlot,
        defenderSlot: activeDefenderPlayer?.teamSlot,
        attackerColor: activeAttackerPlayer?.colorHex,
        defenderColor: activeDefenderPlayer?.colorHex,
      }),
    [activeAttackerPlayer, activeDefenderPlayer],
  );

  const handleRollSandbox = (nextVersus = sandboxVersus) => {
    const nextSeed = createCombatSeed("demo");
    const nextRollKey = sandboxRollKey + 1;
    setSandboxSeed(nextSeed);
    setSandboxRollKey(nextRollKey);
    setSandboxRoll(buildSandboxRoll(nextSeed, sandboxCount, sandboxHit, nextVersus, nextRollKey));
  };

  const handleSelectSandboxAttackerTheme = (theme: DiceTheme) => {
    setSandboxAttackerTheme(theme);
    if (sandboxDefenderTheme === theme) {
      const nextDef =
        DICE_THEME_ORDER.find((candidate) => candidate !== theme) ?? "orange";
      setSandboxDefenderTheme(nextDef);
    }
  };

  const handleSelectSandboxDefenderTheme = (theme: DiceTheme) => {
    if (theme === sandboxAttackerTheme) {
      setSandboxAttackerTheme(sandboxDefenderTheme);
    }
    setSandboxDefenderTheme(theme);
  };

  const handleClash = () => {
    if (!attackerOp || !defenderOp || !selectedWeapon) return;
    onTriggerClash(
      attackerOp.customName || attackerTemplate?.name || "Atacante",
      attackerOp.portraitUrl || attackerTemplate?.portraitUrl || "",
      defenderOp.customName || defenderTemplate?.name || "Defensor",
      defenderOp.portraitUrl || defenderTemplate?.portraitUrl || "",
      selectedWeapon.name,
    );
  };

  const handleLaunchCombat = async () => {
    if (!attackerOp || !defenderOp || !attackerTemplate || !defenderTemplate || !selectedWeapon) {
      setErrorMsg("Selecciona atacante, arma y objetivo rival antes de lanzar.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const seed = createCombatSeed(room.code);
      const atkStats = getEffectiveStats(attackerTemplate, attackerOp);
      const defStats = getEffectiveStats(defenderTemplate, defenderOp);

      if (tab === "shoot") {
        const defenderRulesText = [
          ...defenderTemplate.rules.map((r) => r.name),
          ...defenderTemplate.weapons.flatMap((w) => [w.name, ...w.rules]),
        ];
        const defenderHasStormShield = defenderRulesText.some((entry) =>
          /escudo|shield/i.test(entry),
        );

        const resolution = resolveShootingCombat({
          seed,
          atk: selectedWeapon.atk,
          hit: selectedWeapon.hit,
          dmgNormal: selectedWeapon.dmgNormal,
          dmgCrit: selectedWeapon.dmgCrit,
          save: defenderTemplate.save,
          rules: selectedWeapon.rules,
          attackerWounded: atkStats.wounded,
          inCover,
          obscured,
          defenderHasStormShield,
          defenderRules: defenderRulesText,
        });

        await onCreateCombat({
          mode: "shoot",
          attackerPlayerId: attackerOp.playerId,
          defenderPlayerId: defenderOp.playerId,
          attackerOperativeId: attackerOp.id,
          defenderOperativeId: defenderOp.id,
          weaponName: selectedWeapon.name,
          weaponRules: selectedWeapon.rules,
          seed,
          hitThreshold: resolution.hitThreshold,
          critThreshold: resolution.critThreshold,
          saveThreshold: resolution.saveThreshold,
          dmgNormal: resolution.dmgNormal,
          dmgCrit: resolution.dmgCrit,
          piercing: resolution.piercingApplied,
          inCover: resolution.inCover,
          obscured: resolution.obscured,
          attackDice: resolution.attackDice,
          defenseDice: resolution.defenseDice,
          hotRoll: resolution.hotRoll,
          resolvedDamage: resolution.resolvedDamage,
          hasCriticalBanner: resolution.hasCriticalBanner,
          status: "defense_ready",
        });
      } else {
        const resolution = resolveMeleeCombat({
          seed,
          attacker: {
            atk: selectedWeapon.atk,
            hit: selectedWeapon.hit,
            dmgNormal: selectedWeapon.dmgNormal,
            dmgCrit: selectedWeapon.dmgCrit,
            rules: selectedWeapon.rules,
            wounded: atkStats.wounded,
            woundsRemaining: atkStats.remainingWounds,
          },
          defender: {
            atk: selectedDefenderWeapon.atk,
            hit: selectedDefenderWeapon.hit,
            dmgNormal: selectedDefenderWeapon.dmgNormal,
            dmgCrit: selectedDefenderWeapon.dmgCrit,
            rules: selectedDefenderWeapon.rules,
            wounded: defStats.wounded,
            woundsRemaining: defStats.remainingWounds,
          },
        });

        await onCreateCombat({
          mode: "fight",
          attackerPlayerId: attackerOp.playerId,
          defenderPlayerId: defenderOp.playerId,
          attackerOperativeId: attackerOp.id,
          defenderOperativeId: defenderOp.id,
          weaponName: selectedWeapon.name,
          weaponRules: selectedWeapon.rules,
          seed,
          hitThreshold: resolution.attackerHitThreshold,
          critThreshold: resolution.attackerCritThreshold,
          saveThreshold: resolution.defenderHitThreshold,
          dmgNormal: selectedWeapon.dmgNormal,
          dmgCrit: selectedWeapon.dmgCrit,
          piercing: 0,
          inCover: false,
          obscured: false,
          attackDice: resolution.attackDice,
          defenseDice: resolution.defenseDice,
          hotRoll: null,
          meleePairs: resolution.meleePairs,
          resolvedDamage: resolution.resolvedDamage,
          hasCriticalBanner: resolution.hasCriticalBanner,
          status: "defense_ready",
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo iniciar la tirada de combate.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyAndClose = async () => {
    if (!activeCombat) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const hotSelfDamage = activeCombat.hotRoll?.triggered
        ? activeCombat.hotRoll.selfDamage
        : 0;
      await onResolveCombat(
        activeCombat.id,
        activeCombat.resolvedDamage,
        hotSelfDamage,
      );
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Error al aplicar el daño del combate.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const sandboxSuccesses = sandboxRoll.attackDice.filter(
    (d) => d.isSuccess && !d.cancelledBy,
  ).length;
  const sandboxCrits = sandboxRoll.attackDice.filter(
    (d) => d.isCrit && !d.cancelledBy,
  ).length;
  const sandboxDefSuccesses = sandboxRoll.defenseDice.filter((d) => d.isSuccess).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combat-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3">
          <div className="min-w-0">
            <h2
              id="combat-modal-title"
              className="font-sheet break-words text-base font-black uppercase leading-tight tracking-wider text-[var(--text)] sm:text-xl"
            >
              Resolución de combate 3D
            </h2>
            <p className="text-xs text-[var(--dim)]">
              Sala {room.code} · Punto de inflexión {room.round}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent-text)]"
            aria-label="Cerrar modal de combate"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <nav
          className="grid grid-cols-3 gap-1.5 border-b border-[var(--border)] bg-[var(--surface-2)] p-2"
          aria-label="Modo de combate"
        >
          <button
            type="button"
            disabled={isViewingActiveCombat && activeCombat?.mode !== "shoot"}
            onClick={() => setTab("shoot")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded px-2 text-xs font-black uppercase tracking-wider transition-colors sm:text-sm ${
              tab === "shoot"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)] disabled:opacity-40"
            }`}
          >
            <Crosshair className="h-4 w-4" />
            Disparo
          </button>
          <button
            type="button"
            disabled={isViewingActiveCombat && activeCombat?.mode !== "fight"}
            onClick={() => setTab("fight")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded px-2 text-xs font-black uppercase tracking-wider transition-colors sm:text-sm ${
              tab === "fight"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)] disabled:opacity-40"
            }`}
          >
            <Swords className="h-4 w-4" />
            Combate
          </button>
          <button
            type="button"
            onClick={() => setTab("sandbox")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded px-2 text-xs font-black uppercase tracking-wider transition-colors sm:text-sm ${
              tab === "sandbox"
                ? "bg-[var(--amber)] text-[var(--bg)]"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <Dices className="h-4 w-4" />
            Dado 3D
          </button>
        </nav>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {errorMsg && (
            <div
              role="alert"
              className="mb-3 flex items-center gap-2 rounded border border-[var(--danger)] bg-[var(--danger)]/20 px-3 py-2 text-xs font-bold text-[var(--danger-text)]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {tab === "sandbox" ? (
            <div className="space-y-4">
              <div className="space-y-3 rounded border border-[var(--border)] bg-[var(--bg)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[13px] font-black uppercase tracking-wider text-[var(--amber)] sm:text-sm">
                      Prueba rápida de dado Warhammer 3D
                    </h3>
                    <p className="text-xs text-[var(--dim)]">
                      Previsualiza los 4 colores de jugador y tiradas enfrentadas sin afectar la partida.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--dim)]">
                      Dados
                      <select
                        value={sandboxCount}
                        onChange={(e) => {
                          const nextCount = Number(e.target.value);
                          const nextSeed = createCombatSeed("demo");
                          const nextRollKey = sandboxRollKey + 1;
                          setSandboxCount(nextCount);
                          setSandboxSeed(nextSeed);
                          setSandboxRollKey(nextRollKey);
                          setSandboxRoll(
                            buildSandboxRoll(
                              nextSeed,
                              nextCount,
                              sandboxHit,
                              sandboxVersus,
                              nextRollKey,
                            ),
                          );
                        }}
                        className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 text-sm font-black text-[var(--text)]"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n}D6
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--dim)]">
                      Éxito
                      <select
                        value={sandboxHit}
                        onChange={(e) => {
                          const nextHit = Number(e.target.value);
                          setSandboxHit(nextHit);
                          setSandboxRoll(
                            buildSandboxRoll(
                              sandboxSeed,
                              sandboxCount,
                              nextHit,
                              sandboxVersus,
                              sandboxRollKey,
                            ),
                          );
                        }}
                        className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 text-sm font-black text-[var(--text)]"
                      >
                        {[2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n}+
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      aria-pressed={sandboxVersus}
                      onClick={() => {
                        const next = !sandboxVersus;
                        setSandboxVersus(next);
                        handleRollSandbox(next);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded border px-3 text-xs font-black uppercase tracking-wider transition-colors ${
                        sandboxVersus
                          ? "border-[var(--amber)] bg-[var(--amber)]/20 text-[var(--amber)]"
                          : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--dim)] hover:text-[var(--text)]"
                      }`}
                    >
                      <Swords className="h-4 w-4" />
                      Vs Defensa
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRollSandbox()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[var(--accent)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:brightness-110"
                    >
                      <Dices className="h-4 w-4" />
                      Lanzar dados
                    </button>
                  </div>
                </div>

                <div className="space-y-2 border-t border-[var(--border)]/60 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-black uppercase tracking-wider text-[var(--dim)]">
                      {sandboxVersus ? "Atacante:" : "Color dado:"}
                    </span>
                    {DICE_THEME_ORDER.map((themeId) => {
                      const theme = DICE_THEMES[themeId];
                      const selected = sandboxAttackerTheme === themeId;
                      return (
                        <button
                          key={`atk-theme-${themeId}`}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleSelectSandboxAttackerTheme(themeId)}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-2.5 text-xs font-bold transition-colors ${
                            selected
                              ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--text)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span
                            className="inline-block h-4 w-4 shrink-0 rounded-[4px] border border-black/50"
                            style={{ backgroundColor: theme.swatchHex }}
                          />
                          <span>{theme.label.split(" ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {sandboxVersus && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] font-black uppercase tracking-wider text-[var(--dim)]">
                        Defensor:
                      </span>
                      {DICE_THEME_ORDER.map((themeId) => {
                        const theme = DICE_THEMES[themeId];
                        const selected = sandboxDefenderTheme === themeId;
                        return (
                          <button
                            key={`def-theme-${themeId}`}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSelectSandboxDefenderTheme(themeId)}
                            className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-2.5 text-xs font-bold transition-colors ${
                              selected
                                ? "border-[var(--life)] bg-[var(--surface-2)] text-[var(--text)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] hover:text-[var(--text)]"
                            }`}
                          >
                            <span
                              className="inline-block h-4 w-4 shrink-0 rounded-[4px] border border-black/50"
                              style={{ backgroundColor: theme.swatchHex }}
                            />
                            <span>{theme.label.split(" ")[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <WarhammerDice3D
                mode="combat"
                dice={sandboxRoll.attackDice}
                defenseDice={sandboxRoll.defenseDice}
                attackerDiceTheme={sandboxAttackerTheme}
                defenderDiceTheme={sandboxDefenderTheme}
                seed={sandboxSeed}
                rollKey={sandboxRollKey}
                label={
                  sandboxVersus
                    ? `Duelo 3D (${sandboxCount}D6 a ${sandboxHit}+ vs 3D6)`
                    : `Prueba rápida (${sandboxCount}D6 a ${sandboxHit}+)`
                }
              />

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-2">
                  <div className="text-[11px] font-bold uppercase text-[var(--dim)]">
                    Ataque
                  </div>
                  <div className="text-base font-black tabular-nums text-[var(--text)]">
                    {sandboxRoll.attackDice.map((d) => d.value).join(" · ")}
                  </div>
                </div>
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-2">
                  <div className="text-[11px] font-bold uppercase text-[var(--dim)]">
                    {sandboxVersus ? "Éxitos / Salv." : `Éxitos (${sandboxHit}+)`}
                  </div>
                  <div className="text-base font-black tabular-nums text-[var(--life)]">
                    {sandboxVersus
                      ? `${sandboxSuccesses} / ${sandboxDefSuccesses}`
                      : sandboxSuccesses}
                  </div>
                </div>
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-2">
                  <div className="text-[11px] font-bold uppercase text-[var(--dim)]">
                    Críticos (6)
                  </div>
                  <div className="text-base font-black tabular-nums text-[var(--amber)]">
                    {sandboxCrits}
                  </div>
                </div>
              </div>
            </div>
          ) : isViewingActiveCombat && activeCombat ? (
            <div className="space-y-4">
              {activeCombat.hasCriticalBanner && (
                <div
                  className={`flex items-center justify-center gap-2 rounded border-2 px-4 py-2.5 text-center text-sm font-black uppercase tracking-widest animate-crit-banner sm:text-base ${
                    activeCombat.hasCriticalBanner === "attack"
                      ? "border-[var(--amber)] bg-[var(--amber)]/20 text-[var(--amber)]"
                      : "border-[var(--life)] bg-[var(--heal)]/25 text-[var(--life)]"
                  }`}
                >
                  {activeCombat.hasCriticalBanner === "attack" ? (
                    <Crown className="h-5 w-5" />
                  ) : (
                    <Shield className="h-5 w-5" />
                  )}
                  {activeCombat.hasCriticalBanner === "attack"
                    ? "¡ÉXITO CRÍTICO!"
                    : "¡DEFENSA CRÍTICA!"}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <div>
                  <span className="font-bold uppercase text-[var(--dim)]">Atacante: </span>
                  <strong className="text-[var(--text)]">
                    {activeAttackerOp?.customName || "Agente"}
                  </strong>{" "}
                  <span className="text-[var(--accent-text)]">
                    ({activeCombat.weaponName})
                  </span>
                </div>
                <div>
                  <span className="font-bold uppercase text-[var(--dim)]">Objetivo: </span>
                  <strong className="text-[var(--text)]">
                    {activeDefenderOp?.customName || "Rival"}
                  </strong>
                </div>
                <div className="flex flex-wrap gap-1.5 tabular-nums">
                  <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-bold text-[var(--dim)]">
                    IMP {activeCombat.hitThreshold}+
                  </span>
                  <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-bold text-[var(--dim)]">
                    DAÑ {activeCombat.dmgNormal}/{activeCombat.dmgCrit}
                  </span>
                  {activeCombat.mode === "shoot" && (
                    <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-bold text-[var(--dim)]">
                      SAL {activeCombat.saveThreshold}+
                    </span>
                  )}
                  {activeCombat.piercing > 0 && (
                    <span className="rounded bg-[var(--danger)]/20 px-2 py-0.5 font-bold text-[var(--danger-text)]">
                      Penetración {activeCombat.piercing}
                    </span>
                  )}
                  {activeCombat.inCover && (
                    <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-bold text-[var(--amber)]">
                      Cobertura
                    </span>
                  )}
                  {activeCombat.obscured && (
                    <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-bold text-[var(--amber)]">
                      Oscurecido
                    </span>
                  )}
                </div>
              </div>

              <WarhammerDice3D
                mode="combat"
                dice={activeCombat.attackDice}
                defenseDice={activeCombat.defenseDice}
                hotRoll={activeCombat.hotRoll}
                hasCriticalBanner={activeCombat.hasCriticalBanner}
                attackerSlot={activeAttackerPlayer?.teamSlot}
                defenderSlot={activeDefenderPlayer?.teamSlot}
                attackerColor={activeAttackerPlayer?.colorHex}
                defenderColor={activeDefenderPlayer?.colorHex}
                seed={activeCombat.seed}
                rollKey={activeCombat.id}
                label={
                  activeCombat.mode === "shoot"
                    ? `Disparo: ${activeCombat.weaponName}`
                    : `Cuerpo a cuerpo: ${activeCombat.weaponName}`
                }
              />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-[var(--accent-text)]">
                    <span>Dados de ataque ({activeCombat.attackDice.length})</span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--dim)]">
                      <span
                        className="inline-block h-3 w-3 rounded-[3px] border border-black/50"
                        style={{
                          backgroundColor: DICE_THEMES[activeCombatThemes.attackerTheme].swatchHex,
                        }}
                      />
                      {DICE_THEMES[activeCombatThemes.attackerTheme].label.split(" ")[0]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCombat.attackDice.map((die) => (
                      <span
                        key={die.id}
                        className={`inline-flex min-w-[34px] items-center justify-center rounded border px-2 py-1 text-xs font-black tabular-nums ${
                          die.cancelledBy
                            ? "border-[var(--danger)] bg-[var(--danger)]/20 text-[var(--danger-text)] line-through"
                            : die.isCrit
                              ? "border-[var(--amber)] bg-[var(--amber)]/25 text-[var(--amber)]"
                              : die.isSuccess
                                ? "border-[var(--life)] bg-[var(--heal)]/25 text-[var(--life)]"
                                : "border-[var(--border)]/60 bg-[var(--surface-2)] text-[var(--dim)] opacity-60"
                        }`}
                      >
                        {die.value}
                        {die.isCrit ? "*" : ""}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wider text-[var(--life)]">
                    <span>
                      {activeCombat.mode === "shoot"
                        ? `Dados de defensa (${activeCombat.defenseDice.length})`
                        : `Dados del defensor (${activeCombat.defenseDice.length})`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--dim)]">
                      <span
                        className="inline-block h-3 w-3 rounded-[3px] border border-black/50"
                        style={{
                          backgroundColor: DICE_THEMES[activeCombatThemes.defenderTheme].swatchHex,
                        }}
                      />
                      {DICE_THEMES[activeCombatThemes.defenderTheme].label.split(" ")[0]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCombat.defenseDice.length === 0 ? (
                      <span className="text-xs text-[var(--dim)]">
                        Sin dados de defensa disponibles
                      </span>
                    ) : (
                      activeCombat.defenseDice.map((die) => (
                        <span
                          key={die.id}
                          className={`inline-flex min-w-[34px] items-center justify-center rounded border px-2 py-1 text-xs font-black tabular-nums ${
                            die.cancelledBy
                              ? "border-[var(--danger)] bg-[var(--danger)]/20 text-[var(--danger-text)] line-through"
                              : die.isCrit
                                ? "border-[var(--amber)] bg-[var(--amber)]/25 text-[var(--amber)]"
                                : die.isSuccess
                                  ? "border-[var(--life)] bg-[var(--heal)]/25 text-[var(--life)]"
                                  : "border-[var(--border)]/60 bg-[var(--surface-2)] text-[var(--dim)] opacity-60"
                          }`}
                        >
                          {die.value}
                          {die.autoRetained ? " (Cob)" : die.isCrit ? "*" : ""}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {activeCombat.hotRoll && (
                <div
                  className={`flex items-center justify-between gap-3 rounded border p-3 ${
                    activeCombat.hotRoll.triggered
                      ? "border-[var(--danger)] bg-[var(--danger)]/20 animate-hot-blink"
                      : "border-[var(--heal)] bg-[var(--heal)]/15"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Flame
                      className={`h-5 w-5 shrink-0 ${
                        activeCombat.hotRoll.triggered
                          ? "text-[var(--danger-text)]"
                          : "text-[var(--life)]"
                      }`}
                    />
                    <div className="text-xs">
                      <div className="font-black uppercase tracking-wider text-[var(--text)]">
                        Sobrecalentamiento: 1D6 = {activeCombat.hotRoll.dieValue} (umbral{" "}
                        {activeCombat.hotRoll.threshold}+)
                      </div>
                      <div className="text-[var(--dim)]">
                        {activeCombat.hotRoll.triggered
                          ? `Fallo térmico: el atacante sufre ${activeCombat.hotRoll.selfDamage} de daño (2x${activeCombat.hotRoll.dieValue}).`
                          : "Arma estabilizada: sin daño propio."}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeCombat.mode === "fight" &&
                activeCombat.meleePairs &&
                activeCombat.meleePairs.length > 0 && (
                  <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="mb-1.5 text-xs font-black uppercase tracking-wider text-[var(--amber)]">
                      Secuencia cuerpo a cuerpo
                    </div>
                    <ul className="space-y-1 text-xs text-[var(--dim)]">
                      {activeCombat.meleePairs.map((step, idx) => (
                        <li
                          key={`${step.dieId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded bg-[var(--surface)] px-2.5 py-1"
                        >
                          <span>
                            <strong className="text-[var(--text)]">
                              {step.actor === "attacker" ? "Atacante" : "Defensor"}
                            </strong>{" "}
                            {step.action === "strike" ? "golpea" : "bloquea"}
                          </span>
                          <span className="font-black tabular-nums text-[var(--amber)]">
                            {step.action === "strike"
                              ? `${step.damageDealt} daño`
                              : "Bloqueado"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--accent)]/70 bg-[var(--bg)] p-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                    Daño neto al objetivo
                  </div>
                  <div className="text-2xl font-black tabular-nums text-[var(--accent-text)]">
                    {activeCombat.resolvedDamage} heridas
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleApplyAndClose}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:brightness-110 disabled:opacity-50"
                >
                  <Shield className="h-4 w-4" />
                  {submitting ? "Aplicando..." : "Aplicar daño y cerrar"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                    Agente atacante
                  </span>
                  <select
                    value={attackerId}
                    onChange={(e) => setAttackerId(e.target.value)}
                    className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold text-[var(--text)]"
                  >
                    {standingOperatives.map((op) => {
                      const owner = playersById[op.playerId];
                      return (
                        <option key={op.id} value={op.id}>
                          {op.customName} ({owner?.displayName ?? "Jugador"})
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                    Objetivo rival
                  </span>
                  <select
                    value={defenderId}
                    onChange={(e) => setDefenderId(e.target.value)}
                    className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold text-[var(--text)]"
                  >
                    {candidateDefenders.length === 0 ? (
                      <option value="">Sin objetivos rivales disponibles</option>
                    ) : (
                      candidateDefenders.map((op) => {
                        const owner = playersById[op.playerId];
                        return (
                          <option key={op.id} value={op.id}>
                            {op.customName} ({owner?.displayName ?? "Rival"})
                          </option>
                        );
                      })
                    )}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                    Arma atacante
                  </span>
                  <select
                    value={selectedWeapon?.id ?? ""}
                    onChange={(e) => setWeaponId(e.target.value)}
                    className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold text-[var(--text)]"
                  >
                    {availableWeapons.map((weapon) => (
                      <option key={weapon.id} value={weapon.id}>
                        {weapon.name} (ATQ {weapon.atk}, IMP{" "}
                        {getEffectiveHit(weapon.hit, Boolean(attackerStats?.wounded))}+, DAÑ{" "}
                        {weapon.dmgNormal}/{weapon.dmgCrit})
                      </option>
                    ))}
                  </select>
                </label>

                {tab === "fight" ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                      Arma cuerpo a cuerpo del defensor
                    </span>
                    <select
                      value={selectedDefenderWeapon.id}
                      onChange={(e) => setDefenderWeaponId(e.target.value)}
                      className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-bold text-[var(--text)]"
                    >
                      {defenderMeleeWeapons.map((weapon) => (
                        <option key={weapon.id} value={weapon.id}>
                          {weapon.name} (ATQ {weapon.atk}, IMP{" "}
                          {getEffectiveHit(weapon.hit, Boolean(defenderStats?.wounded))}+, DAÑ{" "}
                          {weapon.dmgNormal}/{weapon.dmgCrit})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div className="flex flex-col justify-end gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">
                      Modificadores de terreno
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={inCover}
                        onClick={() => setInCover((prev) => !prev)}
                        className={`min-h-[44px] rounded border px-3 text-xs font-black uppercase tracking-wider transition-colors ${
                          inCover
                            ? "border-[var(--amber)] bg-[var(--amber)]/20 text-[var(--amber)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)] hover:text-[var(--text)]"
                        }`}
                      >
                        Cobertura: {inCover ? "sí" : "no"}
                      </button>
                      <button
                        type="button"
                        aria-pressed={obscured}
                        onClick={() => setObscured((prev) => !prev)}
                        className={`min-h-[44px] rounded border px-3 text-xs font-black uppercase tracking-wider transition-colors ${
                          obscured
                            ? "border-[var(--amber)] bg-[var(--amber)]/20 text-[var(--amber)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)] hover:text-[var(--text)]"
                        }`}
                      >
                        Oscurecido: {obscured ? "sí" : "no"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {selectedWeapon && (
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black uppercase tracking-wider text-[var(--text)]">
                      {selectedWeapon.name}
                    </span>
                    <div className="flex flex-wrap gap-2 tabular-nums text-[var(--dim)]">
                      <span>
                        ATQ <strong className="text-[var(--text)]">{selectedWeapon.atk}</strong>
                      </span>
                      <span>
                        IMP{" "}
                        <strong
                          className={
                            attackerStats?.wounded
                              ? "text-[var(--danger-text)]"
                              : "text-[var(--text)]"
                          }
                        >
                          {getEffectiveHit(
                            selectedWeapon.hit,
                            Boolean(attackerStats?.wounded),
                          )}
                          +
                        </strong>
                      </span>
                      <span>
                        DAÑ{" "}
                        <strong className="text-[var(--text)]">
                          {selectedWeapon.dmgNormal}/{selectedWeapon.dmgCrit}
                        </strong>
                      </span>
                      {defenderTemplate && tab === "shoot" && (
                        <span>
                          SAL Rival{" "}
                          <strong className="text-[var(--life)]">
                            {defenderTemplate.save}+
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {selectedWeapon.rules.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedWeapon.rules.map((rule) => (
                        <span
                          key={rule}
                          className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--amber)]"
                        >
                          {rule}
                        </span>
                      ))}
                    </div>
                  )}

                  {parsedSelectedRules.hot && (
                    <p className="mt-2 flex items-center gap-1.5 font-bold text-[var(--danger-text)]">
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                      Sobrecalentamiento activo: se lanzará 1D6 extra al resolver.
                    </p>
                  )}
                  {inCover && parsedSelectedRules.saturate && tab === "shoot" && (
                    <p className="mt-1.5 font-bold text-[var(--amber)]">
                      Saturación anula la retención automática de Cobertura.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={!attackerOp || !defenderOp || !selectedWeapon}
                  onClick={handleClash}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] px-4 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Zap aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
                  Ver el choque (sin tirar)
                </button>

                <button
                  type="button"
                  disabled={
                    submitting ||
                    !attackerOp ||
                    !defenderOp ||
                    !selectedWeapon
                  }
                  onClick={handleLaunchCombat}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-initial"
                >
                  <Dices className="h-5 w-5" />
                  {submitting ? "Lanzando dados 3D..." : "Lanzar dados 3D"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
