import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { CombatRollState, DiceDieResult } from "../types/game";

export interface InitiativeDiceEntry {
  id: string;
  displayName: string;
  colorHex: string;
  roll: number | null;
}

export interface WarhammerDice3DProps {
  mode?: "combat" | "initiative";
  dice?: DiceDieResult[];
  defenseDice?: DiceDieResult[];
  hotRoll?: CombatRollState["hotRoll"];
  hasCriticalBanner?: "attack" | "defense" | null;
  initiativePlayers?: InitiativeDiceEntry[];
  label?: string;
  seed?: string;
  rollKey?: string | number;
  compact?: boolean;
  onRollComplete?: () => void;
}

interface DieVisualDescriptor {
  id: string;
  group: "attack" | "defense" | "hot" | "initiative";
  value: number;
  outcome: "crit" | "success" | "fail" | "cancelled" | "hot-fail" | "hot-safe" | "initiative";
  accentHex?: string;
  targetX: number;
  targetZ: number;
  size: number;
}

interface AnimatedDieHandle {
  descriptor: DieVisualDescriptor;
  pivot: THREE.Group;
  cubeMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  faceMaterials: THREE.MeshStandardMaterial[];
  startX: number;
  startY: number;
  startZ: number;
  targetYaw: number;
  spinTurnsX: number;
  spinTurnsY: number;
  spinTurnsZ: number;
  duration: number;
  delay: number;
  targetRx: number;
  targetRz: number;
}

function hashUnit(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function getTargetEulerForFace(value: number): { rx: number; rz: number } {
  // Material index layout on BoxGeometry:
  // 0: +X -> 3, 1: -X -> 4, 2: +Y -> 6, 3: -Y -> 1, 4: +Z -> 2, 5: -Z -> 5
  switch (value) {
    case 1:
      return { rx: Math.PI, rz: 0 };
    case 2:
      return { rx: -Math.PI / 2, rz: 0 };
    case 3:
      return { rx: 0, rz: Math.PI / 2 };
    case 4:
      return { rx: 0, rz: -Math.PI / 2 };
    case 5:
      return { rx: Math.PI / 2, rz: 0 };
    case 6:
    default:
      return { rx: 0, rz: 0 };
  }
}

function drawWarhammerSkull(ctx: CanvasRenderingContext2D, size: number): void {
  const cx = size / 2;
  const cy = size / 2;

  ctx.save();

  // Gold & crimson Imperial ring framing the 6 skull
  ctx.strokeStyle = "#b92c32";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#c9962c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.305, 0, Math.PI * 2);
  ctx.stroke();

  // Four cardinal cog studs
  ctx.fillStyle = "#b92c32";
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const sx = cx + Math.cos(a) * size * 0.34;
    const sy = cy + Math.sin(a) * size * 0.34;
    ctx.beginPath();
    ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cranium silhouette
  const grad = ctx.createRadialGradient(cx - 10, cy - 22, 6, cx, cy, 58);
  grad.addColorStop(0, "#ffd875");
  grad.addColorStop(0.55, "#d49b35");
  grad.addColorStop(1, "#9c262b");

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#18130e";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(cx - 34, cy + 4);
  ctx.bezierCurveTo(cx - 42, cy - 36, cx - 22, cy - 52, cx, cy - 52);
  ctx.bezierCurveTo(cx + 22, cy - 52, cx + 42, cy - 36, cx + 34, cy + 4);
  ctx.lineTo(cx + 26, cy + 16);
  ctx.lineTo(cx + 22, cy + 42);
  ctx.lineTo(cx - 22, cy + 42);
  ctx.lineTo(cx - 26, cy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cheekbone shadow accent
  ctx.fillStyle = "rgba(185, 44, 50, 0.45)";
  ctx.beginPath();
  ctx.arc(cx - 22, cy + 12, 7, 0, Math.PI * 2);
  ctx.arc(cx + 22, cy + 12, 7, 0, Math.PI * 2);
  ctx.fill();

  // Eye sockets
  ctx.fillStyle = "#18130e";
  ctx.beginPath();
  ctx.ellipse(cx - 15, cy - 8, 10, 11.5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 15, cy - 8, 10, 11.5, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Glowing crimson eye pinpoints
  ctx.fillStyle = "#ff4040";
  ctx.beginPath();
  ctx.arc(cx - 15, cy - 8, 3, 0, Math.PI * 2);
  ctx.arc(cx + 15, cy - 8, 3, 0, Math.PI * 2);
  ctx.fill();

  // Nasal cavity
  ctx.fillStyle = "#18130e";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 1);
  ctx.lineTo(cx - 6.5, cy + 14);
  ctx.lineTo(cx + 6.5, cy + 14);
  ctx.closePath();
  ctx.fill();

  // Teeth grid
  ctx.fillStyle = "#ede2c9";
  ctx.fillRect(cx - 17, cy + 23, 34, 15);
  ctx.strokeStyle = "#18130e";
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 17, cy + 23, 34, 15);

  for (let i = -1; i <= 1; i += 1) {
    const tx = cx + i * 8.5;
    ctx.beginPath();
    ctx.moveTo(tx, cy + 23);
    ctx.lineTo(tx, cy + 38);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy + 30.5);
  ctx.lineTo(cx + 17, cy + 30.5);
  ctx.stroke();

  ctx.restore();
}

function getPipPositions(value: number, size: number): Array<[number, number]> {
  const c = size * 0.5;
  const lo = size * 0.27;
  const hi = size * 0.73;

  switch (value) {
    case 1:
      return [[c, c]];
    case 2:
      return [
        [lo, lo],
        [hi, hi],
      ];
    case 3:
      return [
        [lo, lo],
        [c, c],
        [hi, hi],
      ];
    case 4:
      return [
        [lo, lo],
        [hi, lo],
        [lo, hi],
        [hi, hi],
      ];
    case 5:
      return [
        [lo, lo],
        [hi, lo],
        [c, c],
        [lo, hi],
        [hi, hi],
      ];
    default:
      return [];
  }
}

function createDieFaceTexturePair(value: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;

  // Color canvas
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext("2d");

  // Bump canvas
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext("2d");

  if (ctx && bctx) {
    // Bone cream body (#ede2c9) with subtle weathered patina
    const bgGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 16, size * 0.5, size * 0.5, size * 0.65);
    bgGrad.addColorStop(0, "#f5ecd8");
    bgGrad.addColorStop(0.68, "#ede2c9");
    bgGrad.addColorStop(1, "#d8c7a7");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle deterministic resin flecks
    for (let i = 0; i < 36; i += 1) {
      const fx = hashUnit(`fleck-x-${value}-${i}`) * size;
      const fy = hashUnit(`fleck-y-${value}-${i}`) * size;
      const fr = 0.8 + hashUnit(`fleck-r-${value}-${i}`) * 1.4;
      ctx.fillStyle = i % 2 === 0 ? "rgba(85, 68, 48, 0.08)" : "rgba(255, 252, 240, 0.16)";
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark beveled border
    ctx.strokeStyle = "#261d15";
    ctx.lineWidth = 22;
    ctx.strokeRect(0, 0, size, size);

    ctx.strokeStyle = "#6e5a47";
    ctx.lineWidth = 4;
    ctx.strokeRect(13, 13, size - 26, size - 26);

    ctx.strokeStyle = "rgba(255, 250, 242, 0.32)";
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 17, size - 34, size - 34);

    // Bump base & beveled rim
    bctx.fillStyle = "#e8e8e8";
    bctx.fillRect(0, 0, size, size);
    bctx.strokeStyle = "#505050";
    bctx.lineWidth = 20;
    bctx.strokeRect(0, 0, size, size);

    if (value === 6) {
      drawWarhammerSkull(ctx, size);
      // Recessed ring + skull relief on bump map
      bctx.strokeStyle = "#555555";
      bctx.lineWidth = 8;
      bctx.beginPath();
      bctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
      bctx.stroke();
      bctx.fillStyle = "#ffffff";
      bctx.beginPath();
      bctx.arc(size / 2, size / 2 - 6, 36, 0, Math.PI * 2);
      bctx.fill();
    } else {
      const pips = getPipPositions(value, size);
      const radius = value === 1 ? 26 : 20;
      for (const [px, py] of pips) {
        // Engraved dark pit (#18130e)
        ctx.fillStyle = "#18130e";
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();

        // Inner bevel lip highlight
        ctx.strokeStyle = "rgba(130, 108, 84, 0.45)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, radius + 1.5, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();

        // Deep recession in bump map
        bctx.fillStyle = "#141414";
        bctx.beginPath();
        bctx.arc(px, py, radius, 0, Math.PI * 2);
        bctx.fill();
      }
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { colorMap, bumpMap };
}

function disposeMaterialSafely(material: THREE.Material): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    material.map?.dispose();
    material.bumpMap?.dispose();
    material.emissiveMap?.dispose();
    material.roughnessMap?.dispose();
    material.metalnessMap?.dispose();
    material.alphaMap?.dispose();
  } else if (material instanceof THREE.MeshBasicMaterial) {
    material.map?.dispose();
    material.alphaMap?.dispose();
  }
  material.dispose();
}

function getOutcomeColors(outcome: DieVisualDescriptor["outcome"], accentHex?: string): {
  tint: string;
  emissive: string;
  emissiveIntensity: number;
  haloColor: string;
  haloOpacity: number;
} {
  switch (outcome) {
    case "crit":
      return {
        tint: "#fff6dc",
        emissive: "#c87b08",
        emissiveIntensity: 0.32,
        haloColor: "#ffb340",
        haloOpacity: 0.88,
      };
    case "success":
      return {
        tint: "#eef8e6",
        emissive: "#236b28",
        emissiveIntensity: 0.24,
        haloColor: "#a3d97e",
        haloOpacity: 0.78,
      };
    case "cancelled":
      return {
        tint: "#98887c",
        emissive: "#61171a",
        emissiveIntensity: 0.14,
        haloColor: "#b92c32",
        haloOpacity: 0.55,
      };
    case "hot-fail":
      return {
        tint: "#ffd4d0",
        emissive: "#c9211d",
        emissiveIntensity: 0.45,
        haloColor: "#ff3b30",
        haloOpacity: 0.9,
      };
    case "hot-safe":
      return {
        tint: "#efe8da",
        emissive: "#1f5a26",
        emissiveIntensity: 0.15,
        haloColor: "#a3d97e",
        haloOpacity: 0.5,
      };
    case "initiative":
      return {
        tint: "#f7eedb",
        emissive: accentHex ?? "#c93a08",
        emissiveIntensity: 0.18,
        haloColor: accentHex ?? "#ffb340",
        haloOpacity: 0.85,
      };
    case "fail":
    default:
      return {
        tint: "#837868",
        emissive: "#000000",
        emissiveIntensity: 0,
        haloColor: "#3e352d",
        haloOpacity: 0.18,
      };
  }
}

export function WarhammerDice3D({
  mode = "combat",
  dice = [],
  defenseDice = [],
  hotRoll = null,
  hasCriticalBanner,
  initiativePlayers = [],
  label,
  seed = "kt24-roll",
  rollKey,
  compact = false,
  onRollComplete,
}: WarhammerDice3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onRollCompleteRef = useRef(onRollComplete);
  onRollCompleteRef.current = onRollComplete;

  const [settled, setSettled] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const derivedBanner = useMemo<"attack" | "defense" | null>(() => {
    if (hasCriticalBanner !== undefined) return hasCriticalBanner;
    if (mode !== "combat") return null;

    const hasUncancelledAtkCrit = dice.some((d) => d.isCrit && !d.cancelledBy);
    const hasDefCritCancel = dice.some((d) => {
      if (!d.cancelledBy) return false;
      const ids = d.cancelledBy.split(",");
      return ids.some((id) => defenseDice.find((dd) => dd.id === id)?.isCrit);
    });

    if (hasDefCritCancel && !hasUncancelledAtkCrit) return "defense";
    if (hasUncancelledAtkCrit) return "attack";
    if (hasDefCritCancel) return "defense";
    return null;
  }, [defenseDice, dice, hasCriticalBanner, mode]);

  const cancellationPairs = useMemo(() => {
    if (mode !== "combat" || defenseDice.length === 0) return [];

    const pairs: Array<{
      id: string;
      cancellerSide: "defense" | "attack";
      targetDie: DiceDieResult;
      targetIndex: number;
      cancellerItems: Array<{ die: DiceDieResult; index: number }>;
    }> = [];

    dice.forEach((atkDie, atkIdx) => {
      if (!atkDie.cancelledBy) return;
      const defIds = atkDie.cancelledBy.split(",").filter(Boolean);
      const matched: Array<{ die: DiceDieResult; index: number }> = [];
      for (const defId of defIds) {
        const defIdx = defenseDice.findIndex((d) => d.id === defId);
        if (defIdx >= 0) {
          matched.push({ die: defenseDice[defIdx], index: defIdx });
        }
      }
      if (matched.length > 0) {
        pairs.push({
          id: `atk-${atkDie.id}`,
          cancellerSide: "defense",
          targetDie: atkDie,
          targetIndex: atkIdx,
          cancellerItems: matched,
        });
      }
    });

    defenseDice.forEach((defDie, defIdx) => {
      if (!defDie.cancelledBy) return;
      const atkIds = defDie.cancelledBy.split(",").filter(Boolean);
      const matched: Array<{ die: DiceDieResult; index: number }> = [];
      for (const atkId of atkIds) {
        const atkIdx = dice.findIndex((d) => d.id === atkId);
        if (atkIdx >= 0) {
          matched.push({ die: dice[atkIdx], index: atkIdx });
        }
      }
      if (matched.length > 0) {
        pairs.push({
          id: `def-${defDie.id}`,
          cancellerSide: "attack",
          targetDie: defDie,
          targetIndex: defIdx,
          cancellerItems: matched,
        });
      }
    });

    return pairs;
  }, [defenseDice, dice, mode]);

  const usedDefenseIds = useMemo(() => {
    const used = new Set<string>();
    for (const atkDie of dice) {
      if (!atkDie.cancelledBy) continue;
      for (const id of atkDie.cancelledBy.split(",")) {
        if (id) used.add(id);
      }
    }
    return used;
  }, [dice]);

  const descriptors = useMemo<DieVisualDescriptor[]>(() => {
    if (mode === "initiative") {
      const active = initiativePlayers.filter((p) => p.roll !== null);
      const total = active.length;
      const spacing = total <= 2 ? 2.45 : total === 3 ? 2.0 : 1.7;
      return active.map((player, idx) => ({
        id: `init-${player.id}`,
        group: "initiative",
        value: Math.min(6, Math.max(1, player.roll ?? 1)),
        outcome: "initiative",
        accentHex: player.colorHex,
        targetX: (idx - (total - 1) / 2) * spacing,
        targetZ: 0,
        size: 1.32,
      }));
    }

    const list: DieVisualDescriptor[] = [];
    const chunkRows = <T,>(items: T[]): T[][] => {
      if (items.length <= 5) return items.length > 0 ? [items] : [];
      const first = Math.ceil(items.length / 2);
      return [items.slice(0, first), items.slice(first)];
    };
    const atkRows = chunkRows(dice);
    const defRows = chunkRows(defenseDice);
    const maxPerRow = Math.max(0, ...atkRows.map((r) => r.length), ...defRows.map((r) => r.length));
    const hotOnOwnRow = Boolean(hotRoll) && maxPerRow >= 5;
    const rowCount = atkRows.length + defRows.length + (hotOnOwnRow ? 1 : 0);
    const totalDice = dice.length + defenseDice.length + (hotRoll ? 1 : 0);
    const dieSize = totalDice >= 8 || rowCount >= 3 ? 0.76 : 0.88;
    const spacing = dieSize * 1.3;
    const rowGap = dieSize * 1.46;
    const firstZ = -((rowCount - 1) / 2) * rowGap;
    const hotShift = hotRoll && !hotOnOwnRow ? spacing * 0.55 : 0;

    const outcomeOf = (d: DiceDieResult): DieVisualDescriptor["outcome"] => {
      if (d.cancelledBy) return "cancelled";
      if (d.isCrit) return "crit";
      if (d.isSuccess) return "success";
      return "fail";
    };

    let rowIndex = 0;
    const pushRows = (rows: DiceDieResult[][], group: "attack" | "defense") => {
      for (const row of rows) {
        const z = firstZ + rowIndex * rowGap;
        row.forEach((d, idx) => {
          list.push({
            id: d.id,
            group,
            value: d.value,
            outcome: outcomeOf(d),
            targetX: (idx - (row.length - 1) / 2) * spacing - hotShift,
            targetZ: z,
            size: dieSize,
          });
        });
        rowIndex += 1;
      }
    };
    pushRows(atkRows, "attack");
    pushRows(defRows, "defense");

    if (hotRoll) {
      const widest = Math.max(1, maxPerRow);
      list.push({
        id: "hot-roll-die",
        group: "hot",
        value: hotRoll.dieValue,
        outcome: hotRoll.triggered ? "hot-fail" : "hot-safe",
        targetX: hotOnOwnRow ? 0 : ((widest - 1) / 2) * spacing + spacing * 1.05 - hotShift,
        targetZ: hotOnOwnRow ? firstZ + rowIndex * rowGap : firstZ + ((rowCount - 1) / 2) * rowGap,
        size: dieSize * 0.96,
      });
    }

    return list;
  }, [defenseDice, dice, hotRoll, initiativePlayers, mode]);

  const signature = useMemo(
    () =>
      JSON.stringify({
        mode,
        rollKey: rollKey ?? seed,
        descriptors: descriptors.map((d) => [d.id, d.value, d.outcome, d.targetX, d.targetZ]),
      }),
    [descriptors, mode, rollKey, seed],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (descriptors.length === 0) {
      setSettled(true);
      return;
    }

    setSettled(prefersReducedMotion);
    setWebglError(false);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      setSettled(true);
      return;
    }

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(160, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    const fitCamera = (w: number, h: number) => {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const d of descriptors) {
        minX = Math.min(minX, d.targetX);
        maxX = Math.max(maxX, d.targetX);
        minZ = Math.min(minZ, d.targetZ);
        maxZ = Math.max(maxZ, d.targetZ);
      }
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const dirY = 0.86;
      const dirZ = 0.510294;
      const probe = new THREE.Vector3();
      const fits = (dist: number): boolean => {
        camera.position.set(cx, 0.25 + dist * dirY, cz + dist * dirZ);
        camera.lookAt(cx, 0.25, cz);
        camera.updateMatrixWorld(true);
        for (const d of descriptors) {
          const r = d.size * 0.78;
          const spots: Array<[number, number, number]> = [
            [d.targetX, 0.4, d.targetZ],
            [d.targetX * 0.78, 1.95, d.targetZ * 0.82 + 0.35],
          ];
          for (const [sx, sy, sz] of spots) {
            for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
              probe.set(sx + ox, sy, sz + oz).project(camera);
              if (Math.abs(probe.x) > 0.9 || Math.abs(probe.y) > 0.9) return false;
            }
          }
        }
        return true;
      };
      let dist = mode === "initiative" ? 7.4 : 7.8;
      while (dist < 40 && !fits(dist)) dist += 0.3;
      fits(dist);
    };
    fitCamera(width, height);

    // Lighting
    const ambient = new THREE.AmbientLight(0xfff5e6, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff3dc, 1.9);
    keyLight.position.set(3.5, 9, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8a4d, 0.65);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    // Tabletop dice tray mat
    const trayGeo = new THREE.PlaneGeometry(14, 9);
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x120f0e,
      roughness: 0.92,
      metalness: 0.08,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.rotation.x = -Math.PI / 2;
    trayMesh.receiveShadow = true;
    scene.add(trayMesh);

    // Create shared face texture pairs (1..6) for this render pass
    const facePairs = new Map<number, { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }>();
    for (let f = 1; f <= 6; f += 1) {
      facePairs.set(f, createDieFaceTexturePair(f));
    }
    const faceOrder = [3, 4, 6, 1, 2, 5]; // +X, -X, +Y, -Y, +Z, -Z

    const handles: AnimatedDieHandle[] = [];
    const handleById = new Map<string, AnimatedDieHandle>();

    for (let i = 0; i < descriptors.length; i += 1) {
      const desc = descriptors[i];
      const boxGeo = new THREE.BoxGeometry(desc.size, desc.size, desc.size);
      const faceMaterials = faceOrder.map((faceVal) => {
        const pair = facePairs.get(faceVal);
        return new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: pair?.colorMap ?? null,
          bumpMap: pair?.bumpMap ?? null,
          bumpScale: 0.036,
          roughness: 0.42,
          metalness: 0.1,
        });
      });

      const cubeMesh = new THREE.Mesh(boxGeo, faceMaterials);
      cubeMesh.castShadow = true;
      cubeMesh.receiveShadow = true;

      const pivot = new THREE.Group();
      pivot.add(cubeMesh);
      scene.add(pivot);

      const haloGeo = new THREE.RingGeometry(desc.size * 0.56, desc.size * 0.72, 32);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x3e352d,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.set(desc.targetX, 0.015, desc.targetZ);
      scene.add(haloMesh);

      const { rx, rz } = getTargetEulerForFace(desc.value);
      const r1 = hashUnit(`${seed}:${desc.id}:a`);
      const r2 = hashUnit(`${seed}:${desc.id}:b`);
      const r3 = hashUnit(`${seed}:${desc.id}:c`);

      const handle: AnimatedDieHandle = {
        descriptor: desc,
        pivot,
        cubeMesh,
        haloMesh,
        faceMaterials,
        startX: desc.targetX * 0.78 + (r1 - 0.5) * 0.28,
        startY: 1.65 + r2 * 0.25,
        startZ: desc.targetZ * 0.82 + 0.35 + (r3 - 0.5) * 0.18,
        targetYaw: (r1 - 0.5) * 0.42,
        spinTurnsX: 1 + Math.floor(r2 * 2),
        spinTurnsY: 1 + Math.floor(r3 * 2),
        spinTurnsZ: 1 + Math.floor(r1 * 2),
        duration: 0.74 + (i % 4) * 0.06,
        delay: Math.min(i * 0.035, 0.22),
        targetRx: rx,
        targetRz: rz,
      };
      handles.push(handle);
      handleById.set(desc.id, handle);
    }

    // 3D tray connector lines showing visually which defense die cancels which attack die
    const cancelBeams: THREE.Mesh[] = [];
    if (mode === "combat") {
      for (const pair of cancellationPairs) {
        const targetHandle = handleById.get(pair.targetDie.id);
        if (!targetHandle) continue;
        for (const item of pair.cancellerItems) {
          const sourceHandle = handleById.get(item.die.id);
          if (!sourceHandle) continue;
          const dx = targetHandle.descriptor.targetX - sourceHandle.descriptor.targetX;
          const dz = targetHandle.descriptor.targetZ - sourceHandle.descriptor.targetZ;
          const len = Math.hypot(dx, dz);
          if (len < 0.05) continue;

          const beamGeo = new THREE.BoxGeometry(len, 0.016, 0.045);
          const beamMat = new THREE.MeshBasicMaterial({
            color: item.die.isCrit ? 0xffb340 : 0xa3d97e,
            transparent: true,
            opacity: prefersReducedMotion ? 0.75 : 0,
          });
          const beamMesh = new THREE.Mesh(beamGeo, beamMat);
          beamMesh.position.set(
            (sourceHandle.descriptor.targetX + targetHandle.descriptor.targetX) / 2,
            0.02,
            (sourceHandle.descriptor.targetZ + targetHandle.descriptor.targetZ) / 2,
          );
          beamMesh.rotation.y = -Math.atan2(dz, dx);
          scene.add(beamMesh);
          cancelBeams.push(beamMesh);
        }
      }
    }

    const applyVisualResolution = (handle: AnimatedDieHandle, pulsePhase: number) => {
      const outcomeStyle = getOutcomeColors(
        handle.descriptor.outcome,
        handle.descriptor.accentHex,
      );
      const isHotTriggered = handle.descriptor.outcome === "hot-fail";
      const pulseFactor = isHotTriggered
        ? 0.55 + 0.45 * Math.sin(pulsePhase * 10)
        : 1;

      for (const mat of handle.faceMaterials) {
        mat.color.set(outcomeStyle.tint);
        mat.emissive.set(outcomeStyle.emissive);
        mat.emissiveIntensity = outcomeStyle.emissiveIntensity * pulseFactor;
      }

      if (handle.haloMesh.material instanceof THREE.MeshBasicMaterial) {
        handle.haloMesh.material.color.set(outcomeStyle.haloColor);
        handle.haloMesh.material.opacity = outcomeStyle.haloOpacity * pulseFactor;
      }
    };

    if (prefersReducedMotion) {
      for (const handle of handles) {
        handle.pivot.position.set(
          handle.descriptor.targetX,
          handle.descriptor.size / 2,
          handle.descriptor.targetZ,
        );
        handle.pivot.rotation.set(0, handle.targetYaw, 0);
        handle.cubeMesh.rotation.set(handle.targetRx, 0, handle.targetRz);
        applyVisualResolution(handle, 0);
      }
      renderer.render(scene, camera);
      onRollCompleteRef.current?.();
    }

    let rafId = 0;
    let disposed = false;
    let announcedComplete = prefersReducedMotion;
    const startMs = performance.now();

    const hasHotBlink = handles.some((h) => h.descriptor.outcome === "hot-fail");

    const tick = (nowMs: number) => {
      if (disposed) return;

      const elapsed = (nowMs - startMs) / 1000;
      let allDone = true;

      for (const handle of handles) {
        const localTime = Math.max(0, elapsed - handle.delay);
        const t = Math.min(1, localTime / handle.duration);
        const floorY = handle.descriptor.size / 2;

        if (t < 1) {
          allDone = false;
          const easeOut = 1 - Math.pow(1 - t, 3);
          const curX = handle.startX + (handle.descriptor.targetX - handle.startX) * easeOut;
          const curZ = handle.startZ + (handle.descriptor.targetZ - handle.startZ) * easeOut;

          let curY = floorY;
          if (t < 0.54) {
            const dropT = t / 0.54;
            curY = handle.startY - (handle.startY - floorY) * (dropT * dropT);
          } else if (t < 0.8) {
            const b1 = (t - 0.54) / 0.26;
            curY = floorY + Math.sin(b1 * Math.PI) * 0.52;
          } else {
            const b2 = (t - 0.8) / 0.2;
            curY = floorY + Math.sin(b2 * Math.PI) * 0.14;
          }

          handle.pivot.position.set(curX, curY, curZ);
          handle.pivot.rotation.set(0, handle.targetYaw * easeOut, 0);

          const rem = 1 - easeOut;
          handle.cubeMesh.rotation.set(
            handle.targetRx + handle.spinTurnsX * Math.PI * 2 * rem,
            handle.spinTurnsY * Math.PI * 2 * rem,
            handle.targetRz + handle.spinTurnsZ * Math.PI * 2 * rem,
          );
        } else {
          handle.pivot.position.set(
            handle.descriptor.targetX,
            floorY,
            handle.descriptor.targetZ,
          );
          handle.pivot.rotation.set(0, handle.targetYaw, 0);
          handle.cubeMesh.rotation.set(handle.targetRx, 0, handle.targetRz);
          applyVisualResolution(handle, elapsed);
        }
      }

      renderer.render(scene, camera);

      if (allDone && !announcedComplete) {
        announcedComplete = true;
        for (const beam of cancelBeams) {
          if (beam.material instanceof THREE.MeshBasicMaterial) {
            beam.material.opacity = 0.78;
          }
        }
        renderer.render(scene, camera);
        setSettled(true);
        onRollCompleteRef.current?.();
      }

      if (!allDone || (hasHotBlink && !prefersReducedMotion)) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(240, Math.floor(entry.contentRect.width));
      const h = Math.max(160, Math.floor(entry.contentRect.height));
      fitCamera(w, h);
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            disposeMaterialSafely(mat);
          }
        }
      });

      for (const pair of facePairs.values()) {
        pair.colorMap.dispose();
        pair.bumpMap.dispose();
      }
      facePairs.clear();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [cancellationPairs, defenseDice.length, descriptors, mode, prefersReducedMotion, seed, signature]);

  const viewportHeightClass = compact
    ? "h-44 sm:h-52"
    : mode === "initiative"
      ? "h-52 sm:h-64"
      : defenseDice.length > 0
        ? "h-56 sm:h-68"
        : "h-48 sm:h-56";

  const highestInitiative = useMemo(() => {
    if (mode !== "initiative") return null;
    const rolled = initiativePlayers.filter((p) => p.roll !== null);
    if (rolled.length === 0) return null;
    const maxVal = Math.max(...rolled.map((p) => p.roll ?? 0));
    const winners = rolled.filter((p) => (p.roll ?? 0) === maxVal);
    return { maxVal, tied: winners.length > 1, winnerIds: new Set(winners.map((w) => w.id)) };
  }, [initiativePlayers, mode]);

  return (
    <div
      className="relative overflow-hidden rounded-lg border bg-[var(--surface)]"
      style={{ borderColor: "var(--border)" }}
    >
      {label && (
        <div
          className="flex items-center justify-between border-b px-3 py-2 text-xs font-semibold tracking-wide uppercase"
          style={{ borderColor: "var(--border)", color: "var(--dim)" }}
        >
          <span>{label}</span>
          {mode === "combat" && (
            <span className="tabular-nums text-[var(--text)]">
              {dice.length}D6{defenseDice.length > 0 ? ` vs ${defenseDice.length}D6` : ""}
            </span>
          )}
        </div>
      )}

      <div className={`relative w-full ${viewportHeightClass} bg-[var(--bg)]`}>
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-hidden={!webglError}
        />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-[var(--dim)]">
            Vista 3D no disponible en este dispositivo; resultados abajo.
          </div>
        )}

        {/* Baldur's Gate 3 / D&D Critical Banner */}
        {settled && derivedBanner && (
          <div
            className={`pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 ${
              prefersReducedMotion ? "" : "animate-crit-banner"
            }`}
            role="status"
            aria-live="polite"
          >
            {derivedBanner === "attack" ? (
              <div
                className="font-sheet rounded border-2 px-5 py-1.5 text-center text-base font-black tracking-widest uppercase shadow-xl sm:text-lg"
                style={{
                  background: "rgba(20, 14, 7, 0.94)",
                  borderColor: "#ffb340",
                  color: "#ffb340",
                  boxShadow: "0 0 24px rgba(255, 179, 64, 0.45)",
                }}
              >
                ¡ÉXITO CRÍTICO!
              </div>
            ) : (
              <div
                className="font-sheet rounded border-2 px-5 py-1.5 text-center text-base font-black tracking-widest uppercase shadow-xl sm:text-lg"
                style={{
                  background: "rgba(10, 22, 14, 0.95)",
                  borderColor: "#ffb340",
                  color: "#a3d97e",
                  boxShadow: "0 0 24px rgba(163, 217, 126, 0.4)",
                }}
              >
                ¡DEFENSA CRÍTICA!
              </div>
            )}
          </div>
        )}
      </div>

      {/* Accessible Outcome Breakdown & Cancellation Readout */}
      <div
        className="space-y-2.5 border-t px-3 py-2.5 text-xs"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        aria-live="polite"
      >
        {mode === "initiative" ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {initiativePlayers.map((player) => {
              const isLeader = highestInitiative?.winnerIds.has(player.id) ?? false;
              return (
                <div
                  key={player.id}
                  className="flex items-center gap-2 rounded border px-2.5 py-1.5"
                  style={{
                    borderColor: isLeader && !highestInitiative?.tied ? "var(--amber)" : "var(--border)",
                    background: "var(--surface-2)",
                  }}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: player.colorHex }}
                  />
                  <span className="font-semibold text-[var(--text)]">{player.displayName}</span>
                  <span className="tabular-nums font-bold text-[var(--amber)]">
                    {player.roll !== null ? `D6: ${player.roll}` : "Pendiente"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {dice.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  Ataque:
                </span>
                {dice.map((die, idx) => {
                  const isCancelled = Boolean(die.cancelledBy);
                  const baseStyle = isCancelled
                    ? {
                        borderColor: "var(--danger)",
                        color: "var(--danger-text)",
                        background: "rgba(185, 44, 50, 0.14)",
                      }
                    : die.isCrit
                      ? {
                          borderColor: "var(--amber)",
                          color: "var(--amber)",
                          background: "rgba(255, 179, 64, 0.14)",
                        }
                      : die.isSuccess
                        ? {
                            borderColor: "var(--life)",
                            color: "var(--life)",
                            background: "rgba(163, 217, 126, 0.12)",
                          }
                        : {
                            borderColor: "var(--border)",
                            color: "var(--dim)",
                            background: "var(--surface-2)",
                            opacity: 0.65,
                          };

                  return (
                    <span
                      key={die.id}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 tabular-nums font-bold ${
                        isCancelled ? "line-through" : ""
                      }`}
                      style={baseStyle}
                      title={
                        isCancelled
                          ? `Ataque #${idx + 1} cancelado`
                          : die.isCrit
                            ? "Crítico"
                            : die.isSuccess
                              ? "Éxito"
                              : "Fallo"
                      }
                    >
                      <span>A{idx + 1}:</span>
                      <span>{die.value === 6 ? "6 (Calavera)" : die.value}</span>
                      {die.autoRetained && <span className="text-[10px]">AUTO</span>}
                    </span>
                  );
                })}
              </div>
            )}

            {defenseDice.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  Defensa:
                </span>
                {defenseDice.map((die, idx) => {
                  const used = usedDefenseIds.has(die.id);
                  const isCancelled = Boolean(die.cancelledBy);
                  const style = isCancelled
                    ? {
                        borderColor: "var(--danger)",
                        color: "var(--danger-text)",
                        background: "rgba(185, 44, 50, 0.14)",
                      }
                    : die.isCrit
                      ? {
                          borderColor: "var(--amber)",
                          color: "var(--amber)",
                          background: "rgba(255, 179, 64, 0.14)",
                        }
                      : die.isSuccess
                        ? {
                            borderColor: "var(--life)",
                            color: "var(--life)",
                            background: "rgba(163, 217, 126, 0.12)",
                          }
                        : {
                            borderColor: "var(--border)",
                            color: "var(--dim)",
                            background: "var(--surface-2)",
                            opacity: 0.65,
                          };

                  return (
                    <span
                      key={die.id}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 tabular-nums font-bold ${
                        isCancelled ? "line-through" : ""
                      }`}
                      style={style}
                    >
                      <span>D{idx + 1}:</span>
                      <span>{die.value === 6 ? "6 (Calavera)" : die.value}</span>
                      {die.autoRetained && <span className="text-[10px]">COB</span>}
                      {used && <span className="text-[10px] text-[var(--text)]">BLOQ</span>}
                    </span>
                  );
                })}
              </div>
            )}

            {cancellationPairs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="mr-1 font-semibold uppercase tracking-wide text-[var(--dim)]">
                  Cancelaciones:
                </span>
                {cancellationPairs.map((pair) => {
                  const sourcePrefix = pair.cancellerSide === "defense" ? "D" : "A";
                  const targetPrefix = pair.cancellerSide === "defense" ? "A" : "D";
                  return (
                    <span
                      key={pair.id}
                      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        borderColor: "var(--border)",
                        background: "var(--surface-2)",
                        color: "var(--text)",
                      }}
                    >
                      <span style={{ color: "var(--life)" }}>
                        {pair.cancellerItems
                          .map((item) => `${sourcePrefix}${item.index + 1}(${item.die.value})`)
                          .join(" + ")}
                      </span>
                      <span aria-hidden="true" style={{ color: "var(--dim)" }}>
                        cancela
                      </span>
                      <span style={{ color: "var(--danger-text)" }}>
                        {targetPrefix}
                        {pair.targetIndex + 1}({pair.targetDie.value}
                        {pair.targetDie.isCrit ? " Crit" : ""})
                      </span>
                    </span>
                  );
                })}
              </div>
            )}

            {hotRoll && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${
                  hotRoll.triggered ? "animate-hot-blink" : ""
                }`}
                style={{
                  borderColor: hotRoll.triggered ? "#ff3b30" : "var(--life)",
                  background: hotRoll.triggered
                    ? "rgba(185, 44, 50, 0.22)"
                    : "rgba(46, 125, 50, 0.16)",
                }}
              >
                <span
                  className="font-bold uppercase tracking-wide"
                  style={{
                    color: hotRoll.triggered ? "var(--danger-text)" : "var(--life)",
                  }}
                >
                  Sobrecalentamiento (1D6 vs {hotRoll.threshold}+): {hotRoll.dieValue}
                </span>
                <span className="tabular-nums font-bold text-[var(--text)]">
                  {hotRoll.triggered
                    ? `FALLO: -${hotRoll.selfDamage}H al atacante`
                    : "Estable (0 daño propio)"}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
