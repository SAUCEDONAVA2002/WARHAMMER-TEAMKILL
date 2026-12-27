import { useCallback, useEffect, useId, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { Maximize2, Minimize2, Minus, Plus, RotateCw, Scan } from "lucide-react";
import {
  CONTROL_RADIUS,
  OBJECTIVE_RADIUS,
  PIECES,
  boxCorners,
  pieceAbove,
  type DeploymentZone,
  type GeneratedMap,
  type MapObjective,
  type MapPiece,
  type Point,
} from "../../lib/mapGenerator";
import { isGroundCover, type SightWall } from "../../lib/mapSight";
import { IconButton } from "../hud";
import type { Dimension } from "./dimensions";
import { DimensionLabel, DimensionLine, placeDimensions, platesOverlap, type Plate } from "./PlanDimension";
import { mapSummary, type Seat } from "./planText";
import { useFullScreen } from "./useFullScreen";
import { RULER_PX, rotateQuarter, usePlanView, type PlanProjection } from "./usePlanView";

/** Píxeles por pulgada desde los que caben las cifras grandes en todas las medidas. */
const ROOMY_SCALE = 22;

export type PlanFocus = "zones" | "objectives" | "terrain";
export type PieceState = "active" | "normal" | "muted" | "ghost";

export interface BoardPlanProps {
  map: GeneratedMap;
  seats: Seat[];
  focus: PlanFocus;
  dimensions: Dimension[];
  pieceState: (piece: MapPiece) => PieceState;
  isObjectiveShown: (objective: MapObjective) => boolean;
  isLarge: boolean;
  /** Parte de la mesa que llena el plano, centrada; por defecto, toda. */
  extent?: { width: number; height: number };
  /** Puntos que deben quedar a la vista; null vuelve a la vista completa. */
  frameTo: Point[] | null;
  frameKey: string;
  isBusy: boolean;
  onPickPiece: ((piece: MapPiece | null) => void) | null;
  children?: ReactNode;
}

const TOUCH_RADIUS_PX = 24;
const MIN_TOKEN_PX = 9;
const TICK_EVERY = 5;
const CROSSHAIR_PX = 18;

const toPath = (points: Point[], project: PlanProjection["project"]): string =>
  `${points
    .map((p, i) => {
      const q = project(p);
      return `${i === 0 ? "M" : "L"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    })
    .join("")}Z`;

const vars = (values: Record<string, string | number>) => values as CSSProperties;

function pieceDistance(piece: MapPiece, p: Point): number {
  const box = piece.footprint;
  const dx = p.x - box.cx;
  const dy = p.y - box.cy;
  const u = Math.max(0, Math.abs(dx * box.ux + dy * box.uy) - box.hx);
  const v = Math.max(0, Math.abs(dy * box.ux - dx * box.uy) - box.hy);
  return Math.hypot(u, v);
}

export function BoardPlan({
  map,
  seats,
  focus,
  dimensions,
  pieceState,
  isObjectiveShown,
  isLarge,
  extent,
  frameTo,
  frameKey,
  isBusy,
  onPickPiece,
  children,
}: BoardPlanProps) {
  const container = useRef<HTMLDivElement>(null);
  const surface = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");

  const pick = useCallback(
    (p: Point, scale: number) => {
      if (!onPickPiece) return;
      let best: MapPiece | null = null;
      let bestDistance = TOUCH_RADIUS_PX / scale;
      for (const piece of map.pieces) {
        const distance = pieceDistance(piece, p);
        if (distance < bestDistance) {
          best = piece;
          bestDistance = distance;
        }
      }
      onPickPiece(best);
    },
    [map.pieces, onPickPiece],
  );

  const root = useRef<HTMLDivElement>(null);
  const { isFull, enter, exit } = useFullScreen(root);

  const { projection, isZoomed, canZoomIn, frame, zoomBy, turnBoard, handlers } = usePlanView({
    container,
    surface,
    board: extent ?? map,
    onTap: pick,
    isFull,
  });
  const { project, bounds, scale, size } = projection;

  const latestFrame = useRef({ frame, frameTo });
  latestFrame.current = { frame, frameTo };
  useEffect(() => {
    latestFrame.current.frame(latestFrame.current.frameTo);
  }, [frameKey]);

  const letters = useMemo(() => [...new Set(map.pieces.map((piece) => piece.letter))], [map.pieces]);
  const isReady = size.width > 0;

  const objectives = map.objectives.filter(isObjectiveShown);
  const tokenPx = Math.max(MIN_TOKEN_PX, OBJECTIVE_RADIUS * scale);
  const tokens = objectives.map((objective): Plate => ({
    ...project(objective),
    width: tokenPx * 2,
    height: tokenPx * 2,
  }));
  const tags = new Map(map.pieces.map((piece) => [piece.id, pieceTag(piece, projection, tokens)]));
  const occupied = [
    ...tokens,
    ...(focus === "zones" ? map.zones.flatMap((zone) => cornerTag(zone, seats[zone.player], projection)) : []),
    ...map.pieces.flatMap((piece) => (pieceState(piece) === "ghost" ? [] : (tags.get(piece.id) ?? []))),
  ];
  const hasLargeText = isLarge || (isFull && scale >= ROOMY_SCALE);
  const placed = isReady ? placeDimensions(dimensions, project, bounds, hasLargeText, occupied) : [];
  const plates = placed.map(({ plate }) => plate);

  return (
    <div ref={root} className="plan" data-full={isFull || undefined} style={vars({ "--board-ratio": map.height / map.width })}>
      <div ref={container} className="plan-stage" data-busy={isBusy || undefined}>
        <svg
          ref={surface}
          role="img"
          aria-label={`${mapSummary(map)}. Mesa de ${map.width} por ${map.height} pulgadas con ${map.pieces.length} piezas y ${map.objectives.length} objetivos.`}
          width={size.width}
          height={size.height}
          className="plan-svg"
          data-zoomed={isZoomed || undefined}
          {...handlers}
        >
          <defs>
            <clipPath id={`${uid}-plot`}>
              <rect
                x={bounds.left}
                y={bounds.top}
                width={Math.max(0, bounds.right - bounds.left)}
                height={Math.max(0, bounds.bottom - bounds.top)}
              />
            </clipPath>
            <pattern id={`${uid}-light`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0V7" className="plan-hatch-light" />
            </pattern>
            <pattern id={`${uid}-vantage`} width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M0 0H5M0 0V5" className="plan-hatch-vantage" />
            </pattern>
            <pattern id={`${uid}-out`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <path d="M0 0V9" className="plan-hatch-out" />
            </pattern>
          </defs>
          {isReady ? (
            <>
              <g key={map.code} clipPath={`url(#${uid}-plot)`}>
                <BoardBase map={map} seats={seats} projection={projection} outFill={`url(#${uid}-out)`} />
                {map.zones.map((zone) => (
                  <ZoneShape
                    key={zone.player}
                    zone={zone}
                    seat={seats[zone.player]}
                    projection={projection}
                    plates={plates}
                    isMuted={focus !== "zones"}
                  />
                ))}
                {map.pieces.map((piece) => (
                  <PieceShape
                    key={piece.id}
                    map={map}
                    piece={piece}
                    projection={projection}
                    tag={tags.get(piece.id) ?? project(piece.center)}
                    order={letters.indexOf(piece.letter)}
                    lightFill={`url(#${uid}-light)`}
                    vantageFill={`url(#${uid}-vantage)`}
                    state={pieceState(piece)}
                    isUnderFloor={pieceAbove(map, piece) !== null}
                  />
                ))}
                <g key={`${frameKey}-lines`}>
                  {placed.map((item, i) => (
                    <DimensionLine key={item.dimension.id} placed={item} project={project} order={i} />
                  ))}
                </g>
                {objectives.map((objective) => (
                  <ObjectiveShape
                    key={objective.id}
                    at={project(objective)}
                    controlPx={CONTROL_RADIUS * scale}
                    tokenPx={tokenPx}
                    number={objective.number}
                    color={objective.owner === null ? "var(--text)" : (seats[objective.owner]?.color ?? "var(--text)")}
                    isMuted={focus === "zones"}
                  />
                ))}
                <g key={`${frameKey}-labels`}>
                  {placed.map((item, i) => (
                    <DimensionLabel key={item.dimension.id} placed={item} order={i} />
                  ))}
                </g>
              </g>
              <Rulers map={map} projection={projection} />
            </>
          ) : null}
        </svg>
        {isBusy ? <span aria-hidden="true" className="plan-scan" /> : null}
        {isFull ? null : (
          <IconButton label="Ver el plano a pantalla completa" onClick={enter} className="plan-full-toggle plan-full-enter">
            <Maximize2 aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        )}
      </div>
      <div className="plan-toolbar">
        <div className="plan-toolbar-main">{children}</div>
        <IconButton label="Girar el plano" onClick={turnBoard}>
          <RotateCw aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <IconButton label="Alejar" onClick={() => zoomBy(1 / 1.7)} disabled={!isZoomed}>
          <Minus aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <IconButton label="Acercar" onClick={() => zoomBy(1.7)} disabled={!canZoomIn}>
          <Plus aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        {isFull ? (
          <IconButton label="Ver la mesa entera" onClick={() => frame(null)} disabled={!isZoomed}>
            <Scan aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        ) : null}
        {isFull ? (
          <IconButton label="Salir de pantalla completa" onClick={exit} className="plan-full-toggle">
            <Minimize2 aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        ) : null}
      </div>
    </div>
  );
}

function BoardBase({
  map,
  seats,
  projection,
  outFill,
}: {
  map: GeneratedMap;
  seats: Seat[];
  projection: PlanProjection;
  outFill: string;
}) {
  const { project, bounds } = projection;
  const halfW = map.width / 2;
  const halfH = map.height / 2;
  const table: Point[] = [
    { x: -halfW, y: -halfH },
    { x: halfW, y: -halfH },
    { x: halfW, y: halfH },
    { x: -halfW, y: halfH },
  ];
  const line = (a: Point, b: Point) => {
    const p = project(a);
    const q = project(b);
    return `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
  };
  let fine = "";
  let strong = "";
  for (let i = 1; i < map.width; i += 1) {
    const d = line({ x: -halfW + i, y: -halfH }, { x: -halfW + i, y: halfH });
    if (i % TICK_EVERY === 0) strong += d;
    else fine += d;
  }
  for (let i = 1; i < map.height; i += 1) {
    const d = line({ x: -halfW, y: -halfH + i }, { x: halfW, y: -halfH + i });
    if (i % TICK_EVERY === 0) strong += d;
    else fine += d;
  }
  const isHex = map.variant === "hex";
  const tablePath = toPath(table, project);
  const playPath = toPath(map.playArea, project);
  const center = project({ x: 0, y: 0 });
  /* Solo la parte visible: ampliada, la mesa entera con trama agota la memoria de dibujo del teléfono. */
  const corners = table.map(project);
  const visible = {
    left: Math.max(bounds.left, Math.min(...corners.map((p) => p.x))),
    right: Math.min(bounds.right, Math.max(...corners.map((p) => p.x))),
    top: Math.max(bounds.top, Math.min(...corners.map((p) => p.y))),
    bottom: Math.min(bounds.bottom, Math.max(...corners.map((p) => p.y))),
  };
  const outLabel = isHex ? [-1, 1].map((side) => project({ x: side * (halfW - 5), y: -halfH + 2.2 })) : [];

  return (
    <g>
      <path className="plan-table" d={tablePath} />
      {isHex ? (
        <>
          <rect
            className="plan-out"
            fill={outFill}
            x={visible.left}
            y={visible.top}
            width={Math.max(0, visible.right - visible.left)}
            height={Math.max(0, visible.bottom - visible.top)}
          />
          <path className="plan-table" d={playPath} />
        </>
      ) : null}
      <path className="plan-grid" d={fine} />
      <path className="plan-grid plan-grid-strong" d={strong} />
      {isHex
        ? map.zones.map((zone) => {
            const end = project(zone.anchor);
            return (
              <line
                key={zone.player}
                className="plan-axis"
                style={vars({ "--pc": seats[zone.player]?.color ?? "var(--dim)" })}
                data-owned
                x1={center.x}
                y1={center.y}
                x2={end.x}
                y2={end.y}
              />
            );
          })
        : [
            [{ x: -halfW, y: 0 }, { x: halfW, y: 0 }] as const,
            [{ x: 0, y: -halfH }, { x: 0, y: halfH }] as const,
          ].map(([a, b], i) => {
            const p = project(a);
            const q = project(b);
            return <line key={i} className="plan-axis" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
      <path className="plan-outline" pathLength={1} d={tablePath} />
      {isHex ? <path className="plan-outline plan-outline-play" pathLength={1} d={playPath} /> : null}
      <path
        className="plan-crosshair"
        d={`M${center.x - CROSSHAIR_PX} ${center.y}h${CROSSHAIR_PX * 2}M${center.x} ${center.y - CROSSHAIR_PX}v${CROSSHAIR_PX * 2}`}
      />
      {map.players > 2 ? <path className="plan-seam" d={line({ x: -halfW, y: 0 }, { x: halfW, y: 0 })} /> : null}
      {outLabel.map((p, i) => (
        <text key={i} className="plan-out-label" x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central">
          Fuera
        </text>
      ))}
    </g>
  );
}

const GLYPH_PX = 7.4;
const LABEL_SPOTS = [
  [0.5, 0.5],
  [0.2, 0.5],
  [0.8, 0.5],
  [0.5, 0.2],
  [0.5, 0.8],
] as const;

/** El generador guarda el arco de la esquina como puntos; en el plano se dibuja redondo. */
function zonePath(zone: DeploymentZone, { project, scale }: PlanProjection): string {
  const [corner, start] = zone.outline;
  const end = zone.outline[zone.outline.length - 1];
  if (zone.shape === "strip" || !corner || !start || !end) return toPath(zone.outline, project);
  const [c, a, b] = [project(corner), project(start), project(end)];
  const radius = zone.depth * scale;
  const sweep = (a.x - c.x) * (b.y - c.y) - (a.y - c.y) * (b.x - c.x) > 0 ? 1 : 0;
  return `M${c.x} ${c.y}L${a.x} ${a.y}A${radius} ${radius} 0 0 ${sweep} ${b.x} ${b.y}Z`;
}

interface ZoneLabel {
  text: string;
  x: number;
  y: number;
  isSideways: boolean;
}

const LABEL_PX = 18;

/** Sitio de la clave en una zona de esquina: las cotas se apartan para que la zona nunca quede sin nombre. */
function cornerTag(zone: DeploymentZone, seat: Seat | undefined, { project }: PlanProjection): Plate[] {
  if (!seat || zone.shape !== "corner") return [];
  const screen = zone.outline.map(project);
  const xs = screen.map((p) => p.x);
  const ys = screen.map((p) => p.y);
  return [
    {
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
      width: seat.tag.length * GLYPH_PX + 10,
      height: LABEL_PX,
    },
  ];
}

/** El nombre completo si cabe sin tapar cotas; si no, la clave del jugador. */
function zoneLabel(
  zone: DeploymentZone,
  seat: Seat | undefined,
  { project }: PlanProjection,
  plates: Plate[],
): ZoneLabel | null {
  if (!seat) return null;
  const screen = zone.outline.map(project);
  const xs = screen.map((p) => p.x);
  const ys = screen.map((p) => p.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const usable = zone.shape === "corner" ? 0.8 : 1;
  for (const text of [seat.name, seat.tag]) {
    const need = text.length * GLYPH_PX + 10;
    for (const isSideways of zone.shape === "corner" ? [false] : [false, true]) {
      const [width, height] = isSideways ? [LABEL_PX, need] : [need, LABEL_PX];
      if (width > (right - left) * usable || height > bottom - top) continue;
      for (const [fx, fy] of LABEL_SPOTS) {
        const x = left + width / 2 + (right - left - width) * fx;
        const y = top + height / 2 + (bottom - top - height) * fy;
        if (zone.shape === "corner" && fx !== 0.5) continue;
        if (!plates.some((plate) => platesOverlap(plate, { x, y, width, height }))) return { text, x, y, isSideways };
      }
    }
  }
  return null;
}

function ZoneShape({
  zone,
  seat,
  projection,
  plates,
  isMuted,
}: {
  zone: DeploymentZone;
  seat: Seat | undefined;
  projection: PlanProjection;
  plates: Plate[];
  isMuted: boolean;
}) {
  const label = zoneLabel(zone, seat, projection, plates);
  return (
    <g className="plan-zone" data-muted={isMuted || undefined} style={vars({ "--pc": seat?.color ?? "var(--dim)" })}>
      <path d={zonePath(zone, projection)} />
      {label ? (
        <text
          x={label.x}
          y={label.y}
          textAnchor="middle"
          dominantBaseline="central"
          transform={label.isSideways ? `rotate(-90 ${label.x} ${label.y})` : undefined}
        >
          {label.text}
        </text>
      ) : null}
    </g>
  );
}

const isThin = (piece: MapPiece): boolean => PIECES[piece.kind].depth < 1;

/** Muros y barricadas llevan su letra al lado, hacia el centro salvo que tape un objetivo; la ruina, sobre su piso. */
function pieceTag(piece: MapPiece, { project, scale, turn }: PlanProjection, tokens: Plate[]): Plate {
  const center = project(piece.center);
  const tagAt = (p: Point): Plate => ({ ...p, width: 18, height: 16 });
  if (isThin(piece)) {
    const long = rotateQuarter({ x: piece.footprint.ux, y: piece.footprint.uy }, turn);
    const normal = piece.footprint.hx > piece.footprint.hy ? { x: -long.y, y: long.x } : long;
    const middle = project({ x: 0, y: 0 });
    const towardCenter = (middle.x - center.x) * normal.x + (middle.y - center.y) * normal.y;
    const gap = (10 + (scale * PIECES[piece.kind].depth) / 2) * (towardCenter < 0 ? -1 : 1);
    const inner = tagAt({ x: center.x + normal.x * gap, y: center.y + normal.y * gap });
    return tokens.some((token) => platesOverlap(token, inner))
      ? tagAt({ x: center.x - normal.x * gap, y: center.y - normal.y * gap })
      : inner;
  }
  const { shape } = PIECES[piece.kind];
  if (shape === "block" || !piece.floor) return tagAt(center);
  const xs = piece.floor.map((p) => p.x);
  const ys = piece.floor.map((p) => p.y);
  const middle = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  return tagAt(project(middle));
}

/** Eje largo del tramo, para dibujar los barrotes por el centro del muro. */
function spanLine(wall: SightWall, project: PlanProjection["project"]): string {
  const [dx, dy] = wall.hx > wall.hy ? [wall.ux * wall.hx, wall.uy * wall.hx] : [-wall.uy * wall.hy, wall.ux * wall.hy];
  const from = project({ x: wall.cx - dx, y: wall.cy - dy });
  const to = project({ x: wall.cx + dx, y: wall.cy + dy });
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
}

function PieceShape({
  map,
  piece,
  projection,
  tag,
  order,
  lightFill,
  vantageFill,
  state,
  isUnderFloor,
}: {
  map: GeneratedMap;
  piece: MapPiece;
  projection: PlanProjection;
  tag: Point;
  order: number;
  lightFill: string;
  vantageFill: string;
  state: PieceState;
  isUnderFloor: boolean;
}) {
  const { project } = projection;
  const spec = PIECES[piece.kind];
  const outline = toPath(piece.outline, project);
  const hasWallHeights = spec.shape !== "block" && map.scenario === "volkus";
  const tallWalls = hasWallHeights ? piece.sight.filter(isGroundCover) : [];
  const windows = hasWallHeights ? piece.sight.filter(({ barred }) => barred) : [];
  const isTagOnBody = spec.weight === "heavy" && !isThin(piece) && spec.shape === "block";
  const body =
    spec.shape === "block" || piece.doors.length === 0
      ? outline
      : piece.walls.map((wall) => toPath(boxCorners(wall), project)).join("");

  return (
    <g className="plan-piece" data-weight={spec.weight} data-state={state} data-under={isUnderFloor || undefined} style={vars({ "--i": Math.min(order, 7) })}>
      {spec.shape !== "block" && piece.floor ? (
        <path className="plan-floor" fill={vantageFill} d={toPath(piece.floor, project)} />
      ) : null}
      {piece.fireSteps.map(({ letter, box }) => {
        const at = project({ x: box.cx, y: box.cy });
        return (
          <g key={letter}>
            <path className="plan-floor" fill={vantageFill} d={toPath(boxCorners(box), project)} />
            <text className="plan-tag" x={at.x} y={at.y} textAnchor="middle" dominantBaseline="central">
              {letter}
            </text>
          </g>
        );
      })}
      {piece.levels.slice(1).map(({ height, outline: level }) => (
        <path key={height} className="plan-floor" fill={vantageFill} d={toPath(level, project)} />
      ))}
      <path className="plan-body" data-low={hasWallHeights || undefined} d={body} />
      {tallWalls.length > 0 ? (
        <path className="plan-body" d={tallWalls.map((wall) => toPath(boxCorners(wall), project)).join("")} />
      ) : null}
      {piece.doors.map((door) => (
        <path key={`${door.cx}:${door.cy}`} className="plan-door" d={toPath(boxCorners(door), project)} />
      ))}
      {windows.length > 0 ? <path className="plan-bars" d={windows.map((wall) => spanLine(wall, project)).join("")} /> : null}
      {spec.weight === "light" ? <path fill={lightFill} d={outline} /> : null}
      {spec.shape === "block" && spec.vantage ? <path className="plan-roof" fill={vantageFill} d={outline} /> : null}
      <text
        className={isTagOnBody ? "plan-tag plan-tag-inside" : "plan-tag"}
        x={tag.x}
        y={tag.y}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {piece.id}
      </text>
    </g>
  );
}

function ObjectiveShape({
  at,
  controlPx,
  tokenPx,
  number,
  color,
  isMuted,
}: {
  at: Point;
  controlPx: number;
  tokenPx: number;
  number: number;
  color: string;
  isMuted: boolean;
}) {
  return (
    <g className="plan-objective" data-muted={isMuted || undefined} style={vars({ "--pc": color, "--i": number })}>
      <circle className="plan-control" cx={at.x} cy={at.y} r={controlPx} />
      <circle className="plan-token" cx={at.x} cy={at.y} r={tokenPx} />
      <text x={at.x} y={at.y} textAnchor="middle" dominantBaseline="central">
        {number}
      </text>
    </g>
  );
}

function Rulers({ map, projection }: { map: GeneratedMap; projection: PlanProjection }) {
  const { project, turn, bounds, size, scale } = projection;
  const [spanX, spanY] = turn % 2 === 0 ? [map.width, map.height] : [map.height, map.width];
  const origin = project(rotateQuarter({ x: -spanX / 2, y: -spanY / 2 }, -turn));
  const labelEvery = scale > 26 ? 1 : TICK_EVERY;
  const ticks = (span: number, start: number, from: number, to: number) =>
    Array.from({ length: span + 1 }, (_, i) => ({ inch: i, px: start + i * scale })).filter(
      ({ px }) => px >= from - 0.5 && px <= to + 0.5,
    );
  return (
    <g className="plan-ruler" aria-hidden="true">
      <path d={`M0 0H${size.width}V${RULER_PX}H${RULER_PX}V${size.height}H0Z`} />
      {ticks(spanX, origin.x, bounds.left, bounds.right).map(({ inch, px }) => (
        <g key={`x${inch}`}>
          <line x1={px} x2={px} y1={RULER_PX} y2={RULER_PX - (inch % TICK_EVERY === 0 ? 7 : 4)} />
          {inch % labelEvery === 0 && px < size.width - 8 && px > RULER_PX + 2 ? (
            <text x={px} y={9} textAnchor="middle" dominantBaseline="central">
              {inch}
            </text>
          ) : null}
        </g>
      ))}
      {ticks(spanY, origin.y, bounds.top, bounds.bottom).map(({ inch, px }) => (
        <g key={`y${inch}`}>
          <line y1={px} y2={px} x1={RULER_PX} x2={RULER_PX - (inch % TICK_EVERY === 0 ? 7 : 4)} />
          {inch % labelEvery === 0 && px < size.height - 8 && px > RULER_PX + 6 ? (
            <text x={8} y={px} textAnchor="middle" dominantBaseline="central">
              {inch}
            </text>
          ) : null}
        </g>
      ))}
    </g>
  );
}
