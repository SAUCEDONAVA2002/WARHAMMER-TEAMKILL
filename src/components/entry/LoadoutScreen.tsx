import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { GRENADE_SPLITS } from "../../data/grenades";
import { FACTION_LOADOUTS, MAX_EQUIPMENT, MAX_UPGRADES, UNIVERSAL_EQUIPMENT, type LoadoutOption } from "../../data/loadouts";
import { isLoadoutComplete, loadoutChoosers, type Loadout } from "../../lib/loadout";
import type { RoomSnapshot } from "../../types/game";
import { LoadoutDetails } from "../board/LoadoutStrip";
import { BottomSheet, HudButton, HudChip } from "../hud";
import { GateHeader } from "./GateHeader";
import { LeaveSheet } from "./LeaveSheet";
import { ActionBar, ErrorNote, TeamDie, WaitingDots } from "./pieces";

/** Pasado este tiempo sin que nadie confirme, cualquiera puede cerrar la selección. */
const UNBLOCK_AFTER_MS = 20_000;
const NOT_CARRIED = "No lo llevo";

interface LoadoutScreenProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  busy: boolean;
  errorMessage: string | null;
  offline: boolean;
  onConfirm: (loadout: Loadout) => void;
  onFinish: () => void;
  onLeaveRoom: () => void;
  onWatchBoard: () => void;
}

export function LoadoutScreen({
  snapshot,
  currentPlayerId,
  busy,
  errorMessage,
  offline,
  onConfirm,
  onFinish,
  onLeaveRoom,
  onWatchBoard,
}: LoadoutScreenProps) {
  const [draft, setDraft] = useState<Loadout>({ choices: {}, equipment: [] });
  /** Lo elegido solo vuelve de la sala cuando se revela: tras recargar no se puede repasar antes. */
  const [sent, setSent] = useState(false);
  const [sheet, setSheet] = useState<"leave" | "finish" | null>(null);
  const [stuckAt, setStuckAt] = useState<number | null>(null);
  const rootRef = useRef<HTMLElement>(null);

  const me = snapshot.players.find((player) => player.id === currentPlayerId && !player.isSpectator);
  const choosers = loadoutChoosers(snapshot.players);
  const confirmed = snapshot.loadouts?.confirmed ?? [];
  const isConfirmed = confirmed.includes(currentPlayerId);
  const isChoosing = !isConfirmed && choosers.some(({ id }) => id === currentPlayerId);
  const factionId = me?.factionId ?? "";
  const canFinish = me !== undefined && !isChoosing && (me.isHost || stuckAt === confirmed.length);
  const isComplete = isLoadoutComplete(factionId, draft);
  const factionChoices = FACTION_LOADOUTS[factionId]?.choices ?? [];
  /** Nombres ya tomados en las otras elecciones que no admiten repetir. */
  const takenElsewhere = (choiceId: string) =>
    new Set(
      factionChoices.flatMap(({ id, noRepeat, options }) => {
        const picked = noRepeat && id !== choiceId ? options.find((option) => option.id === draft.choices[id]) : undefined;
        return picked && picked.name !== NOT_CARRIED ? [picked.name] : [];
      }),
    );
  const missingChoice = factionChoices.some(({ id }) => draft.choices[id] === undefined);
  const count = draft.equipment.length;
  const upgradeGroups = FACTION_LOADOUTS[factionId]?.upgrades;
  const upgrades = draft.upgrades ?? [];

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setStuckAt(confirmed.length), UNBLOCK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [confirmed.length]);

  const toggle = (id: string) =>
    setDraft((prev) => ({
      ...prev,
      equipment: prev.equipment.includes(id) ? prev.equipment.filter((item) => item !== id) : [...prev.equipment, id],
    }));

  const toggleUpgrade = (id: string) =>
    setDraft((prev) => {
      const taken = prev.upgrades ?? [];
      return { ...prev, upgrades: taken.includes(id) ? taken.filter((item) => item !== id) : [...taken, id] };
    });

  const choose = (id: string, optionId: string) =>
    setDraft((prev) => ({ ...prev, choices: { ...prev.choices, [id]: optionId } }));

  const equipmentList = (title: string, options: readonly LoadoutOption[]) => (
    <section aria-label={title}>
      <h2 className="mb-2 text-xl font-bold uppercase leading-none">{title}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {options.map(({ id, name, englishName, text }) => {
          const isIn = draft.equipment.includes(id);
          const splits = isIn ? GRENADE_SPLITS[id] : undefined;
          return (
            <li key={id} className="flex flex-col gap-1.5">
              <button
                type="button"
                aria-pressed={isIn}
                disabled={!isIn && count >= MAX_EQUIPMENT}
                onClick={() => toggle(id)}
                className="en-card hud-cut-sm hud-press w-full flex-1 gap-1 px-3 py-2.5 disabled:opacity-60"
              >
                <span className="flex w-full items-start gap-2">
                  <span className="font-sheet min-w-0 flex-1 text-lg font-bold uppercase leading-tight">
                    {name}
                    <span className="block font-sans text-[13px] font-semibold normal-case text-[var(--dim)]">{englishName}</span>
                  </span>
                  {isIn ? (
                    <span className="fx-pop inline-flex! h-6 w-6 shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--on-accent)]">
                      <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3.5} />
                    </span>
                  ) : null}
                </span>
                <span className="text-sm leading-snug text-[var(--dim)]">{text}</span>
              </button>
              {splits ? (
                <div role="group" aria-label={`Reparto de ${name}`} className="flex flex-wrap gap-1.5">
                  {splits.map((split) => (
                    <HudChip key={split.id} selected={draft.choices[id] === split.id} onClick={() => choose(id, split.id)}>
                      {split.name}
                    </HudChip>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Selección de equipo"
      className="fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] outline-none"
    >
      <GateHeader
        title="Equipo"
        hint="Se elige en secreto. Se revela cuando todos confirman."
        offline={offline}
        onLeave={() => setSheet("leave")}
      />

      <div key={isChoosing ? "choose" : "wait"} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-4">
          {isChoosing ? (
            <>
              {factionChoices.map(({ id, title, hint, options, noRepeat }) => {
                const picked = options.find((option) => option.id === draft.choices[id]);
                const taken = noRepeat ? takenElsewhere(id) : null;
                return (
                  <section key={id} aria-label={title}>
                    <h2 className="text-xl font-bold uppercase leading-none">{title}</h2>
                    <p className="mb-2 mt-1 text-sm leading-snug text-[var(--dim)]">{hint}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((option) => (
                        <HudChip
                          key={option.id}
                          selected={option === picked}
                          disabled={taken?.has(option.name)}
                          className="disabled:opacity-45"
                          onClick={() => choose(id, option.id)}
                        >
                          {option.name}
                        </HudChip>
                      ))}
                    </div>
                    <p role="status" className="mt-2 min-h-10 text-[15px] leading-snug">
                      {picked ? `${picked.name} (${picked.englishName}): ${picked.text}` : "Toca una para leer qué hace."}
                    </p>
                  </section>
                );
              })}
              {upgradeGroups?.map(({ templateId, title, options }) => {
                const picked = options.filter((option) => upgrades.includes(option.id));
                return (
                  <section key={templateId} aria-label={title}>
                    <h2 className="text-xl font-bold uppercase leading-none">{title}</h2>
                    <p className="mb-2 mt-1 text-sm leading-snug text-[var(--dim)]">Hasta {MAX_UPGRADES} distintas para esta batalla.</p>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((option) => {
                        const isIn = upgrades.includes(option.id);
                        return (
                          <HudChip
                            key={option.id}
                            selected={isIn}
                            disabled={!isIn && picked.length >= MAX_UPGRADES}
                            className="disabled:opacity-45"
                            onClick={() => toggleUpgrade(option.id)}
                          >
                            {option.name}
                          </HudChip>
                        );
                      })}
                    </div>
                    <div role="status" className="mt-2 flex min-h-10 flex-col gap-1.5 text-[15px] leading-snug">
                      {picked.length === 0 ? <p>Sin mejoras todavía. Al elegir una aquí se lee qué hace.</p> : null}
                      {picked.map((option) => (
                        <p key={option.id}>{`${option.name} (${option.englishName}): ${option.text}`}</p>
                      ))}
                    </div>
                  </section>
                );
              })}
              {FACTION_LOADOUTS[factionId] ? equipmentList("Equipo de facción", FACTION_LOADOUTS[factionId].equipment) : null}
              {equipmentList("Equipo universal", UNIVERSAL_EQUIPMENT)}
            </>
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {choosers.map((player) => (
                  <li key={player.id} className="hud-panel flex items-center gap-3 px-3 py-2.5">
                    <TeamDie colorHex={player.colorHex} size={24} />
                    <span className="font-sheet min-w-0 flex-1 text-lg font-bold uppercase leading-tight [overflow-wrap:anywhere]">
                      {player.displayName}
                    </span>
                    {confirmed.includes(player.id) ? (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[var(--life)]">
                        <Check aria-hidden="true" className="h-4 w-4" />
                        Listo
                      </span>
                    ) : (
                      <span className="text-sm text-[var(--dim)]">
                        Eligiendo <WaitingDots />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {!isConfirmed ? null : sent ? (
                <section aria-label="Tu selección">
                  <h2 className="text-xl font-bold uppercase leading-none">Tu selección</h2>
                  <LoadoutDetails factionId={factionId} loadout={draft} />
                </section>
              ) : (
                <p className="text-[15px] leading-snug">Tu selección está guardada. La verás cuando se revelen todas.</p>
              )}
            </>
          )}
        </div>
      </div>

      <ActionBar>
        {errorMessage ? <ErrorNote key={errorMessage}>{errorMessage}</ErrorNote> : null}
        {isChoosing ? (
          <>
            <p role="status" className="mb-2 text-center text-[15px] leading-snug text-[var(--dim)]">
              <strong className="tabular-nums text-[var(--text)]">
                {count} de {MAX_EQUIPMENT}
              </strong>{" "}
              {count >= MAX_EQUIPMENT ? "piezas. Quita una para cambiarla." : "piezas. Al confirmar ya no se cambia."}
            </p>
            <HudButton
              tone="primary"
              size="lg"
              className="en-cta w-full"
              disabled={busy || !isComplete}
              icon={<Check aria-hidden="true" className="h-6 w-6" />}
              onClick={() => {
                setSent(true);
                const sent = upgradeGroups ? { ...draft, upgrades } : draft;
                setDraft(sent);
                onConfirm(sent);
              }}
            >
              {busy
                ? "Guardando"
                : missingChoice
                  ? "Faltan tácticas por elegir"
                  : !isComplete
                    ? "Elige el reparto de granadas"
                    : count === 0
                      ? "Confirmar sin equipo"
                      : "Confirmar equipo"}
            </HudButton>
          </>
        ) : (
          <p role="status" className="flex min-h-[44px] items-center justify-center gap-2 text-center text-[15px] font-semibold leading-tight">
            Esperando a que todos confirmen su equipo <WaitingDots />
          </p>
        )}
        {!me ? (
          <HudButton className="w-full" onClick={onWatchBoard}>
            Ver el tablero
          </HudButton>
        ) : canFinish ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => setSheet("finish")}
            className="hud-press mx-auto block min-h-[44px] px-3 text-[15px] font-semibold text-[var(--dim)] underline underline-offset-4"
          >
            Seguir sin esperar
          </button>
        ) : null}
      </ActionBar>

      <BottomSheet open={sheet === "finish"} onClose={() => setSheet(null)} title="¿Seguir sin esperar?">
        <p className="mb-3 text-[15px] leading-snug text-[var(--dim)]">
          Quien no haya confirmado juega sin tácticas ni equipo en la app, y se revela lo que eligieron los demás.
        </p>
        <HudButton
          tone="primary"
          size="lg"
          className="w-full"
          disabled={busy}
          onClick={() => {
            setSheet(null);
            onFinish();
          }}
        >
          Cerrar la selección
        </HudButton>
      </BottomSheet>
      <LeaveSheet open={sheet === "leave"} code={snapshot.room.code} onClose={() => setSheet(null)} onLeave={onLeaveRoom} />
    </section>
  );
}
