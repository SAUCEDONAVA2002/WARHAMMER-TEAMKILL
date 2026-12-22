import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { openSharedSurface } from "../diceSurface";

export type DieMood = "idle" | "shake" | "thrown";

export interface InitiativeDie {
  element: HTMLCanvasElement;
  resize: (width: number, height: number) => void;
  /** Al lanzar, `value` es la cara que queda arriba y `side` hacia dónde se abre la tirada. */
  play: (mood: DieMood, throwTo?: { value: number; side: number; onLand: () => void }) => void;
  dispose: () => void;
}

const TILE = 192;
const PIP_RADIUS = TILE * 0.088;
const HALF = 0.5;
const FLOAT_HEIGHT = 1.02;
const BLEND_MS = 420;
const SHAKE_BLEND_MS = 140;
const THROW_MS = 1500;
const STILL_LAND_MS = 260;
/** El dado parado gasta batería sin que se note la diferencia: con la mitad de cuadros basta. */
const IDLE_FRAME_MS = 30;

/** Duración y altura de cada bote, como parte del total. La mesa es dura: pierde casi todo en el primero. */
const BOUNCES = [
  { until: 0.46, height: 0.8 },
  { until: 0.72, height: 0.34 },
  { until: 0.88, height: 0.1 },
  { until: 1, height: 0.035 },
] as const;

/** Cara de cada lado de la caja, en el orden de sus grupos: +x, -x, +y, -y, +z, -z. */
const SIDE_VALUES = [3, 4, 1, 6, 2, 5] as const;
const SIDE_NORMALS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

const PIPS: Record<number, Array<readonly [number, number]>> = {
  1: [[0.5, 0.5]],
  2: [[0.27, 0.27], [0.73, 0.73]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
  6: [[0.29, 0.24], [0.71, 0.24], [0.29, 0.5], [0.71, 0.5], [0.29, 0.76], [0.71, 0.76]],
};

function tileCanvas(): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = TILE * 3;
  canvas.height = TILE * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sin lienzo 2D para pintar el dado.");
  return { canvas, context };
}

function eachPip(draw: (x: number, y: number, radius: number, tileX: number, tileY: number) => void): void {
  SIDE_VALUES.forEach((value, side) => {
    const tileX = (side % 3) * TILE;
    const tileY = Math.floor(side / 3) * TILE;
    const radius = value === 1 ? PIP_RADIUS * 1.55 : PIP_RADIUS;
    for (const [x, y] of PIPS[value] ?? []) draw(tileX + x * TILE, tileY + y * TILE, radius, tileX, tileY);
  });
}

function paintFaces(color: THREE.Color): THREE.CanvasTexture {
  const { canvas, context } = tileCanvas();
  const base = `#${color.getHexString()}`;
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const pale = hsl.l > 0.62;
  for (let side = 0; side < 6; side += 1) {
    const x = (side % 3) * TILE;
    const y = Math.floor(side / 3) * TILE;
    context.fillStyle = base;
    context.fillRect(x, y, TILE, TILE);
    const glow = context.createRadialGradient(x + TILE / 2, y + TILE / 2, TILE * 0.1, x + TILE / 2, y + TILE / 2, TILE * 0.72);
    glow.addColorStop(0, "rgb(255 255 255 / 0.16)");
    glow.addColorStop(0.55, "rgb(255 255 255 / 0)");
    glow.addColorStop(1, "rgb(0 0 0 / 0.34)");
    context.fillStyle = glow;
    context.fillRect(x, y, TILE, TILE);
  }
  eachPip((x, y, radius) => {
    context.fillStyle = pale ? "#17120e" : "#fbf5ea";
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Relieve de los puntos: cada uno es un cuenco, así la luz entra y se mueve dentro al girar. */
function carvePips(): THREE.CanvasTexture {
  const { canvas, context } = tileCanvas();
  context.fillStyle = "rgb(128 128 255)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  eachPip((cx, cy, radius) => {
    const rim = radius * 1.18;
    for (let y = Math.floor(cy - rim); y <= cy + rim; y += 1) {
      for (let x = Math.floor(cx - rim); x <= cx + rim; x += 1) {
        const dx = (x - cx) / radius;
        const dy = (y - cy) / radius;
        const distance = Math.hypot(dx, dy);
        if (distance > rim / radius || distance === 0) continue;
        // Dentro mira hacia el centro del cuenco; en el borde se suaviza hasta la cara plana.
        const tilt = distance <= 1 ? distance * 0.86 : (0.86 * (rim / radius - distance)) / (rim / radius - 1);
        const nx = (-dx / distance) * tilt;
        const ny = (dy / distance) * tilt;
        const at = (y * canvas.width + x) * 4;
        image.data[at] = Math.round((nx * 0.5 + 0.5) * 255);
        image.data[at + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        image.data[at + 2] = Math.round((Math.sqrt(Math.max(0, 1 - tilt * tilt)) * 0.5 + 0.5) * 255);
      }
    }
  });
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/** Cubo de cantos redondos con las seis caras repartidas en una sola textura. */
function buildBody(): THREE.BufferGeometry {
  const geometry = new RoundedBoxGeometry(1, 1, 1, 5, 0.13);
  const uv = geometry.getAttribute("uv");
  const perSide = uv.count / 6;
  for (let i = 0; i < uv.count; i += 1) {
    const side = Math.floor(i / perSide);
    const u = Math.min(1, Math.max(0, uv.getX(i)));
    const v = Math.min(1, Math.max(0, uv.getY(i)));
    uv.setXY(i, ((side % 3) + u) / 3, (1 - Math.floor(side / 3) + v) / 2);
  }
  geometry.clearGroups();
  return geometry;
}

function buildShadow(): { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; dispose: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sin lienzo 2D para la sombra.");
  const fade = context.createRadialGradient(64, 64, 18, 64, 64, 64);
  fade.addColorStop(0, "rgb(0 0 0 / 0.9)");
  fade.addColorStop(0.5, "rgb(0 0 0 / 0.42)");
  fade.addColorStop(1, "rgb(0 0 0 / 0)");
  context.fillStyle = fade;
  context.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const geometry = new THREE.PlaneGeometry(2.1, 2.1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  return {
    mesh,
    dispose: () => {
      map.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}

function heightAt(t: number, from: number): number {
  let start = 0;
  for (const [i, bounce] of BOUNCES.entries()) {
    if (t <= bounce.until) {
      const local = (t - start) / (bounce.until - start);
      const arc = 4 * bounce.height * local * (1 - local);
      return HALF + arc + (i === 0 ? (from - HALF) * (1 - local) : 0);
    }
    start = bounce.until;
  }
  return HALF;
}

/** Lleva la cara al cielo, con un giro que deja ver también los cantos. */
function restingTurn(value: number, side: number): THREE.Quaternion {
  const [x, y, z] = SIDE_NORMALS[SIDE_VALUES.findIndex((v) => v === value)] ?? SIDE_NORMALS[2];
  const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), side * 0.42).multiply(up);
}

const FLOAT_AXIS = new THREE.Vector3(0.35, 1, 0.18).normalize();
const FLOAT_LEAN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0.3, 0.38));
const THROW_AXIS = new THREE.Vector3(1, 0.22, -0.55).normalize();

export function createInitiativeDie(colorHex: string, still: boolean): InitiativeDie {
  const surface = openSharedSurface();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const faces = paintFaces(new THREE.Color(colorHex));
  const relief = carvePips();
  const geometry = buildBody();
  const material = new THREE.MeshPhysicalMaterial({
    map: faces,
    normalMap: relief,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.7,
    clearcoatRoughness: 0.22,
  });
  const body = new THREE.Mesh(geometry, material);
  const shadow = buildShadow();
  const key = new THREE.DirectionalLight("#fff3e0", 2.9);
  key.position.set(-2.2, 5, 2.6);
  const rim = new THREE.DirectionalLight("#9fc4ff", 1.5);
  rim.position.set(3, 1.6, -3);
  const spark = new THREE.PointLight("#ffb066", 9, 9);
  spark.position.set(2.1, 2.4, 2.2);
  scene.add(new THREE.HemisphereLight("#fff6ea", "#2a1a12", 1.15), key, rim, spark, shadow.mesh, body);

  let mood: DieMood = "idle";
  let since = performance.now();
  let lastFrame = 0;
  let frame = 0;
  let from = { position: new THREE.Vector3(0, FLOAT_HEIGHT, 0), turn: FLOAT_LEAN.clone() };
  let target: { value: number; side: number; onLand: () => void } | null = null;
  let rest = new THREE.Quaternion();
  let landed = false;
  const spin = new THREE.Quaternion();
  const phase = Math.random() * 10;

  const render = () => {
    const lift = Math.max(0, body.position.y - HALF);
    shadow.mesh.position.set(body.position.x, 0.002, body.position.z);
    shadow.mesh.scale.setScalar(1 + lift * 0.42);
    shadow.mesh.material.opacity = 0.85 / (1 + lift * 1.7);
    surface.render(scene, camera);
  };

  const floatPose = (now: number) => {
    const t = now / 1000 + phase;
    spin.setFromAxisAngle(FLOAT_AXIS, t * 0.75);
    return {
      position: new THREE.Vector3(0, FLOAT_HEIGHT + Math.sin(t * 1.9) * 0.09, 0),
      turn: spin.clone().multiply(FLOAT_LEAN),
    };
  };

  const shakePose = (now: number) => {
    const t = now / 1000 + phase;
    const rattle = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(t * 11 + Math.sin(t * 31) * 0.5, Math.sin(t * 23) * 0.9, t * 7 + Math.cos(t * 27) * 0.5),
    );
    return {
      position: new THREE.Vector3(
        Math.sin(t * 37) * 0.17,
        FLOAT_HEIGHT + Math.abs(Math.sin(t * 21)) * 0.3,
        Math.cos(t * 29) * 0.13,
      ),
      turn: rattle,
    };
  };

  const land = () => {
    if (landed) return;
    landed = true;
    target?.onLand();
  };

  const throwPose = (elapsed: number): boolean => {
    const t = Math.min(1, elapsed / THROW_MS);
    const side = target?.side ?? 1;
    body.position.set(
      from.position.x * (1 - t) + Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.34 * side,
      heightAt(t, from.position.y),
      from.position.z * (1 - t) - Math.sin(Math.PI * t) * 0.28,
    );
    const slow = (1 - t) ** 2.1;
    body.quaternion.copy(from.turn).slerp(rest, 1 - (1 - t) ** 3);
    body.quaternion.premultiply(spin.setFromAxisAngle(THROW_AXIS, slow * Math.PI * 6 * side));
    if (t < 1) return true;
    body.quaternion.copy(rest);
    body.position.set(0, HALF, 0);
    return false;
  };

  const tick = (now: number) => {
    const elapsed = now - since;
    if (mood === "idle" && elapsed > BLEND_MS && now - lastFrame < IDLE_FRAME_MS) {
      frame = requestAnimationFrame(tick);
      return;
    }
    lastFrame = now;
    let moving = true;
    if (mood === "thrown") {
      moving = throwPose(elapsed);
    } else {
      const pose = mood === "shake" ? shakePose(now) : floatPose(now);
      const mix = Math.min(1, Math.max(0, elapsed / (mood === "shake" ? SHAKE_BLEND_MS : BLEND_MS)));
      const eased = mix * mix * (3 - 2 * mix);
      body.position.copy(from.position).lerp(pose.position, eased);
      body.quaternion.copy(from.turn).slerp(pose.turn, eased);
    }
    render();
    if (moving) frame = requestAnimationFrame(tick);
    else land();
  };

  let stillTimer = 0;
  const pose = () => {
    if (mood === "thrown") {
      body.position.set(0, HALF, 0);
      body.quaternion.copy(rest);
    } else {
      body.position.set(0, FLOAT_HEIGHT, 0);
      body.quaternion.copy(FLOAT_LEAN);
    }
    render();
  };

  pose();

  return {
    element: surface.element,
    resize: (width, height) => {
      surface.resize(width, height);
      camera.aspect = width / height;
      // Sobra sitio para los botes; en huecos bajos el dado manda sobre el aire de alrededor.
      const reach = Math.max(5.9, 5.1 / camera.aspect);
      camera.position.set(0, reach * 0.85, reach * 0.54);
      camera.lookAt(0, 0.62, 0);
      camera.updateProjectionMatrix();
      render();
    },
    play: (next, throwTo) => {
      cancelAnimationFrame(frame);
      window.clearTimeout(stillTimer);
      from = { position: body.position.clone(), turn: body.quaternion.clone() };
      mood = next;
      since = performance.now();
      landed = false;
      target = throwTo ?? null;
      if (throwTo) rest = restingTurn(throwTo.value, throwTo.side);
      if (still) {
        pose();
        if (next === "thrown") stillTimer = window.setTimeout(land, STILL_LAND_MS);
        return;
      }
      frame = requestAnimationFrame(tick);
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(stillTimer);
      faces.dispose();
      relief.dispose();
      geometry.dispose();
      material.dispose();
      shadow.dispose();
      surface.release();
    },
  };
}
