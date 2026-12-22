import { useEffect, useId, useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { ExternalLink, Eye, EyeOff, RotateCcw } from "lucide-react";
import {
  type KitPiece,
  type MiniatureKit,
  PAINT_SLOTS,
  type PaintSlot,
  getMiniatureKit,
  modelUrl,
} from "../lib/miniatureKit";
import type { OperativeTemplate } from "../types/game";
import { MiniPortrait } from "./hud/MiniPortrait";

export interface MiniatureViewer3DProps {
  operative: OperativeTemplate;
  factionName: string;
  factionColor: string;
  allegiance?: "Imperium" | "Caos" | "Xenos";
  portraitUrl?: string;
  stlCatalogUrl?: string;
  stlCatalogLabel?: string;
  showHoloPortraitDefault?: boolean;
  wounded?: boolean;
  incapacitated?: boolean;
  compact?: boolean;
}

const MIN_YAW_RAD = -Math.PI / 2;
const MAX_YAW_RAD = Math.PI / 2;

function clampYawRad(rad: number): number {
  return Math.max(MIN_YAW_RAD, Math.min(MAX_YAW_RAD, rad));
}

function clampAngleDeg(deg: number): number {
  return Math.max(-90, Math.min(90, Math.round(deg)));
}

function degToRad(deg: number): number {
  return clampYawRad((deg * Math.PI) / 180);
}

function radToDeg(rad: number): number {
  return clampAngleDeg((clampYawRad(rad) * 180) / Math.PI);
}

type Three = typeof THREE;

interface Engine {
  three: Three;
  loader: import("three/examples/jsm/loaders/GLTFLoader.js").GLTFLoader;
}

interface RawPart {
  position: Float32Array;
  normal: Float32Array;
  /** Por vértice: ranura de color, oclusión, filo y un byte libre. */
  paint: Uint8Array;
  index: Uint16Array;
}

interface RawModel {
  parts: Map<string, RawPart>;
  anchors: Map<string, THREE.Matrix4>;
}

interface Stage {
  rotate: (rad: number) => void;
  showHolo: (visible: boolean) => void;
  dispose: () => void;
}

interface StageOptions {
  container: HTMLDivElement;
  kit: MiniatureKit;
  operative: OperativeTemplate;
  factionColor: string;
  portrait?: string;
  yaw: number;
  holo: boolean;
  wounded: boolean;
  incapacitated: boolean;
  reducedMotion: boolean;
  signal: AbortSignal;
  onContextLost: () => void;
}

type ViewerStatus = "loading" | "ready" | "error";

const STATUS_TEXT: Record<ViewerStatus, string> = {
  loading: "Cargando miniatura",
  ready: "Miniatura lista",
  error: "Modelo 3D no disponible. Se muestra la foto.",
};

const FIGURE_FLOOR_Y = 0.165;
const HOLO_SCALE = 0.72;
/** La foto queda por detrás de la figura para no taparla. */
const HOLO_Z = -0.7;
const ENTER_MS = 480;
const FRAME_MS = 1000 / 30;
/** Cuánto se apagan los colores para que parezcan pintura acrílica y no plástico. */
const PAINT_MUTE = 0.3;
const POLISHED_SLOTS: ReadonlySet<PaintSlot> = new Set(["armor", "armor2", "trim", "metal"]);

let enginePromise: Promise<Engine> | null = null;
/** Datos de CPU compartidos entre aperturas. Lo que sube a la GPU es de cada visor y se libera al cerrarlo. */
const modelCache = new Map<string, Promise<RawModel>>();

function loadEngine(): Promise<Engine> {
  enginePromise ??= Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
  ])
    .then(([three, { GLTFLoader }, { MeshoptDecoder }]) => {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      return { three, loader };
    })
    .catch((error: unknown) => {
      enginePromise = null;
      throw error;
    });
  return enginePromise;
}

function loadModel({ three, loader }: Engine, file: string): Promise<RawModel> {
  const cached = modelCache.get(file);
  if (cached) return cached;
  const pending = loader
    .loadAsync(modelUrl(file))
    .then(({ scene }) => {
      scene.updateMatrixWorld(true);
      const model: RawModel = { parts: new Map(), anchors: new Map() };
      scene.traverse((node) => {
        if (node instanceof three.Mesh) {
          const geometry: THREE.BufferGeometry = node.geometry;
          const position = geometry.getAttribute("position");
          const normal = geometry.getAttribute("normal");
          const paint = geometry.getAttribute("_pintura");
          const index = geometry.getIndex();
          if (!index) return;
          const point = new three.Vector3();
          const part: RawPart = {
            position: new Float32Array(position.count * 3),
            normal: new Float32Array(position.count * 3),
            paint: new Uint8Array(position.count * 4),
            index: Uint16Array.from(index.array),
          };
          for (let i = 0; i < position.count; i += 1) {
            point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
            point.toArray(part.position, i * 3);
            point.fromBufferAttribute(normal, i).toArray(part.normal, i * 3);
            part.paint[i * 4] = paint.getX(i);
            part.paint[i * 4 + 1] = paint.getY(i);
            part.paint[i * 4 + 2] = paint.getZ(i);
          }
          model.parts.set(node.name, part);
        } else if (node.name.startsWith("ancla_")) {
          model.anchors.set(node.name.slice("ancla_".length), node.matrixWorld.clone());
        }
      });
      return model;
    })
    .catch((error: unknown) => {
      modelCache.delete(file);
      throw error;
    });
  modelCache.set(file, pending);
  return pending;
}

function pieceMatrix(
  three: Three,
  piece: KitPiece,
  model: RawModel,
  models: RawModel[],
  matrices: THREE.Matrix4[],
): THREE.Matrix4 {
  const matrix = new three.Matrix4();
  if (piece.parent !== undefined) matrix.copy(matrices[piece.parent]);
  if (piece.anchor) {
    const anchor = models[piece.parent ?? 0].anchors.get(piece.anchor);
    if (!anchor) throw new Error(`Falta el anclaje ${piece.anchor}`);
    matrix.multiply(anchor);
  }
  const turn = new three.Matrix4().makeRotationY(((piece.yawDeg ?? 0) * Math.PI) / 180);
  const pivot = piece.pivot ? model.anchors.get(piece.pivot) : undefined;
  if (pivot) {
    matrix.multiply(pivot).multiply(turn).multiply(pivot.clone().invert());
  } else {
    matrix.multiply(turn);
  }
  const scale = piece.scale ?? 1;
  return matrix.scale(new three.Vector3(scale, scale, scale));
}

/** Une todas las piezas en tres mallas (pulido, mate y brillo) con el color pintado por vértice. */
function assembleFigure(
  three: Three,
  kit: MiniatureKit,
  models: RawModel[],
): { group: THREE.Group; glow: THREE.MeshStandardMaterial } {
  const buckets = ["polished", "matte", "glow"].map(() => ({
    position: [] as number[],
    normal: [] as number[],
    color: [] as number[],
    index: [] as number[],
  }));
  const bucketOf = PAINT_SLOTS.map((slot) =>
    slot === "glow" ? 2 : POLISHED_SLOTS.has(slot) ? 0 : 1,
  );
  const matrices: THREE.Matrix4[] = [];
  const point = new three.Vector3();
  const color = new three.Color();
  const gray = new three.Color();
  let floor = Number.POSITIVE_INFINITY;

  kit.pieces.forEach((piece, pieceIndex) => {
    const model = models[pieceIndex];
    const matrix = pieceMatrix(three, piece, model, models, matrices);
    matrices.push(matrix);
    const slotColors = PAINT_SLOTS.map((slot) => {
      const paint = new three.Color(piece.colors?.[slot] ?? kit.colors[slot]);
      const luminance = 0.2126 * paint.r + 0.7152 * paint.g + 0.0722 * paint.b;
      return paint.lerp(gray.setRGB(luminance, luminance, luminance), PAINT_MUTE);
    });
    const normalMatrix = new three.Matrix3().getNormalMatrix(matrix);
    for (const name of piece.parts ?? model.parts.keys()) {
      const part = model.parts.get(name);
      if (!part) throw new Error(`Falta la pieza ${name} en ${piece.file}`);
      const count = part.position.length / 3;
      const remap = new Uint32Array(count);
      for (let i = 0; i < count; i += 1) {
        const slot = part.paint[i * 4];
        const bucket = buckets[bucketOf[slot]];
        remap[i] = bucket.position.length / 3;
        point.fromArray(part.position, i * 3).applyMatrix4(matrix);
        if (pieceIndex === 0) floor = Math.min(floor, point.y);
        bucket.position.push(point.x, point.y, point.z);
        point.fromArray(part.normal, i * 3).applyMatrix3(normalMatrix).normalize();
        bucket.normal.push(point.x, point.y, point.z);
        const wash = 0.22 + 0.78 * (part.paint[i * 4 + 1] / 255);
        const zenith = 0.9 + 0.16 * point.y;
        const edge = (part.paint[i * 4 + 2] / 255) * 0.3;
        color.copy(slotColors[slot]).multiplyScalar(wash * zenith);
        bucket.color.push(
          color.r + (slotColors[slot].r * 0.7 + 0.12) * edge,
          color.g + (slotColors[slot].g * 0.7 + 0.12) * edge,
          color.b + (slotColors[slot].b * 0.7 + 0.12) * edge,
        );
      }
      for (let i = 0; i < part.index.length; i += 3) {
        const a = part.index[i];
        const bucket = buckets[bucketOf[part.paint[a * 4]]];
        bucket.index.push(remap[a], remap[part.index[i + 1]], remap[part.index[i + 2]]);
      }
    }
  });

  const glow = new three.MeshStandardMaterial({
    color: 0x000000,
    emissive: new three.Color(kit.colors.glow),
    emissiveIntensity: 1.3,
    roughness: 0.3,
  });
  const materials = [
    new three.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.22 }),
    new three.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 }),
    glow,
  ];
  const group = new three.Group();
  buckets.forEach((bucket, i) => {
    if (bucket.index.length === 0) {
      materials[i].dispose();
      return;
    }
    const geometry = new three.BufferGeometry();
    geometry.setAttribute("position", new three.Float32BufferAttribute(bucket.position, 3));
    geometry.setAttribute("normal", new three.Float32BufferAttribute(bucket.normal, 3));
    if (i !== 2) geometry.setAttribute("color", new three.Float32BufferAttribute(bucket.color, 3));
    geometry.setIndex(bucket.index);
    const mesh = new three.Mesh(geometry, materials[i]);
    mesh.position.y = -floor;
    mesh.castShadow = i !== 2;
    mesh.receiveShadow = i !== 2;
    group.add(mesh);
  });
  group.scale.setScalar(kit.scale);
  return { group, glow };
}

function createWarzoneBaseTexture(three: Three): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
    grad.addColorStop(0, "#41372e");
    grad.addColorStop(0.65, "#2b241e");
    grad.addColorStop(1, "#1a1512");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Deterministic battlefield grit & scorch speckles
    let h = 2166136261;
    const nextRand = (): number => {
      h ^= 0x9e3779b9;
      h = Math.imul(h, 16777619);
      return (h >>> 0) / 4294967295;
    };

    for (let i = 0; i < 220; i += 1) {
      const x = nextRand() * size;
      const y = nextRand() * size;
      const r = 1 + nextRand() * 3.5;
      ctx.fillStyle =
        i % 3 === 0
          ? "rgba(110, 92, 76, 0.36)"
          : i % 3 === 1
            ? "rgba(22, 18, 15, 0.48)"
            : "rgba(170, 146, 122, 0.18)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle crack lines
    ctx.strokeStyle = "rgba(15, 11, 9, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 86);
    ctx.lineTo(116, 122);
    ctx.lineTo(192, 108);
    ctx.moveTo(116, 122);
    ctx.lineTo(148, 206);
    ctx.stroke();
  }

  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = three.SRGBColorSpace;
  return tex;
}

function createHoloFallbackTexture(
  three: Three,
  codename: string,
  role: string,
  accentHex: string,
): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0e0c0a";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#ffb340";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Subtle scanlines
    ctx.fillStyle = "rgba(255, 179, 64, 0.08)";
    for (let y = 16; y < h - 16; y += 8) {
      ctx.fillRect(14, y, w - 28, 2);
    }

    // Faction badge circle
    ctx.strokeStyle = accentHex || "#c93a08";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, 118, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fffaf2";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initials = codename
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
    ctx.fillText(initials || "KT", w / 2, 118);

    ctx.fillStyle = "#ffb340";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(codename.slice(0, 18).toUpperCase(), w / 2, 212);

    ctx.fillStyle = "#d8c9b6";
    ctx.font = "14px sans-serif";
    ctx.fillText(role.slice(0, 24), w / 2, 246);
  }

  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = three.SRGBColorSpace;
  return tex;
}

function disposeScene(three: Three, scene: THREE.Scene): void {
  scene.traverse((object) => {
    if (!(object instanceof three.Mesh)) return;
    object.geometry.dispose();
    const material: THREE.Material = object.material;
    if (
      material instanceof three.MeshStandardMaterial ||
      material instanceof three.MeshBasicMaterial
    ) {
      material.map?.dispose();
    }
    material.dispose();
  });
}

async function mountStage(options: StageOptions): Promise<Stage> {
  const { container, kit, operative, factionColor, incapacitated, reducedMotion } = options;
  const engine = await loadEngine();
  const { three } = engine;
  const models = await Promise.all(kit.pieces.map((piece) => loadModel(engine, piece.file)));
  options.signal.throwIfAborted();
  const figure = assembleFigure(three, kit, models);

  const renderer = new three.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = three.SRGBColorSpace;
  renderer.toneMapping = three.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = three.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  container.replaceChildren(renderer.domElement);

  const scene = new three.Scene();
  scene.add(new three.AmbientLight(0xf3ece4, 0.95));
  const keyLight = new three.DirectionalLight(0xfff5e8, 2.4);
  keyLight.position.set(2.8, 4.6, 3.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -2.4;
  keyLight.shadow.camera.right = 2.4;
  keyLight.shadow.camera.top = 2.4;
  keyLight.shadow.camera.bottom = -2.4;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  const rimLight = new three.DirectionalLight(new three.Color(factionColor || "#c93a08"), 1.6);
  rimLight.position.set(-3.2, 2.5, -2.6);
  scene.add(rimLight);
  const fillLight = new three.DirectionalLight(0x9fb8d8, 0.8);
  fillLight.position.set(-2.2, 1.6, 2.8);
  scene.add(fillLight);

  const ground = new three.Mesh(
    new three.CircleGeometry(1.75, 48),
    new three.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.96, metalness: 0.05 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const turntable = new three.Group();
  turntable.rotation.y = clampYawRad(options.yaw);
  scene.add(turntable);

  const baseScale = Math.max(0.84, Math.min(1.42, (operative.baseMm || 32) / 32));
  const baseRadius = 0.7 * baseScale;
  const baseRim = new three.Mesh(
    new three.CylinderGeometry(baseRadius * 0.91, baseRadius, 0.14, 48),
    new three.MeshStandardMaterial({ color: 0x100d0c, roughness: 0.52, metalness: 0.18 }),
  );
  baseRim.position.y = 0.07;
  baseRim.castShadow = true;
  baseRim.receiveShadow = true;
  turntable.add(baseRim);
  const baseTop = new three.Mesh(
    new three.CylinderGeometry(baseRadius * 0.9, baseRadius * 0.9, 0.03, 48),
    new three.MeshStandardMaterial({
      map: createWarzoneBaseTexture(three),
      roughness: 0.92,
      metalness: 0.05,
    }),
  );
  baseTop.position.y = 0.15;
  baseTop.receiveShadow = true;
  turntable.add(baseTop);

  if (options.wounded || incapacitated) {
    const statusRing = new three.Mesh(
      new three.RingGeometry(baseRadius * 1.02, baseRadius * 1.1, 48),
      new three.MeshBasicMaterial({
        color: incapacitated ? 0xb92c32 : 0xffb340,
        transparent: true,
        opacity: 0.78,
        side: three.DoubleSide,
      }),
    );
    statusRing.rotation.x = -Math.PI / 2;
    statusRing.position.y = 0.015;
    turntable.add(statusRing);
  }

  figure.group.position.y = FIGURE_FLOOR_Y;
  turntable.add(figure.group);
  if (incapacitated) figure.glow.emissiveIntensity = 0.15;

  const bounds = new three.Box3().setFromObject(figure.group);
  const reach = Math.max(
    baseRadius,
    Math.hypot(
      Math.max(-bounds.min.x, bounds.max.x),
      Math.max(-bounds.min.z, bounds.max.z) * 0.6,
    ),
  );

  const holoGroup = new three.Group();
  holoGroup.rotation.y = -0.32;
  holoGroup.scale.setScalar(HOLO_SCALE);
  holoGroup.visible = options.holo;
  scene.add(holoGroup);
  const plaqueMaterial = new three.MeshBasicMaterial({
    map: createHoloFallbackTexture(
      three,
      operative.codename || operative.name,
      operative.role,
      factionColor,
    ),
    transparent: true,
    opacity: 0.92,
    side: three.DoubleSide,
  });
  const plaque = new three.Mesh(new three.PlaneGeometry(0.68, 0.86), plaqueMaterial);
  holoGroup.add(plaque);
  const plaqueFrame = new three.Mesh(
    new three.BoxGeometry(0.73, 0.91, 0.02),
    new three.MeshBasicMaterial({ color: 0xffb340, transparent: true, opacity: 0.35 }),
  );
  plaqueFrame.position.z = -0.015;
  holoGroup.add(plaqueFrame);
  const emitter = new three.Mesh(
    new three.CylinderGeometry(0.06, 0.08, 0.06, 14),
    new three.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.38, metalness: 0.72 }),
  );
  emitter.position.y = -0.52;
  holoGroup.add(emitter);

  const camera = new three.PerspectiveCamera(34, 1, 0.1, 40);
  const frameCamera = () => {
    const width = Math.max(220, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    const tan = Math.tan((17 * Math.PI) / 180);
    const halfHeight = Math.max(0.86, bounds.max.y / 2 + 0.12);
    const distance = Math.max(halfHeight / tan, (reach + 0.1) / (tan * (width / height))) + 0.45;
    camera.aspect = width / height;
    camera.position.set(0, halfHeight + distance * 0.17, distance);
    camera.lookAt(0, halfHeight - 0.06, 0);
    camera.updateProjectionMatrix();
    const holoReach = (distance - HOLO_Z) * tan * camera.aspect;
    holoGroup.position.set(holoReach - 0.42 * HOLO_SCALE, halfHeight * 1.2, HOLO_Z);
    renderer.setSize(width, height);
  };

  let disposed = false;
  let rafId = 0;
  let onScreen = true;
  let lastFrameMs = 0;
  const startMs = performance.now();
  const animated = !reducedMotion && !incapacitated;

  const draw = (shadows: boolean) => {
    if (disposed) return;
    if (shadows) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };
  const tick = (nowMs: number) => {
    rafId = window.requestAnimationFrame(tick);
    if (nowMs - lastFrameMs < FRAME_MS - 2) return;
    lastFrameMs = nowMs;
    const elapsed = nowMs - startMs;
    const progress = Math.min(1, Math.max(0, elapsed / ENTER_MS));
    const eased = 1 - (1 - progress) ** 3;
    const seconds = elapsed / 1000;
    figure.group.scale.setScalar(kit.scale * (0.9 + 0.1 * eased));
    figure.group.rotation.y = (1 - eased) * -0.6 + Math.sin(seconds * 0.7) * 0.035 * eased;
    figure.group.rotation.z = Math.sin(seconds * 1.1) * 0.008 * eased;
    figure.glow.emissiveIntensity = 1.3 + Math.sin(seconds * 2.4) * 0.25;
    draw(true);
  };
  const updateLoop = () => {
    const shouldRun = animated && onScreen && !document.hidden && !disposed;
    if (shouldRun && rafId === 0) {
      rafId = window.requestAnimationFrame(tick);
    } else if (!shouldRun && rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  if (options.portrait?.trim()) {
    new three.TextureLoader().setCrossOrigin("anonymous").load(options.portrait, (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      texture.colorSpace = three.SRGBColorSpace;
      plaqueMaterial.map?.dispose();
      plaqueMaterial.map = texture;
      const ratio = texture.image.width / texture.image.height / (0.68 / 0.86);
      plaque.scale.set(Math.min(1, ratio), Math.min(1, 1 / ratio), 1);
      plaqueFrame.scale.copy(plaque.scale);
      emitter.position.y = -0.46 * plaque.scale.y - 0.06;
      draw(false);
    });
  }

  const resizeObserver = new ResizeObserver(() => {
    frameCamera();
    draw(false);
  });
  resizeObserver.observe(container);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updateLoop();
  });
  visibilityObserver.observe(container);
  document.addEventListener("visibilitychange", updateLoop);
  const handleContextLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost();
  };
  renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

  frameCamera();
  draw(true);
  updateLoop();

  return {
    rotate: (rad) => {
      turntable.rotation.y = rad;
      if (rafId === 0) draw(true);
    },
    showHolo: (visible) => {
      holoGroup.visible = visible;
      if (rafId === 0) draw(true);
    },
    dispose: () => {
      disposed = true;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", updateLoop);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      disposeScene(three, scene);
      keyLight.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export function MiniatureViewer3D({
  operative,
  factionName,
  factionColor,
  portraitUrl,
  stlCatalogUrl,
  stlCatalogLabel,
  showHoloPortraitDefault = true,
  wounded = false,
  incapacitated = false,
  compact = false,
}: MiniatureViewer3DProps) {
  const sliderId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Stage | null>(null);
  const yawRef = useRef(0);
  const dragActiveRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYawRef = useRef(0);

  const [angleDeg, setAngleDeg] = useState(0);
  const [showHolo, setShowHolo] = useState(showHoloPortraitDefault);
  const [status, setStatus] = useState<ViewerStatus>("loading");
  const showHoloRef = useRef(showHolo);

  const effectivePortrait = portraitUrl ?? operative.portraitUrl;

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const kit = useMemo(() => getMiniatureKit(operative), [operative]);

  const syncMiniRotation = (rad: number) => {
    const clamped = clampYawRad(rad);
    yawRef.current = clamped;
    setAngleDeg(radToDeg(clamped));
    stageRef.current?.rotate(clamped);
  };

  useEffect(() => {
    showHoloRef.current = showHolo;
    stageRef.current?.showHolo(showHolo);
  }, [showHolo]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const controller = new AbortController();
    let stage: Stage | null = null;
    setStatus("loading");
    mountStage({
      container,
      kit,
      operative,
      factionColor,
      portrait: effectivePortrait,
      yaw: yawRef.current,
      holo: showHoloRef.current,
      wounded,
      incapacitated,
      reducedMotion: prefersReducedMotion,
      signal: controller.signal,
      onContextLost: () => setStatus("error"),
    })
      .then((mounted) => {
        if (controller.signal.aborted) {
          mounted.dispose();
          return;
        }
        stage = mounted;
        stageRef.current = mounted;
        mounted.rotate(yawRef.current);
        mounted.showHolo(showHoloRef.current);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.warn("Visor 3D no disponible", error);
        setStatus("error");
      });

    return () => {
      controller.abort();
      stage?.dispose();
      stageRef.current = null;
    };
  }, [
    effectivePortrait,
    factionColor,
    incapacitated,
    kit,
    operative,
    prefersReducedMotion,
    wounded,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragActiveRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartYawRef.current = yawRef.current;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragActiveRef.current) return;
    // Strictly horizontal drag -> strictly Y rotation clamped to [-PI/2, +PI/2]
    const dx = e.clientX - dragStartXRef.current;
    syncMiniRotation(dragStartYawRef.current + dx * 0.011);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragActiveRef.current) return;
    dragActiveRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleViewportKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      syncMiniRotation(degToRad(angleDeg - 5));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      syncMiniRotation(degToRad(angleDeg + 5));
    } else if (e.key === "Home") {
      e.preventDefault();
      syncMiniRotation(MIN_YAW_RAD);
    } else if (e.key === "End") {
      e.preventDefault();
      syncMiniRotation(MAX_YAW_RAD);
    }
  };

  const viewportHeight = compact ? "h-56 sm:h-64" : "h-72 sm:h-80";

  return (
    <div
      className="overflow-hidden rounded-lg border bg-[var(--surface)]"
      style={{ borderColor: "var(--border)" }}
    >
      {/* Header Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="min-w-0">
          <div className="font-sheet truncate text-sm font-bold tracking-wide text-[var(--text)] uppercase">
            {operative.name}
          </div>
          <div className="truncate text-xs text-[var(--dim)]">
            {factionName} · Peana {operative.baseMm}mm · {operative.role}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {effectivePortrait && (
            <button
              type="button"
              onClick={() => setShowHolo((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--amber)] focus-visible:outline-offset-2"
              style={{
                borderColor: showHolo ? "var(--amber)" : "var(--border)",
                background: "var(--surface-2)",
                color: showHolo ? "var(--amber)" : "var(--dim)",
              }}
              aria-pressed={showHolo}
            >
              {showHolo ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>Holo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => syncMiniRotation(0)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded border px-2.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--amber)] focus-visible:outline-offset-2"
            style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
            aria-label="Centrar ángulo de miniatura a 0 grados"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>0°</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D Viewport (Strict Y-axis [-90°, +90°]) */}
      <div
        role="region"
        aria-label={`Visor 3D de ${operative.name}, rotación horizontal limitada de -90 a +90 grados`}
        tabIndex={0}
        onKeyDown={handleViewportKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative w-full cursor-grab select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-[var(--amber)] focus-visible:outline-offset-[-2px] ${viewportHeight}`}
        style={{
          touchAction: "pan-y",
          background:
            "radial-gradient(circle at 50% 42%, rgba(201, 58, 8, 0.14), rgba(7, 6, 6, 0.96) 72%)",
        }}
      >
        <div ref={containerRef} className="h-full w-full" aria-hidden="true" />

        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-[var(--t-ui)]"
          style={{ opacity: status === "ready" ? 0 : 1 }}
          aria-hidden={status === "ready"}
        >
          <MiniPortrait
            src={effectivePortrait}
            alt={status === "ready" ? "" : `Foto de ${operative.name}`}
            eager
            fallback={<span className="text-sm font-semibold text-[var(--text)]">{operative.name}</span>}
            className="h-full w-full"
          />
        </div>
        <p
          role="status"
          className={
            status === "ready"
              ? "sr-only"
              : "pointer-events-none absolute left-3 top-2 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text)]"
          }
        >
          {STATUS_TEXT[status]}
        </p>

        <div
          className="pointer-events-none absolute bottom-2 left-3 rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums"
          style={{
            borderColor: "var(--border)",
            background: "rgba(20, 17, 16, 0.86)",
            color: "var(--dim)",
          }}
        >
          Arrastra horizontalmente · Eje Y: {angleDeg > 0 ? `+${angleDeg}°` : `${angleDeg}°`}
        </div>
      </div>

      {/* Accessible Slider Control (-90° to +90°) + Optional Faction STL Link */}
      <div
        className="flex flex-col gap-2.5 border-t px-3 py-2.5"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <div className="flex items-center gap-3">
          <label
            htmlFor={sliderId}
            className="shrink-0 text-xs font-semibold uppercase tracking-wide text-[var(--dim)]"
          >
            Giro Y
          </label>
          <span className="w-8 text-right text-[11px] tabular-nums text-[var(--dim)]">
            -90°
          </span>
          <input
            id={sliderId}
            type="range"
            min={-90}
            max={90}
            step={1}
            value={angleDeg}
            onChange={(e) => syncMiniRotation(degToRad(Number(e.target.value)))}
            aria-label={`Ángulo horizontal de la miniatura ${operative.name} entre -90 y +90 grados`}
            className="min-h-[44px] w-full cursor-pointer accent-[#c93a08]"
          />
          <span className="w-8 text-[11px] tabular-nums text-[var(--dim)]">+90°</span>
          <span
            className="w-12 rounded border px-1.5 py-1 text-center text-xs font-bold tabular-nums"
            style={{
              borderColor: "var(--border)",
              background: "var(--surface-2)",
              color: "var(--accent-text)",
            }}
          >
            {angleDeg > 0 ? `+${angleDeg}°` : `${angleDeg}°`}
          </span>
        </div>

        {stlCatalogUrl && (
          <a
            href={stlCatalogUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded border px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors hover:border-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--amber)] focus-visible:outline-offset-2"
            style={{
              borderColor: "var(--border)",
              background: "var(--surface-2)",
              color: "var(--text)",
            }}
          >
            <ExternalLink className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
            <span>{stlCatalogLabel ?? `Catálogo STL de ${factionName}`}</span>
          </a>
        )}
      </div>
    </div>
  );
}
