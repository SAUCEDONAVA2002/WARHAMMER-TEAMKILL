import { useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import type { RoomMapRecord, RoomSnapshot } from "../../types/game";
import { BackendError, backend } from "../../lib/backend";
import {
  GENERATOR_VERSION,
  HEX_RADIUS,
  PIECES,
  createMapSeed,
  type GeneratedMap,
  type MapDensity,
  type MapPiece,
  type MapPlayers,
  type MapScenario,
} from "../../lib/mapGenerator";
import { HudButton, IconButton } from "../hud";
import { BoardPlan, type PlanFocus } from "./BoardPlan";
import { BalancePanel, PieceList, SeatLegend, TitleBlock } from "./PlanPanels";
import { assemblySteps, framePoints } from "./assemblySteps";
import { objectiveDimensions, pieceDimensions, zoneDimensions } from "./dimensions";
import { mapSummary, piecePlacement, pieceSize, seatsFor, terrainLabel, type Seat } from "./planText";
import { useGeneratedMap, type MeasuredMap } from "./useGeneratedMap";
import "../../styles/map.css";

export interface MapPlannerProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  canEdit: boolean;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
}

const PLAYER_OPTIONS: MapPlayers[] = [2, 3, 4];
const DENSITY_OPTIONS: Array<{ value: MapDensity; label: string }> = [
  { value: "low", label: "Poco" },
  { value: "medium", label: "Medio" },
  { value: "high", label: "Mucho" },
];
const SCENARIO_OPTIONS: Array<{ value: MapScenario; label: string }> = [
  { value: "volkus", label: "Volkus" },
  { value: "generic", label: "Otro terreno" },
];
const FOCUS_OPTIONS: Array<{ value: PlanFocus; label: string }> = [
  { value: "zones", label: "Zonas" },
  { value: "objectives", label: "Objetivos" },
  { value: "terrain", label: "Terreno" },
];

const scenarioOf = (record: RoomMapRecord): MapScenario => record.scenario ?? "generic";

const newRecord = (players: MapPlayers, scenario: MapScenario, density: MapDensity): RoomMapRecord => ({
  seed: createMapSeed(),
  players,
  scenario,
  density,
  generatorVersion: GENERATOR_VERSION,
});

const isSameMap = (a: RoomMapRecord | null, b: RoomMapRecord | null): boolean =>
  a !== null && b !== null && a.seed === b.seed && a.players === b.players && a.density === b.density && scenarioOf(a) === scenarioOf(b);

function playersInRoom(snapshot: RoomSnapshot): MapPlayers {
  const count = snapshot.players.filter((player) => !player.isSpectator).length;
  return count >= 4 ? 4 : count === 3 ? 3 : 2;
}

/** Paso de montaje por mapa: cerrar la hoja para mover una pieza no hace empezar de cero. */
const assemblyProgress = new Map<string, number>();

export function MapPlanner({ snapshot, currentPlayerId, canEdit, onSnapshotChange }: MapPlannerProps) {
  const { room, players } = snapshot;
  const saved = snapshot.map ?? null;
  const isEditable = canEdit && (room.status === "lobby" || room.status === "vs");
  const roomPlayers = playersInRoom(snapshot);

  const [draft, setDraft] = useState<RoomMapRecord | null>(() =>
    isEditable && !saved ? newRecord(roomPlayers, "volkus", "medium") : null,
  );
  const [isAssembling, setIsAssembling] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const record = (isEditable ? draft : null) ?? saved;
  const { current, isDrawing, hasFailed } = useGeneratedMap(record);
  const isOnTable = isSameMap(record, saved);
  const seats = useMemo(
    () => (current ? seatsFor(players, current.map.players) : []),
    [players, current],
  );

  if (!record) {
    return (
      <div className="map-empty">
        <p className="font-sheet text-xl font-bold uppercase">Sin mapa</p>
        <p className="text-[var(--dim)]">
          {room.status === "lobby" || room.status === "vs"
            ? "Los jugadores aún no eligen uno. Aparecerá aquí en cuanto lo guarden."
            : "Esta partida empezó sin mapa. Se elige en la sala de espera, antes de iniciar."}
        </p>
      </div>
    );
  }

  const propose = (changes: Partial<Pick<RoomMapRecord, "players" | "scenario" | "density">> = {}) => {
    const next = { ...record, ...changes };
    setDraft(newRecord(next.players, scenarioOf(next), next.density));
    setIsAssembling(false);
    setError(null);
  };

  const save = async () => {
    if (!current) return;
    setIsSaving(true);
    setError(null);
    try {
      const next = await backend.logAction(room.code, {
        playerId: currentPlayerId,
        kind: "system",
        summary: mapSummary(current.map),
        payload: { map: record },
      });
      onSnapshotChange(next);
      setDraft(null);
    } catch (cause) {
      const reason = cause instanceof BackendError ? cause.message : "Revisa la conexión.";
      setError(`No se guardó el mapa. ${reason} Vuelve a tocar «Usar este mapa».`);
    } finally {
      setIsSaving(false);
    }
  };

  if (!current && hasFailed) {
    return (
      <div className="map-empty" role="alert">
        <p className="text-[var(--danger-text)]">Este navegador no pudo generar el mapa. Actualízalo o ábrelo en otro teléfono.</p>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="map-empty" role="status">
        <span aria-hidden="true" className="map-loading" />
        <p className="text-[var(--dim)]">Buscando el reparto más parejo</p>
      </div>
    );
  }

  const progressKey = `${room.id}:${current.map.code}`;
  if (isAssembling) {
    const mySeat = seatOf(snapshot, currentPlayerId, current.map.players);
    return (
      <AssemblyGuide
        key={progressKey}
        measured={current}
        seats={seats}
        mySeat={mySeat}
        startAt={assemblyProgress.get(progressKey) ?? 0}
        onStep={(step) => assemblyProgress.set(progressKey, step)}
        onExit={() => setIsAssembling(false)}
      />
    );
  }

  const isWrongCount = isEditable && record.players !== roomPlayers && players.length > 1;
  const startAssembly = (
    <HudButton
      tone={isOnTable ? "primary" : "secondary"}
      size="lg"
      className="flex-1"
      onClick={() => setIsAssembling(true)}
    >
      Montar la mesa
    </HudButton>
  );

  return (
    <PlanExplorer
      key={current.map.code}
      measured={current}
      seats={seats}
      isBusy={isDrawing}
      options={
        isEditable ? (
          <div className="map-options">
            <Segments
              legend="Jugadores"
              options={PLAYER_OPTIONS.map((value) => ({ value, label: String(value) }))}
              value={record.players}
              onChange={(players) => propose({ players })}
            />
            <Segments
              legend="Escenario"
              options={SCENARIO_OPTIONS}
              value={scenarioOf(record)}
              onChange={(scenario) => propose({ scenario })}
            />
            {scenarioOf(record) === "generic" ? (
              <Segments
                legend="Cantidad"
                options={DENSITY_OPTIONS}
                value={record.density}
                onChange={(density) => propose({ density })}
              />
            ) : null}
          </div>
        ) : null
      }
      actions={
        <>
          {isWrongCount ? (
            <p className="map-notice">
              Este mapa es para {record.players} y en la sala hay {roomPlayers}.{" "}
              <button type="button" onClick={() => propose({ players: roomPlayers })}>
                Generar para {roomPlayers}
              </button>
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="map-notice text-[var(--danger-text)]">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            {isEditable ? (
              <HudButton
                size="lg"
                className="flex-1"
                disabled={isSaving}
                icon={<RefreshCw aria-hidden="true" className={`h-5 w-5 ${isDrawing ? "map-spin" : ""}`} />}
                onClick={() => propose()}
              >
                Generar otro
              </HudButton>
            ) : null}
            {isEditable && !isOnTable ? (
              <HudButton
                tone="primary"
                size="lg"
                className="flex-1"
                disabled={isSaving || isDrawing}
                onClick={() => void save()}
              >
                {isSaving ? "Guardando" : "Usar este mapa"}
              </HudButton>
            ) : (
              startAssembly
            )}
          </div>
          <p role="status" className="map-status">
            {isDrawing
              ? "Buscando el reparto más parejo"
              : isOnTable
                ? "Mapa de la mesa. Toca una pieza para medirla."
                : "Solo tú lo ves. Toca una pieza para medirla."}
            {isEditable && saved && !isOnTable && !isDrawing ? (
              <>
                {" "}
                <button type="button" onClick={() => setDraft(null)}>
                  Volver al de la mesa
                </button>
              </>
            ) : null}
          </p>
        </>
      }
    />
  );
}

function seatOf(snapshot: RoomSnapshot, playerId: string, count: MapPlayers): number | null {
  const ordered = snapshot.players
    .filter((player) => !player.isSpectator)
    .sort((a, b) => (a.teamGroup ?? "").localeCompare(b.teamGroup ?? "") || a.teamSlot - b.teamSlot);
  const index = ordered.findIndex((player) => player.id === playerId);
  return index >= 0 && index < count ? index : null;
}

interface SegmentsProps<T extends string | number> {
  legend: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  hideLegend?: boolean;
}

function Segments<T extends string | number>({ legend, options, value, onChange, hideLegend }: SegmentsProps<T>) {
  return (
    <div role="group" aria-label={legend} className="map-segments">
      {hideLegend ? null : (
        <span aria-hidden="true" className="map-segments-legend">
          {legend}
        </span>
      )}
      <div>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => {
              if (option.value !== value) onChange(option.value);
            }}
            className="font-sheet"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface PlanExplorerProps {
  measured: MeasuredMap;
  seats: Seat[];
  isBusy: boolean;
  options: ReactNode;
  actions: ReactNode;
}

function PlanExplorer({ measured, seats, isBusy, options, actions }: PlanExplorerProps) {
  const { map, balance } = measured;
  const [focus, setFocus] = useState<PlanFocus>("terrain");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const plan = useRef<HTMLDivElement>(null);
  const selectedIndex = map.pieces.findIndex((piece) => piece.id === selectedId);
  const selected = map.pieces[selectedIndex] ?? null;

  const dimensions = useMemo(() => {
    if (selected) return pieceDimensions(map, selected, true);
    if (focus === "zones") return zoneDimensions(map);
    if (focus === "objectives") return objectiveDimensions(map);
    return [];
  }, [focus, map, selected]);

  const pick = (piece: MapPiece | null) => {
    setSelectedId(piece?.id ?? null);
    if (!piece) return;
    setFocus("terrain");
    plan.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div className="map-planner">
      <div className="map-grid">
        {options ? <div className="map-top">{options}</div> : null}
        <div ref={plan} className="map-plan">
          <BoardPlan
            map={map}
            seats={seats}
            focus={focus}
            dimensions={dimensions}
            pieceState={(piece) =>
              selected ? (piece === selected ? "active" : "muted") : focus === "terrain" ? "normal" : "ghost"
            }
            isObjectiveShown={(objective) => focus !== "zones" || objective.owner === null}
            isLarge={selected !== null}
            frameTo={selected ? framePoints(dimensions, [selected.outline]) : null}
            frameKey={selected ? selected.id : focus}
            isBusy={isBusy}
            onPickPiece={pick}
          >
            <Segments
              legend="Medidas en el plano"
              hideLegend
              options={FOCUS_OPTIONS}
              value={focus}
              onChange={(next) => {
                setSelectedId(null);
                setFocus(next);
              }}
            />
          </BoardPlan>
        </div>
        <div className="map-side">
          <SeatLegend seats={seats} />
          <TitleBlock map={map} />
          <PieceList
            map={map}
            selectedId={selectedId}
            onPick={pick}
          />
          <BalancePanel balance={balance} seats={seats} isVolkus={map.scenario === "volkus"} />
        </div>
        <div className="map-actions">
          {selected ? (
            <PieceCard
              map={map}
              piece={selected}
              position={`${selectedIndex + 1} de ${map.pieces.length}`}
              seats={seats}
              onStep={(offset) => {
                const count = map.pieces.length;
                pick(map.pieces[(selectedIndex + offset + count) % count] ?? null);
              }}
              onClose={() => pick(null)}
            />
          ) : (
            actions
          )}
        </div>
      </div>
      <TerrainPiecesGallery />
    </div>
  );
}

const TERRAIN_PIECES: Array<{ letter: string; name: string }> = [
  { letter: "A", name: "Fortaleza" },
  { letter: "B", name: "Fortaleza" },
  { letter: "C", name: "Ruina grande" },
  { letter: "D", name: "Ruina grande" },
  { letter: "E", name: "Ruina pequeña" },
  { letter: "F", name: "Ruina pequeña" },
  { letter: "G", name: "Escombro pesado" },
  { letter: "H", name: "Escombro pesado" },
  { letter: "I", name: "Escombro ligero" },
  { letter: "J", name: "Escombro ligero" },
  { letter: "K", name: "Escombro ligero" },
  { letter: "L", name: "Escalón de tiro" },
  { letter: "M", name: "Escalón de tiro" },
  { letter: "N", name: "Escalón de tiro" },
];

function TerrainPiecesGallery() {
  return (
    <section aria-label="Piezas de terreno" className="mt-4">
      <h3 className="font-sheet mb-2 text-lg font-bold uppercase leading-tight">Piezas</h3>
      <p className="mb-2 text-sm leading-snug text-[var(--dim)]">
        Línea blanca gruesa: puerta. Línea delgada: pieza que queda bajo terreno elevado (Vantage).
      </p>
      <ul className="grid grid-cols-3 gap-2 min-[390px]:grid-cols-4 md:grid-cols-7">
        {TERRAIN_PIECES.map((piece) => (
          <li key={piece.letter} className="overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
            <img
              src={`/terrain-pieces/${piece.letter.toLowerCase()}.jpg`}
              alt={`Pieza ${piece.letter}: ${piece.name}`}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
            <p className="px-1.5 py-1 text-[13px] font-bold leading-tight">
              {piece.letter} · {piece.name}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface PieceCardProps {
  map: GeneratedMap;
  piece: MapPiece;
  position: string;
  seats: Seat[];
  onStep: (offset: number) => void;
  onClose: () => void;
}

function PieceCard({ map, piece, position, seats, onStep, onClose }: PieceCardProps) {
  return (
    <section aria-label="Medidas de la pieza" className="map-card">
      <div className="flex items-center gap-2">
        <IconButton label="Pieza anterior" onClick={() => onStep(-1)}>
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <IconButton label="Pieza siguiente" onClick={() => onStep(1)}>
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <h3 aria-live="polite" className="min-w-0 flex-1 pl-1">
          <span className="text-[var(--accent-text)]">{piece.id}</span> {PIECES[piece.kind].name}
        </h3>
        <IconButton label="Cerrar medidas de la pieza" onClick={onClose}>
          <X aria-hidden="true" className="h-5 w-5" />
        </IconButton>
      </div>
      <p className="map-fine mt-2">
        {position}. Desde el lado de {seats[piece.frame]?.name}
      </p>
      <ul key={piece.id} aria-live="polite" className="fx-fade">
        {piecePlacement(map, piece, "su").map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="map-fine">
        {pieceSize(piece)}. {terrainLabel(piece.kind)}.
      </p>
    </section>
  );
}

interface AssemblyGuideProps {
  measured: MeasuredMap;
  seats: Seat[];
  mySeat: number | null;
  startAt: number;
  onStep: (step: number) => void;
  onExit: () => void;
}

type AssemblyView = "table" | "mine";

const HEX_EXTENT = { width: 30, height: HEX_RADIUS * 2 + 1 };

const VIEW_OPTIONS: Array<{ value: AssemblyView; label: string }> = [
  { value: "table", label: "Toda la mesa" },
  { value: "mine", label: "Mi pieza" },
];

function AssemblyGuide({ measured, seats, mySeat, startAt, onStep, onExit }: AssemblyGuideProps) {
  const { map, balance } = measured;
  const steps = useMemo(() => assemblySteps(map, seats), [map, seats]);
  const [index, setIndex] = useState(() => Math.min(startAt, steps.length));
  const [view, setView] = useState<AssemblyView>("table");
  const step = steps[index];
  const card = useRef<HTMLElement>(null);

  const goTo = (next: number) => {
    card.current?.scrollIntoView({ block: "nearest" });
    setIndex(next);
    onStep(next >= steps.length ? 0 : next);
  };

  const myPiece = step?.letter && mySeat !== null ? nearestCopy(map, step.letter, mySeat) : null;
  const isMine = view === "mine" && myPiece !== null;
  const dimensions = isMine ? pieceDimensions(map, myPiece, true) : (step?.dimensions ?? []);
  const letters = [...new Set(map.pieces.map((piece) => piece.letter))];
  const stepLetter = step?.letter ? letters.indexOf(step.letter) : step ? -1 : letters.length;

  return (
    <div className="map-planner" data-mode="assembly">
      <div className="map-grid">
        <div className="map-top">
          <section ref={card} className="map-card map-step">
            <div className="flex items-start gap-3">
              <div aria-live="polite" className="min-w-0 flex-1">
                <p className="map-fine">
                  {step ? `Paso ${index + 1} de ${steps.length}. ${step.subtitle}` : "Montaje completo"}
                </p>
                <h3>{step?.title ?? "Mesa lista"}</h3>
              </div>
              <HudButton onClick={onExit}>Salir</HudButton>
            </div>
            <div aria-hidden="true" className="map-progress-track">
              {steps.map(({ id }, i) => (
                <span key={id} data-state={i < index ? "done" : i === index ? "now" : "next"} />
              ))}
            </div>
            <div key={step?.id ?? "done"} aria-live="polite" className="fx-right">
              <ul>
                {(step?.lines ?? closingLines(balance)).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {step?.note ? <p className="map-fine">{step.note}</p> : null}
            </div>
          </section>
        </div>
        <div className="map-plan">
          <BoardPlan
            map={map}
            seats={seats}
            focus={step?.letter || !step ? "terrain" : step.showsObjectives === "all" ? "objectives" : "zones"}
            dimensions={dimensions}
            pieceState={(piece) => {
              const order = letters.indexOf(piece.letter);
              if (order > stepLetter) return "ghost";
              if (order < stepLetter) return isMine ? "muted" : "normal";
              return !isMine || piece === myPiece ? "active" : "muted";
            }}
            isObjectiveShown={(objective) =>
              !step || step.showsObjectives === "all" || (step.showsObjectives === "center" && objective.owner === null)
            }
            isLarge={isMine}
            extent={map.variant === "hex" && (!step || step.showsObjectives === "all") ? HEX_EXTENT : undefined}
            frameTo={isMine ? framePoints(dimensions, [myPiece.outline]) : null}
            frameKey={`${step?.id ?? "done"}-${isMine ? "mine" : "table"}`}
            isBusy={false}
            onPickPiece={null}
          >
            {myPiece ? (
              <Segments
                legend="Qué se ve"
                hideLegend
                options={VIEW_OPTIONS}
                value={view}
                onChange={setView}
              />
            ) : null}
          </BoardPlan>
        </div>
        <div className="map-actions">
          <div className="flex gap-2">
            <HudButton size="lg" disabled={index === 0} onClick={() => goTo(index - 1)}>
              Atrás
            </HudButton>
            {step ? (
              <HudButton tone="primary" size="lg" className="flex-1" onClick={() => goTo(index + 1)}>
                {index === steps.length - 1 ? "Terminar" : "Listo, siguiente"}
              </HudButton>
            ) : (
              <HudButton tone="primary" size="lg" className="flex-1" onClick={onExit}>
                Volver al plano
              </HudButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function closingLines(balance: MeasuredMap["balance"]): string[] {
  const clear = Math.round(balance.clearLineShare * 100);
  return [
    balance.worstSpread < 0.005
      ? "Todos caminan lo mismo hasta los objetivos y tienen el mismo terreno para cubrirse."
      : `Caminos, cobertura y terreno quedan parejos: la mayor diferencia es de ${Math.round(balance.worstSpread * 100)} %.`,
    clear === 0
      ? `${balance.clearLineShare === 0 ? "Ninguna" : "Casi ninguna"} línea de tiro cruza limpia de una zona a otra.`
      : `${clear} de cada 100 líneas de tiro cruzan limpias entre zonas: despliega detrás del terreno pesado.`,
  ];
}

function nearestCopy(map: GeneratedMap, letter: string, seat: number): MapPiece | null {
  const copies = map.pieces.filter((piece) => piece.letter === letter);
  const own = copies.find((piece) => piece.owner === seat);
  if (own) return own;
  if (copies.every((piece) => piece.owner !== null)) return null;
  const anchor = map.zones[seat]?.anchor;
  if (!anchor) return null;
  const distance = (piece: MapPiece) => Math.hypot(piece.center.x - anchor.x, piece.center.y - anchor.y);
  return copies.reduce<MapPiece | null>(
    (best, piece) => (best === null || distance(piece) < distance(best) ? piece : best),
    null,
  );
}
