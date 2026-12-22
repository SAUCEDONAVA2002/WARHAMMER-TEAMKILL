import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import type { Point } from "../../lib/mapGenerator";

export const RULER_PX = 24;
const EDGE_PX = 6;
const MAX_ZOOM = 5;
const TAP_SLOP_PX = 8;
const GLIDE_MS = 280;
/** Girar la mesa cuesta reorientarse: solo compensa si las medidas crecen bastante. */
const WORTH_TURNING = 1.12;

interface View {
  x: number;
  y: number;
  zoom: number;
}

export interface PlanProjection {
  /** Píxeles por pulgada. */
  scale: number;
  turn: number;
  project: (p: Point) => Point;
  unproject: (p: Point) => Point;
  bounds: { left: number; top: number; right: number; bottom: number };
  size: { width: number; height: number };
}

export function rotateQuarter(p: Point, turn: number): Point {
  switch (((turn % 4) + 4) % 4) {
    case 1:
      return { x: -p.y, y: p.x };
    case 2:
      return { x: -p.x, y: -p.y };
    case 3:
      return { x: p.y, y: -p.x };
    default:
      return p;
  }
}

const HOME: View = { x: 0, y: 0, zoom: 1 };

interface PlanViewInput {
  container: RefObject<HTMLDivElement | null>;
  surface: RefObject<SVGSVGElement | null>;
  board: { width: number; height: number };
  onTap: (p: Point, scale: number) => void;
  /** A pantalla completa no hay página que mover: la rueda amplía sin Ctrl. */
  isFull: boolean;
}

export function usePlanView({ container, surface, board, onTap, isFull }: PlanViewInput) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View>(HOME);
  const [chosenTurn, setChosenTurn] = useState<number | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ view: View; anchor: Point; spread: number; moved: boolean } | null>(null);
  const glide = useRef(0);
  const wasDragged = useRef(false);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [container]);

  const plotWidth = Math.max(1, size.width - RULER_PX - EDGE_PX);
  const plotHeight = Math.max(1, size.height - RULER_PX - EDGE_PX);
  const fitFor = useCallback(
    (turn: number) => {
      const [w, h] = turn % 2 === 0 ? [board.width, board.height] : [board.height, board.width];
      return Math.min(plotWidth / w, plotHeight / h);
    },
    [board.width, board.height, plotWidth, plotHeight],
  );
  const turn = chosenTurn ?? (fitFor(1) > fitFor(0) * WORTH_TURNING ? 1 : 0);
  const fit = fitFor(turn);

  const clampView = useCallback(
    (next: View): View => {
      const zoom = Math.min(MAX_ZOOM, Math.max(1, next.zoom));
      const [visibleX, visibleY] = turn % 2 === 0 ? [plotWidth, plotHeight] : [plotHeight, plotWidth];
      const roomX = Math.max(0, board.width / 2 + 0.5 - visibleX / (2 * fit * zoom));
      const roomY = Math.max(0, board.height / 2 + 0.5 - visibleY / (2 * fit * zoom));
      return {
        zoom,
        x: Math.min(roomX, Math.max(-roomX, next.x)),
        y: Math.min(roomY, Math.max(-roomY, next.y)),
      };
    },
    [board.width, board.height, fit, plotWidth, plotHeight, turn],
  );

  const current = clampView(view);
  const projection = useMemo((): PlanProjection => {
    const scale = fit * current.zoom;
    const originX = RULER_PX + plotWidth / 2;
    const originY = RULER_PX + plotHeight / 2;
    return {
      scale,
      turn,
      project: (p) => {
        const r = rotateQuarter({ x: p.x - current.x, y: p.y - current.y }, turn);
        return { x: originX + r.x * scale, y: originY + r.y * scale };
      },
      unproject: (p) => {
        const r = rotateQuarter({ x: (p.x - originX) / scale, y: (p.y - originY) / scale }, -turn);
        return { x: r.x + current.x, y: r.y + current.y };
      },
      bounds: {
        left: RULER_PX,
        top: RULER_PX,
        right: size.width - 2,
        bottom: size.height - 2,
      },
      size,
    };
  }, [current.x, current.y, current.zoom, fit, plotHeight, plotWidth, size, turn]);

  const glideTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(glide.current);
      const goal = clampView(target);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setView(goal);
        return;
      }
      const started = performance.now();
      let origin: View | null = null;
      const move = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - started) / GLIDE_MS));
        const eased = 1 - (1 - t) ** 3;
        setView((latest) => {
          origin ??= latest;
          return {
            x: origin.x + (goal.x - origin.x) * eased,
            y: origin.y + (goal.y - origin.y) * eased,
            zoom: origin.zoom + (goal.zoom - origin.zoom) * eased,
          };
        });
        if (t < 1) glide.current = requestAnimationFrame(move);
      };
      glide.current = requestAnimationFrame(move);
    },
    [clampView],
  );

  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  const frame = useCallback(
    (points: Point[] | null) => {
      if (!points || points.length === 0) {
        glideTo(HOME);
        return;
      }
      const xs = points.map((p) => p.x);
      const ys = points.map((p) => p.y);
      const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const margin = 3;
      const [spanX, spanY] =
        turn % 2 === 0
          ? [maxX - minX + margin, maxY - minY + margin]
          : [maxY - minY + margin, maxX - minX + margin];
      glideTo({
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        zoom: Math.min(plotWidth / spanX, plotHeight / spanY) / fit,
      });
    },
    [fit, glideTo, plotHeight, plotWidth, turn],
  );

  const localPoint = (event: MouseEvent): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const beginGesture = (moved: boolean) => {
    const [a, b] = [...pointers.current.values()];
    if (!a) return;
    const middle = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
    gesture.current = {
      view: current,
      anchor: projection.unproject(middle),
      spread: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0,
      moved,
    };
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    cancelAnimationFrame(glide.current);
    wasDragged.current = false;
    pointers.current.set(event.pointerId, localPoint(event));
    event.currentTarget.setPointerCapture(event.pointerId);
    beginGesture(pointers.current.size > 1);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const from = pointers.current.get(event.pointerId);
    const active = gesture.current;
    if (!from || !active) return;
    const to = localPoint(event);
    if (!active.moved && Math.hypot(to.x - from.x, to.y - from.y) < TAP_SLOP_PX) return;
    if (!active.moved) {
      active.moved = true;
      active.anchor = projection.unproject(to);
    }
    pointers.current.set(event.pointerId, to);
    const [a, b] = [...pointers.current.values()];
    if (!a) return;
    const middle = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
    const zoom =
      b && active.spread > 0
        ? Math.min(MAX_ZOOM, Math.max(1, active.view.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / active.spread)))
        : active.view.zoom;
    const scale = fit * zoom;
    const offset = rotateQuarter(
      { x: (middle.x - RULER_PX - plotWidth / 2) / scale, y: (middle.y - RULER_PX - plotHeight / 2) / scale },
      -turn,
    );
    setView(clampView({ x: active.anchor.x - offset.x, y: active.anchor.y - offset.y, zoom }));
  };

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    if (gesture.current?.moved) wasDragged.current = true;
    pointers.current.delete(event.pointerId);
    if (pointers.current.size > 0) beginGesture(true);
    else gesture.current = null;
  };

  /* En click y no en pointerup: si la hoja se mueve antes, el click del dedo cae en otro botón. */
  const onClick = (event: MouseEvent<SVGSVGElement>) => {
    if (!wasDragged.current) onTap(projection.unproject(localPoint(event)), projection.scale);
  };

  const isZoomed = current.zoom > 1.01;
  useEffect(() => {
    const element = surface.current;
    if (!element) return;
    const holdPage = (event: TouchEvent) => {
      if (event.cancelable && (event.touches.length > 1 || isZoomed || isFull)) event.preventDefault();
    };
    const pinchWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !isFull) return;
      event.preventDefault();
      cancelAnimationFrame(glide.current);
      const box = element.getBoundingClientRect();
      const offset = rotateQuarter(
        {
          x: event.clientX - box.left - RULER_PX - plotWidth / 2,
          y: event.clientY - box.top - RULER_PX - plotHeight / 2,
        },
        -turn,
      );
      const speed = event.ctrlKey ? 200 : 600;
      // El punto bajo el cursor se queda donde está.
      setView((latest) => {
        const zoom = Math.min(MAX_ZOOM, Math.max(1, latest.zoom * Math.exp(-event.deltaY / speed)));
        const shift = 1 / (fit * latest.zoom) - 1 / (fit * zoom);
        return clampView({ x: latest.x + offset.x * shift, y: latest.y + offset.y * shift, zoom });
      });
    };
    element.addEventListener("touchmove", holdPage, { passive: false });
    element.addEventListener("wheel", pinchWheel, { passive: false });
    return () => {
      element.removeEventListener("touchmove", holdPage);
      element.removeEventListener("wheel", pinchWheel);
    };
  }, [clampView, fit, isFull, isZoomed, plotHeight, plotWidth, surface, turn]);

  return {
    projection,
    isZoomed,
    canZoomIn: current.zoom < MAX_ZOOM - 0.01,
    frame,
    zoomBy: (factor: number) => glideTo({ ...current, zoom: current.zoom * factor }),
    turnBoard: () => {
      setChosenTurn((turn + 1) % 4);
      setView(HOME);
    },
    handlers: { onClick, onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
