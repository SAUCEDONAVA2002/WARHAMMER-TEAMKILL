import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { Box, Check, ChevronLeft, ChevronRight, Crosshair, Minus, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { getEffectiveStats } from "../../lib/kt24Rules";
import { hasMiniature } from "../../lib/miniatureKey";
import type { FactionData, OperativeState, PlayerRecord, WeaponProfile } from "../../types/game";
import { BottomSheet, HudButton, IconButton, SegmentedBar } from "../hud";
import { AgentArt, WoundFxLayer } from "./AgentArt";
import { AGENT_ACTION_TEXT } from "./AgentCard";
import { AgentSheetData, OrderSwitch } from "./AgentSheetData";
import { isHurt, isStanding, resolvePortrait, splitAgentName, type AgentAction } from "./boardUtils";
import { FitText } from "./FitText";
import { StatIcon, type StatKind } from "./icons";
import { Portrait } from "./Portrait";
import type { BoardState } from "./useBoardState";
import { useWoundFx } from "./useWoundFx";

const MiniatureViewer3D = lazy(() =>
  import("../MiniatureViewer3D").then((module) => ({ default: module.MiniatureViewer3D })),
);

const SWIPE_START_PX = 12;
const SWIPE_COMMIT_PX = 56;

function StatRail({ op, board, onOpen3D }: { op: OperativeState; board: BoardState; onOpen3D: () => void }) {
  const template = board.templateOf(op);
  const stats = getEffectiveStats(template, op);
  const slowed = stats.mov < template.mov;
  const rows: Array<{ kind: StatKind; label: string; value: string; base?: string; tone?: string }> = [
    { kind: "lpa", label: "LPA", value: String(stats.apl) },
    {
      kind: "mov",
      label: "MOV",
      value: `${stats.mov}"`,
      base: slowed ? `${template.mov}"` : undefined,
      tone: slowed ? "text-[var(--danger-text)]" : undefined,
    },
    { kind: "salv", label: "SALV", value: `${stats.save}+` },
  ];
  return (
    <div className="flex w-[84px] shrink-0 flex-col gap-1.5 bg-[var(--bg)] p-1.5">
      <dl className="flex flex-[3] flex-col gap-1.5">
        {rows.map(({ kind, label, value, base, tone }, index) => (
          <div
            key={kind}
            className="fx-rail hud-cut-sm flex min-h-0 flex-1 flex-col items-center justify-center bg-[var(--surface)]"
            style={{ "--i": index } as CSSProperties}
          >
            <dt className="flex items-center gap-1 text-[13px] font-bold leading-none text-[var(--dim)]">
              <StatIcon kind={kind} className="h-3.5 w-3.5" />
              {label}
            </dt>
            <dd className={`font-sheet mt-1 text-[42px] font-bold leading-none tabular-nums [@media(max-height:600px)]:mt-0.5 [@media(max-height:600px)]:text-[30px] ${tone ?? ""}`}>
              {base ? <s className="mr-1 text-lg text-[var(--dim)]">{base}</s> : null}
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {hasMiniature(template) ? (
        <button
          type="button"
          aria-label={`Ver a ${op.customName} en 3D`}
          onClick={onOpen3D}
          className="hud-cut-sm hud-press font-sheet flex min-h-11 flex-[0.6] items-center justify-center gap-1.5 bg-[var(--surface-2)] text-xl font-bold"
        >
          <Box aria-hidden="true" className="h-5 w-5 text-[var(--accent-text)]" />
          3D
        </button>
      ) : null}
    </div>
  );
}

const DIAL_IDLE_MS = 900;
/** Un roce no cambia heridas: hay que mantener presionada la barra y luego arrastrar. */
const DIAL_HOLD_MS = 400;
const DIAL_HOLD_SLOP_PX = 8;
const DIAL_STEP_PX = 20;

function WoundDial({
  op,
  editable,
  onSetDamage,
}: {
  op: OperativeState;
  editable: boolean;
  onSetDamage: (damage: number) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const remaining = draft ?? Math.max(0, op.maxWounds - op.damage);
  const low = remaining * 2 <= op.maxWounds;
  const drag = useRef<{ x: number; y: number; lastX: number; base: number; timer: number } | null>(null);
  const [armed, setArmed] = useState(false);
  const commit = () => {
    if (draft !== null) onSetDamage(op.maxWounds - draft);
    setDraft(null);
  };
  const endDrag = () => {
    window.clearTimeout(drag.current?.timer);
    drag.current = null;
    setArmed(false);
  };
  const onHoldStart = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const surface = event.currentTarget;
    const { pointerId, clientX, clientY } = event;
    endDrag();
    const timer = window.setTimeout(() => {
      const start = drag.current;
      if (!start) return;
      start.x = start.lastX;
      surface.setPointerCapture(pointerId);
      navigator.vibrate?.(15);
      setArmed(true);
    }, DIAL_HOLD_MS);
    drag.current = { x: clientX, y: clientY, lastX: clientX, base: remaining, timer };
  };
  const onDragMove = (event: PointerEvent) => {
    const start = drag.current;
    if (!start) return;
    start.lastX = event.clientX;
    if (!armed) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > DIAL_HOLD_SLOP_PX) endDrag();
      return;
    }
    const steps = Math.trunc((event.clientX - start.x) / DIAL_STEP_PX);
    setDraft(Math.min(op.maxWounds, Math.max(0, start.base + steps)));
  };
  const onDragEnd = () => {
    const wasArmed = armed;
    endDrag();
    if (wasArmed) commit();
  };
  const onDragCancel = () => {
    endDrag();
    setDraft(null);
  };
  useEffect(() => () => window.clearTimeout(drag.current?.timer), []);
  const latestCommit = useRef(commit);
  latestCommit.current = commit;
  // Un lector de pantalla mueve la barra sin puntero ni teclado: se guarda al quedarse quieta.
  useEffect(() => {
    if (draft === null || armed) return;
    const timer = window.setTimeout(() => latestCommit.current(), DIAL_IDLE_MS);
    return () => window.clearTimeout(timer);
  }, [draft, armed]);
  return (
    <div className="flex items-center gap-3">
      <span className="font-sheet shrink-0 text-lg font-bold uppercase leading-none text-[var(--dim)]">Heridas</span>
      <div className="relative flex h-11 min-w-0 flex-1 items-center">
        <SegmentedBar value={remaining} max={op.maxWounds} label="Heridas restantes" className="h-4" />
        {editable ? (
          <input
            type="range"
            min={0}
            max={op.maxWounds}
            value={remaining}
            aria-label="Fijar heridas restantes"
            onChange={(e) => setDraft(Number(e.target.value))}
            onKeyUp={commit}
            onBlur={commit}
            className="wound-dial pointer-events-none absolute inset-0 h-11 w-full"
          />
        ) : null}
        {editable ? (
          <div
            aria-hidden="true"
            title="Mantén presionada y arrastra para cambiar las heridas"
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={onHoldStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragCancel}
            className={`absolute inset-0 cursor-ew-resize select-none [-webkit-touch-callout:none] ${
              armed ? "touch-none ring-2 ring-current" : "touch-pan-y"
            }`}
          />
        ) : null}
      </div>
      <span
        className={`font-sheet shrink-0 text-4xl font-bold leading-none tabular-nums ${low ? "text-[var(--danger-text)]" : "text-[var(--life)]"}`}
      >
        {remaining}
        <span className="text-xl text-[var(--dim)]">/{op.maxWounds}</span>
      </span>
    </div>
  );
}

function NameEditor({ initial, onSave, onCancel }: { initial: string; onSave: (name: string) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(draft);
      }}
      className="flex items-center gap-1.5"
    >
      <input
        autoFocus
        value={draft}
        maxLength={60}
        onChange={(e) => setDraft(e.target.value)}
        aria-label="Nombre del agente"
        className="h-12 min-w-0 flex-1 border border-[var(--border)] bg-[var(--bg)] px-3 text-lg font-bold"
      />
      <IconButton type="submit" label="Guardar el nombre" disabled={!draft.trim()} className="h-12! w-12! text-[var(--life)]!">
        <Check aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
      </IconButton>
      <IconButton label="Cancelar el cambio de nombre" onClick={onCancel} className="h-12! w-12!">
        <X aria-hidden="true" className="h-6 w-6" />
      </IconButton>
    </form>
  );
}

interface AgentSheetProps {
  op: OperativeState;
  squad: OperativeState[];
  owner: PlayerRecord;
  faction?: FactionData;
  board: BoardState;
  action: AgentAction;
  editable: boolean;
  onSelect: (id: string) => void;
  onAction: () => void;
  onAttack: (weapon: WeaponProfile) => void;
  onOpenLibrary: () => void;
  onClose: () => void;
}

export function AgentSheet({
  op,
  squad,
  owner,
  faction,
  board,
  action,
  editable,
  onSelect,
  onAction,
  onAttack,
  onOpenLibrary,
  onClose,
}: AgentSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; swiping: boolean } | null>(null);
  const [direction, setDirection] = useState<"fx-next" | "fx-prev" | "fx-hero">("fx-hero");
  const [renaming, setRenaming] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  const template = board.templateOf(op);
  const fx = useWoundFx(op);
  const { name, alias } = splitAgentName(op.customName || template.name);
  const portrait = resolvePortrait(op, template);
  const index = squad.findIndex((o) => o.id === op.id);
  const down = !isStanding(op);
  const hurt = isHurt(op);
  const isActive = board.room.activeOperativeId === op.id;
  const actionText = AGENT_ACTION_TEXT[action.kind];
  const pressed = action.kind === "played" || action.kind === "reacted";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      dialog.close();
    };
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
    setRenaming(false);
    const thumb = stripRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const strip = stripRef.current;
    if (thumb && strip) {
      strip.scrollTo({ left: thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2, behavior: "smooth" });
    }
  }, [op.id]);

  const go = (step: 1 | -1) => {
    const next = squad[(index + step + squad.length) % squad.length];
    if (!next || next.id === op.id) return;
    setDirection(step === 1 ? "fx-next" : "fx-prev");
    onSelect(next.id);
  };

  const moveArt = (dx: number, settle: boolean) => {
    if (!artRef.current) return;
    artRef.current.style.transition = settle ? "transform var(--t-ui) var(--ease-out)" : "none";
    artRef.current.style.transform = dx === 0 ? "" : `translateX(${dx}px)`;
  };

  const onPointerDown = (event: PointerEvent) => {
    if ((event.target as Element).closest("input, form")) return;
    gesture.current = { x: event.clientX, y: event.clientY, swiping: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start || squad.length < 2) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.swiping) {
      if (Math.abs(dy) > SWIPE_START_PX) gesture.current = null;
      if (Math.abs(dx) < SWIPE_START_PX || Math.abs(dx) < Math.abs(dy)) return;
      start.swiping = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    moveArt(dx * 0.6, false);
  };
  const onPointerEnd = (event: PointerEvent) => {
    const start = gesture.current;
    gesture.current = null;
    if (!start?.swiping) return;
    const dx = event.clientX - start.x;
    moveArt(0, true);
    if (Math.abs(dx) > SWIPE_COMMIT_PX) go(dx < 0 ? 1 : -1);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Ficha de ${name}`}
      onCancel={(event) => {
        // React sube el «cancel» del visor 3D, que es otro diálogo dentro de este.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (renaming) setRenaming(false);
        else onClose();
      }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement) return;
        if (event.key === "ArrowRight") go(1);
        if (event.key === "ArrowLeft") go(-1);
      }}
      className="sheet-dialog fx-fade fixed inset-0 m-0 border-0 bg-[var(--bg)] p-0 text-[var(--text)]"
    >
      <div className="mx-auto flex h-full w-full max-w-5xl flex-col">
        <header className="flex shrink-0 items-center gap-2 px-3 pb-1.5 pt-[max(6px,env(safe-area-inset-top))]">
          <HudButton
            onClick={onClose}
            aria-label="Cerrar la ficha"
            icon={<X aria-hidden="true" className="h-5 w-5" />}
            className="px-3!"
          >
            <span className="max-[359px]:hidden">Cerrar</span>
          </HudButton>
          <div className="flex min-w-0 flex-1 items-center justify-center">
            {squad.length > 1 ? (
              <button type="button" aria-label="Agente anterior" onClick={() => go(-1)} className="hud-press flex h-11 w-11 items-center justify-center text-[var(--accent-text)]">
                <ChevronLeft aria-hidden="true" className="h-7 w-7" strokeWidth={3} />
              </button>
            ) : null}
            <p className="font-sheet min-w-[38px] whitespace-nowrap text-center text-lg font-bold tabular-nums">
              {index + 1}
              <span className="text-[var(--dim)]"> de {squad.length}</span>
            </p>
            {squad.length > 1 ? (
              <button type="button" aria-label="Agente siguiente" onClick={() => go(1)} className="hud-press flex h-11 w-11 items-center justify-center text-[var(--accent-text)]">
                <ChevronRight aria-hidden="true" className="h-7 w-7" strokeWidth={3} />
              </button>
            ) : null}
          </div>
          {editable ? (
            <>
              <IconButton label={`Renombrar a ${name}`} onClick={() => setRenaming(true)}>
                <Pencil aria-hidden="true" className="h-5 w-5" />
              </IconButton>
              <button
                type="button"
                aria-pressed={isActive}
                aria-label={isActive ? `Quitar a ${name} del turno` : `Poner a ${name} en turno`}
                disabled={down || board.busy}
                onClick={() => void board.toggleActive(op)}
                className={`hud-cut-sm hud-press inline-flex h-11 w-11 items-center justify-center disabled:opacity-45 ${
                  isActive ? "bg-[var(--amber)] text-[var(--on-accent)]" : "bg-[var(--surface-2)]"
                }`}
              >
                <Crosshair aria-hidden="true" className="h-5 w-5" />
              </button>
            </>
          ) : (
            <span className="max-w-[45%] text-right text-sm font-semibold leading-tight text-[var(--dim)]">
              {owner.displayName}
            </span>
          )}
        </header>

        <div
          ref={bodyRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-6 md:px-3 [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] [@media(max-height:500px)]:gap-4"
        >
          <div className="md:sticky md:top-0 md:self-start [@media(max-height:500px)]:sticky [@media(max-height:500px)]:top-0 [@media(max-height:500px)]:self-start">
            <div
              className={`relative flex h-[clamp(240px,45dvh,440px)] overflow-hidden border-y-2 md:h-[clamp(320px,min(58dvh,46vw),600px)] [@media(max-height:500px)]:h-[clamp(200px,58dvh,280px)] ${
                hurt || down ? "border-[var(--danger-text)]" : isActive ? "border-[var(--amber)]" : "border-[var(--accent)]"
              } ${fx?.kind === "damage" ? (fx.strong ? "animate-battle-shake-strong" : "animate-battle-shake") : ""}`}
            >
              <StatRail key={op.id} op={op} board={board} onOpen3D={() => setViewerOpen(true)} />
              <div ref={artRef} className="art-corners relative min-w-0 flex-1">
                <div key={op.id} className={`absolute inset-0 ${direction}`}>
                  <AgentArt op={op} src={portrait} stampSize="text-4xl" />
                </div>
              </div>
              <WoundFxLayer fx={fx} size="text-7xl" />
            </div>
          </div>

          <div key={op.id} className={`flex flex-col gap-3 px-3 pb-6 pt-3 md:px-0 [@media(max-height:500px)]:pt-1 ${direction === "fx-hero" ? "fx-rise" : direction}`}>
            {renaming ? (
              <NameEditor
                initial={op.customName}
                onCancel={() => setRenaming(false)}
                onSave={(next) => {
                  board.rename(op, next);
                  setRenaming(false);
                }}
              />
            ) : (
              <div>
                <h2>
                  <FitText text={name} max={38} min={22} className="font-bold uppercase" />
                </h2>
                <p className="mt-0.5 text-base font-semibold leading-tight text-[var(--accent-text)]">
                  {[alias, template.role !== name ? template.role : null, faction?.name].filter(Boolean).join(", ")}
                </p>
              </div>
            )}
            <WoundDial key={op.id} op={op} editable={editable} onSetDamage={(damage) => board.setDamage(op, damage)} />
            {hurt ? (
              <p role="status" className="hud-cut-sm bg-[var(--danger-deep)] px-4 py-2 text-[15px] font-semibold leading-snug text-[var(--danger-text)]">
                Herido: mueve 2&quot; menos y el Impacto de sus armas empeora en 1.
              </p>
            ) : null}
            <OrderSwitch op={op} editable={editable && !down} onChange={(order) => board.setOrder(op, order)} />
            <div className="mt-2">
              <AgentSheetData
                op={op}
                template={template}
                faction={faction}
                board={board}
                editable={editable}
                onAttack={editable ? onAttack : undefined}
                onOpenLibrary={onOpenLibrary}
              />
            </div>
          </div>
        </div>

        <footer className="pb-safe shrink-0 border-t border-[var(--border)] bg-[var(--surface)] [@media(max-height:500px)]:flex">
          {editable ? (
            <div className="font-sheet grid flex-1 grid-cols-[1fr_1.4fr_1fr] gap-px bg-[var(--border-subtle)] text-lg font-bold leading-none [&>button]:uppercase">
              <button type="button" aria-label={`1 de daño a ${name}`} disabled={down} onClick={() => board.setDamage(op, op.damage + 1)} className="hud-press flex h-[52px] items-center justify-center gap-1.5 bg-[var(--surface)] text-[var(--danger-text)] disabled:opacity-40">
                <Minus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
                Daño
              </button>
              <button
                type="button"
                aria-pressed={pressed}
                aria-label={`${actionText.button}: ${name}`}
                disabled={action.kind === "down" || action.kind === "no-react"}
                onClick={onAction}
                className={`hud-press flex h-[52px] items-center justify-center gap-2 disabled:opacity-45 ${
                  action.kind === "react"
                    ? "bg-[var(--life)] text-[var(--on-life)]"
                    : pressed
                      ? "bg-[var(--surface-2)] text-[var(--amber)]"
                      : "bg-[var(--surface)]"
                }`}
              >
                {action.kind === "react" ? (
                  <RotateCcw aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} />
                ) : (
                  <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center border-2 border-current">
                    {pressed ? <Check className="h-4 w-4" strokeWidth={3.5} /> : null}
                  </span>
                )}
                {actionText.button}
              </button>
              <button type="button" aria-label={`Curar 1 a ${name}`} disabled={op.damage <= 0} onClick={() => board.setDamage(op, op.damage - 1)} className="hud-press flex h-[52px] items-center justify-center gap-1.5 bg-[var(--surface)] text-[var(--life)] disabled:opacity-40">
                <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
                Curar
              </button>
            </div>
          ) : null}
          <div ref={stripRef} role="group" aria-label="Cambiar de agente" className="scroll-strip relative flex gap-1.5 overflow-x-auto px-2 py-1.5 sm:justify-center">
            {squad.map((mate, i) => {
              const selected = mate.id === op.id;
              const mateName = splitAgentName(mate.customName).name;
              const mateDown = !isStanding(mate);
              return (
                <button
                  key={mate.id}
                  type="button"
                  aria-current={selected}
                  aria-label={`${mateName}${mateDown ? ", baja" : isHurt(mate) ? ", herido" : ""}`}
                  onClick={() => {
                    if (selected) return;
                    setDirection(i > index ? "fx-next" : "fx-prev");
                    onSelect(mate.id);
                  }}
                  className={`hud-press relative h-[60px] w-[52px] shrink-0 overflow-hidden border-2 bg-[var(--bg)] [@media(max-height:500px)]:h-12 [@media(max-height:500px)]:w-11 ${
                    selected ? "border-[var(--accent)]" : isHurt(mate) || mateDown ? "border-[var(--danger)]" : "border-[var(--border-subtle)]"
                  }`}
                >
                  <Portrait
                    src={resolvePortrait(mate, board.templateOf(mate))}
                    className={`h-full w-full ${mateDown ? "opacity-50 grayscale" : mate.activated ? "saturate-50 brightness-75" : ""}`}
                  />
                  {mate.activated && !mateDown ? (
                    <Check aria-hidden="true" className="absolute right-0 top-0 h-4 w-4 bg-[var(--bg)] text-[var(--amber)]" strokeWidth={4} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </footer>
      </div>

      <BottomSheet open={viewerOpen && hasMiniature(template)} onClose={() => setViewerOpen(false)} title="Figura en 3D">
        <Suspense fallback={<p role="status" className="flex h-72 items-center justify-center text-[var(--dim)]">Cargando la miniatura</p>}>
          <MiniatureViewer3D
            operative={template}
            factionName={faction?.name ?? owner.factionId}
            factionColor={owner.colorHex}
            allegiance={faction?.allegiance ?? "Imperium"}
            portraitUrl={portrait ?? undefined}
            wounded={hurt}
            incapacitated={down}
          />
        </Suspense>
      </BottomSheet>
    </dialog>
  );
}
