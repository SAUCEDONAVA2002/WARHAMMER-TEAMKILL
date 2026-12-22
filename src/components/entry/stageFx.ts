import gsap from "gsap";
import { seamLines, type SeamLine } from "./stage";

interface Point {
  x: number;
  y: number;
}

/** Luz de una costura. GSAP anima estos números y el lienzo los dibuja. */
export interface SeamLight {
  /** Posición del destello que la recorre, de 0 a 1. */
  head: number;
  /** Intensidad de ese destello. */
  trail: number;
  /** Encendido de toda la costura. */
  flare: number;
}

export interface StageFx {
  lights: SeamLight[];
  pointOn: (seam: number, at?: number) => Point;
  /** Chispas alargadas que salen en la dirección del corte. */
  sparksOn: (seam: number, amount: number, power?: number) => void;
  sparksAt: (point: Point, amount: number, power?: number) => void;
  /** Onda con la silueta octogonal del sello. */
  wave: (point: Point, radius: number) => void;
  embers: (amount: number) => void;
  dispose: () => void;
}

interface Streak extends Point {
  vx: number;
  vy: number;
  age: number;
  life: number;
  width: number;
  hot: boolean;
}

interface Wave extends Point {
  age: number;
  radius: number;
}

interface Ember extends Point {
  rise: number;
  sway: number;
  phase: number;
  size: number;
  age: number;
  life: number;
}

const MAX_RATIO = 1.5;
const AMBIENT_FRAME_S = 1 / 32;
const WAVE_S = 0.7;
const TRAIL_LENGTH = 0.38;
const SPRITE_PX = 64;

const between = gsap.utils.random;

export function prefersStillness(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function glowSprite(core: string, halo: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE_PX;
  sprite.height = SPRITE_PX;
  const brush = sprite.getContext("2d");
  if (!brush) return sprite;
  const half = SPRITE_PX / 2;
  const glow = brush.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, core);
  glow.addColorStop(0.22, halo);
  glow.addColorStop(1, `${halo}00`);
  brush.fillStyle = glow;
  brush.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return sprite;
}

/** Un solo lienzo dibuja brasas, chispas, ondas y la luz de las costuras. */
export function createStageFx(canvas: HTMLCanvasElement, count: number): StageFx {
  const brush = canvas.getContext("2d");
  const tokens = getComputedStyle(canvas);
  const token = (name: string) => tokens.getPropertyValue(name).trim();
  const [white, amber, accent] = [token("--text"), token("--amber"), token("--accent")];
  const spark = glowSprite(white, amber);
  const coal = glowSprite(amber, accent);

  const lights: SeamLight[] = Array.from({ length: count - 1 }, () => ({ head: 0, trail: 0, flare: 0 }));
  let streaks: Streak[] = [];
  let waves: Wave[] = [];
  let embers: Ember[] = [];
  let seams: SeamLine[] = [];
  let width = 1;
  let height = 1;
  let clock = 0;
  let sinceDraw = 0;

  const measure = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    brush?.setTransform(ratio, 0, 0, ratio, 0, 0);
    seams = seamLines(count, window.matchMedia("(orientation: landscape)").matches);
  };

  const pointOn = (index: number, at = 0.5): Point => {
    const seam = seams[index];
    if (!seam) return { x: width / 2, y: height / 2 };
    return {
      x: (seam.x1 + (seam.x2 - seam.x1) * at) * width,
      y: (seam.y1 + (seam.y2 - seam.y1) * at) * height,
    };
  };

  const throwStreak = (from: Point, angle: number, power: number) => {
    const speed = between(260, 980) * power;
    streaks.push({
      ...from,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: between(0.32, 0.72),
      width: between(1, 2.8),
      hot: Math.random() < 0.4,
    });
  };

  const sparksOn = (index: number, amount: number, power = 1) => {
    const start = pointOn(index, 0);
    const end = pointOn(index, 1);
    const along = Math.atan2(end.y - start.y, end.x - start.x);
    for (let i = 0; i < amount; i += 1) {
      const way = i % 2 === 0 ? 0 : Math.PI;
      throwStreak(pointOn(index, between(0.36, 0.64)), along + way + between(-0.24, 0.24), power);
    }
  };

  const sparksAt = (point: Point, amount: number, power = 1) => {
    for (let i = 0; i < amount; i += 1) throwStreak(point, between(0, Math.PI * 2), power);
  };

  const lightEmber = (anywhere: boolean): Ember => ({
    x: between(0, width),
    y: anywhere ? between(height * 0.25, height) : height + 8,
    rise: between(14, 38),
    sway: between(4, 14),
    phase: between(0, Math.PI * 2),
    size: between(4, 11),
    age: 0,
    life: between(5, 11),
  });

  const line = (from: Point, to: Point) => {
    if (!brush) return;
    brush.beginPath();
    brush.moveTo(from.x, from.y);
    brush.lineTo(to.x, to.y);
    brush.stroke();
  };

  const drawLight = (light: SeamLight, index: number) => {
    if (!brush) return;
    if (light.flare > 0.01) {
      const from = pointOn(index, 0);
      const to = pointOn(index, 1);
      for (const [size, alpha, color] of [[36, 0.12, accent], [15, 0.26, amber], [5, 0.75, amber], [2, 1, white]] as const) {
        brush.globalAlpha = alpha * light.flare;
        brush.lineWidth = size;
        brush.strokeStyle = color;
        line(from, to);
      }
    }
    const tail = Math.max(0, light.head - TRAIL_LENGTH);
    const tip = Math.min(1, light.head);
    if (light.trail <= 0.01 || tip <= tail) return;
    const from = pointOn(index, light.head - TRAIL_LENGTH);
    const to = pointOn(index, light.head);
    const fade = brush.createLinearGradient(from.x, from.y, to.x, to.y);
    fade.addColorStop(0, `${accent}00`);
    fade.addColorStop(0.7, amber);
    fade.addColorStop(1, white);
    brush.strokeStyle = fade;
    for (const [size, alpha] of [[11, 0.28], [3.5, 1]] as const) {
      brush.globalAlpha = alpha * light.trail;
      brush.lineWidth = size;
      line(pointOn(index, tail), pointOn(index, tip));
    }
    if (light.head > 1) return;
    const size = 96 * light.trail;
    brush.globalAlpha = light.trail;
    brush.drawImage(spark, to.x - size / 2, to.y - size / 2, size, size);
  };

  const drawWave = (wave: Wave) => {
    if (!brush) return;
    const progress = wave.age / WAVE_S;
    const reach = wave.radius * (0.25 + 0.75 * (1 - (1 - progress) ** 3));
    for (const [scale, alpha, color] of [[1, 0.95, amber], [0.74, 0.5, white]] as const) {
      const far = reach * scale;
      const near = far * 0.4;
      brush.globalAlpha = alpha * (1 - progress) ** 1.6;
      brush.lineWidth = 1 + 11 * scale * (1 - progress);
      brush.strokeStyle = color;
      brush.beginPath();
      brush.moveTo(wave.x - near, wave.y - far);
      for (const [dx, dy] of [[near, -far], [far, -near], [far, near], [near, far], [-near, far], [-far, near], [-far, -near]] as const) {
        brush.lineTo(wave.x + dx, wave.y + dy);
      }
      brush.closePath();
      brush.stroke();
    }
  };

  const drawStreak = (streak: Streak) => {
    if (!brush) return;
    brush.globalAlpha = 1 - (streak.age / streak.life) ** 2;
    brush.lineWidth = streak.width;
    brush.strokeStyle = streak.hot ? white : amber;
    line(streak, { x: streak.x - streak.vx * 0.055, y: streak.y - streak.vy * 0.055 });
  };

  const drawEmber = (ember: Ember) => {
    if (!brush) return;
    const visible = Math.min(1, ember.age * 1.2, (ember.life - ember.age) * 0.8);
    brush.globalAlpha = Math.max(0, visible) * (0.6 + 0.3 * Math.sin(clock * 5 + ember.phase));
    const x = ember.x + Math.sin(clock * 0.9 + ember.phase) * ember.sway;
    brush.drawImage(coal, x - ember.size / 2, ember.y - ember.size / 2, ember.size, ember.size);
  };

  const advance = (step: number) => {
    const drag = Math.exp(-3.4 * step);
    for (const streak of streaks) {
      streak.age += step;
      streak.vx *= drag;
      streak.vy = streak.vy * drag + 240 * step;
      streak.x += streak.vx * step;
      streak.y += streak.vy * step;
    }
    for (const wave of waves) wave.age += step;
    for (const ember of embers) {
      ember.age += step;
      ember.y -= ember.rise * step;
    }
    streaks = streaks.filter((streak) => streak.age < streak.life);
    waves = waves.filter((wave) => wave.age < WAVE_S);
    embers = embers.map((ember) => (ember.age < ember.life && ember.y > -12 ? ember : lightEmber(false)));
  };

  let dirty = false;
  const draw = (_time: number, deltaMs: number) => {
    if (!brush) return;
    const elapsed = Math.min(deltaMs, 50) / 1000;
    clock += elapsed;
    sinceDraw += elapsed;
    const lit = lights.some((light) => light.trail > 0.01 || light.flare > 0.01);
    const moving = lit || streaks.length > 0 || waves.length > 0;
    if (!moving && embers.length === 0 && !dirty) return;
    // En reposo solo hay brasas lentas: a 30 cuadros se ven igual y gastan la mitad.
    if (!moving && sinceDraw < AMBIENT_FRAME_S) return;
    advance(sinceDraw);
    sinceDraw = 0;

    brush.globalAlpha = 1;
    brush.clearRect(0, 0, width, height);
    brush.globalCompositeOperation = "lighter";
    brush.lineCap = "round";
    embers.forEach(drawEmber);
    lights.forEach(drawLight);
    waves.forEach(drawWave);
    streaks.forEach(drawStreak);
    dirty = moving;
  };

  const followVisibility = () => {
    gsap.ticker.remove(draw);
    if (!document.hidden) gsap.ticker.add(draw);
  };

  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", followVisibility);
  followVisibility();

  return {
    lights,
    pointOn,
    sparksOn,
    sparksAt,
    wave: (point, radius) => {
      waves.push({ ...point, radius, age: 0 });
    },
    embers: (amount) => {
      embers = Array.from({ length: amount }, () => lightEmber(true));
    },
    dispose: () => {
      gsap.ticker.remove(draw);
      observer.disconnect();
      document.removeEventListener("visibilitychange", followVisibility);
    },
  };
}

/** Espera a que la escena recién montada se pinte: ese cuadro es largo y se comería el arranque. */
export function afterPaint(run: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(run);
  });
  return () => cancelAnimationFrame(frame);
}

/** Pausa la coreografía con la pestaña oculta y la retoma donde iba. */
export function pauseWhileHidden(animations: () => Array<gsap.core.Animation | null>): () => void {
  const sync = () => {
    for (const animation of animations()) animation?.paused(document.hidden);
  };
  document.addEventListener("visibilitychange", sync);
  return () => document.removeEventListener("visibilitychange", sync);
}

/** Cada pocos segundos un destello recorre las costuras. */
export function glintLoop(fx: StageFx): gsap.core.Timeline {
  const loop = gsap.timeline({ repeat: -1, repeatDelay: 2.8, delay: 1.6 });
  fx.lights.forEach((light, index) => {
    const forward = index % 2 === 0;
    loop.fromTo(
      light,
      { head: forward ? 0 : 1 + TRAIL_LENGTH, trail: 0.7 },
      { head: forward ? 1 + TRAIL_LENGTH : 0, duration: 1.15, ease: "sine.inOut", immediateRender: false },
      index * 0.24,
    );
    loop.set(light, { trail: 0 }, index * 0.24 + 1.15);
  });
  return loop;
}

/** Abre las franjas desde la costura central y deja ver la pantalla de abajo. */
export function openBands(bands: HTMLElement[], at = 0): gsap.core.Timeline {
  const landscape = window.matchMedia("(orientation: landscape)").matches;
  const middle = (bands.length - 1) / 2;
  const timeline = gsap.timeline();
  bands.forEach((band, index) => {
    const side = Math.sign(index - middle);
    const [open, slide] = landscape ? (["xPercent", "yPercent"] as const) : (["yPercent", "xPercent"] as const);
    timeline.to(
      band,
      { [side === 0 ? slide : open]: side === 0 ? -104 : side * 64, duration: 0.36, ease: "power2.in" },
      at,
    );
  });
  return timeline;
}
