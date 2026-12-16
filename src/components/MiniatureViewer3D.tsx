import { useEffect, useId, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { ExternalLink, Eye, EyeOff, RotateCcw } from "lucide-react";
import type { OperativeTemplate } from "../types/game";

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

function createWarzoneBaseTexture(): THREE.CanvasTexture {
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHoloFallbackTexture(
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

function pickVisorHex(factionColor: string): number {
  const color = new THREE.Color(factionColor || "#c93a08");
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  // Warm reds/oranges get cool tactical cyan lenses; cool blues/greens get amber-orange lenses
  if (hsl.h < 0.14 || hsl.h > 0.85) {
    return 0x45e6ff;
  }
  return 0xff8a2b;
}

export function MiniatureViewer3D({
  operative,
  factionName,
  factionColor,
  allegiance = "Imperium",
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
  const miniatureGroupRef = useRef<THREE.Group | null>(null);
  const holoMeshRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const yawRef = useRef<number>(0);
  const dragActiveRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartYawRef = useRef(0);

  const [angleDeg, setAngleDeg] = useState(0);
  const [showHolo, setShowHolo] = useState(showHoloPortraitDefault);
  const [webglError, setWebglError] = useState(false);

  const effectivePortrait = portraitUrl ?? operative.portraitUrl;

  const prefersReducedMotion = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const archetype = useMemo(() => {
    const hintText = [
      operative.model3dHint ?? "",
      operative.role,
      operative.name,
      ...operative.keywords,
      ...operative.weapons.map((w) => `${w.name} ${w.rules.join(" ")}`),
    ].join(" ");

    const primaryWeapon = operative.weapons[0];
    const hasShield =
      /escudo|shield/i.test(hintText) ||
      operative.rules.some((r) => /escudo|shield/i.test(r.name));

    return {
      isHeavy:
        operative.baseMm >= 40 ||
        /heavy|pesad|gravis|terminator|custod|breacher|ogryn|meganob|destroyer/i.test(
          hintText,
        ),
      isSniper:
        /sniper|francotirador|eliminator|recon|scout|stealth|camo|ranger/i.test(
          hintText,
        ),
      isLeader:
        /lider|leader|sargento|sergeant|captain|justicar|nob|exarch|sybarite|alpha|princeps/i.test(
          hintText,
        ),
      isPsyker: /psyker|psiquic|sorcerer|hechicero|warlock|weirdboy/i.test(hintText),
      isMedic: /medic|medico|apothecary|chirurgeon|hospitaller/i.test(hintText),
      isMelee: primaryWeapon?.kind === "melee" || hasShield,
      hasShield,
      isPlasmaOrMelta:
        /plasma|melta|fusion|sobrecalentamiento|hot|ion|warp/i.test(hintText),
    };
  }, [operative]);

  const syncMiniRotation = (rad: number) => {
    const clamped = clampYawRad(rad);
    yawRef.current = clamped;
    setAngleDeg(radToDeg(clamped));
    if (miniatureGroupRef.current) {
      // Strict Y-axis-only rotation: X and Z are permanently locked to 0
      miniatureGroupRef.current.rotation.set(0, clamped, 0);
    }
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  };

  useEffect(() => {
    if (holoMeshRef.current) {
      holoMeshRef.current.visible = showHolo;
    }
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  }, [showHolo]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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
      return;
    }

    const width = Math.max(220, container.clientWidth);
    const height = Math.max(200, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.82, 4.35);
    camera.lookAt(0, 1.0, 0);
    cameraRef.current = camera;

    // Grimdark studio lighting
    const ambient = new THREE.AmbientLight(0xf3ece4, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.0);
    keyLight.position.set(2.8, 4.6, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimColor = new THREE.Color(factionColor || "#c93a08");
    const rimLight = new THREE.DirectionalLight(rimColor, 1.15);
    rimLight.position.set(-3.2, 2.5, -2.6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x9fb8d8, 0.55);
    fillLight.position.set(-2.2, 1.6, 2.8);
    scene.add(fillLight);

    // Subtle tabletop plinth shadow catcher
    const stageGeo = new THREE.CircleGeometry(1.75, 48);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0x0b0908,
      roughness: 0.96,
      metalness: 0.05,
    });
    const stageMesh = new THREE.Mesh(stageGeo, stageMat);
    stageMesh.rotation.x = -Math.PI / 2;
    stageMesh.receiveShadow = true;
    scene.add(stageMesh);

    // Root turntable group (strictly Y-axis rotation only)
    const miniGroup = new THREE.Group();
    miniGroup.rotation.set(0, clampYawRad(yawRef.current), 0);
    scene.add(miniGroup);
    miniatureGroupRef.current = miniGroup;

    // Materials
    const primaryColor = new THREE.Color(factionColor || "#c93a08");
    const shadedArmorColor = primaryColor.clone().multiplyScalar(0.58);
    const trimHex =
      allegiance === "Imperium"
        ? 0xc89a3c
        : allegiance === "Caos"
          ? 0xb57438
          : 0x9aa6b2;
    const visorHex = pickVisorHex(factionColor);

    const armorMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.42,
      metalness: 0.28,
    });
    const armorShadeMat = new THREE.MeshStandardMaterial({
      color: shadedArmorColor,
      roughness: 0.5,
      metalness: 0.24,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: trimHex,
      roughness: 0.3,
      metalness: 0.78,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: 0x3b3f45,
      roughness: 0.38,
      metalness: 0.72,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b19,
      roughness: 0.78,
      metalness: 0.2,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x35251a,
      roughness: 0.82,
      metalness: 0.06,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: visorHex,
      emissive: visorHex,
      emissiveIntensity: incapacitated ? 0.15 : 1.45,
      roughness: 0.18,
      metalness: 0.1,
    });
    const energyMat = new THREE.MeshStandardMaterial({
      color: 0x4ae8ff,
      emissive: 0x22b8e6,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.15,
    });

    // 1. Tactical Circular Base (28mm / 32mm / 40mm proportional)
    const baseMm = operative.baseMm || 32;
    const baseScale = Math.max(0.84, Math.min(1.42, baseMm / 32));
    const baseRadius = 0.7 * baseScale;

    const rimGeo = new THREE.CylinderGeometry(baseRadius * 0.91, baseRadius, 0.14, 48);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x100d0c,
      roughness: 0.52,
      metalness: 0.18,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = 0.07;
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    miniGroup.add(rimMesh);

    const baseTopTex = createWarzoneBaseTexture();
    const baseTopGeo = new THREE.CylinderGeometry(
      baseRadius * 0.9,
      baseRadius * 0.9,
      0.03,
      48,
    );
    const baseTopMat = new THREE.MeshStandardMaterial({
      map: baseTopTex,
      roughness: 0.92,
      metalness: 0.05,
    });
    const baseTopMesh = new THREE.Mesh(baseTopGeo, baseTopMat);
    baseTopMesh.position.y = 0.15;
    baseTopMesh.receiveShadow = true;
    miniGroup.add(baseTopMesh);

    if (wounded || incapacitated) {
      const statusRingGeo = new THREE.RingGeometry(
        baseRadius * 1.02,
        baseRadius * 1.1,
        48,
      );
      const statusRingMat = new THREE.MeshBasicMaterial({
        color: incapacitated ? 0xb92c32 : 0xffb340,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      const statusRing = new THREE.Mesh(statusRingGeo, statusRingMat);
      statusRing.rotation.x = -Math.PI / 2;
      statusRing.position.y = 0.015;
      miniGroup.add(statusRing);
    }

    // Tactical concrete rubble chunk on base
    const rubbleGeo = new THREE.BoxGeometry(0.24 * baseScale, 0.09, 0.18 * baseScale);
    const rubbleMat = new THREE.MeshStandardMaterial({
      color: 0x4b433b,
      roughness: 0.95,
      metalness: 0.04,
    });
    const rubbleMesh = new THREE.Mesh(rubbleGeo, rubbleMat);
    rubbleMesh.position.set(-0.26 * baseScale, 0.19, 0.18 * baseScale);
    rubbleMesh.rotation.y = 0.35;
    rubbleMesh.castShadow = true;
    miniGroup.add(rubbleMesh);

    // Spent brass casing bits
    const casingGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.06, 10);
    const casing1 = new THREE.Mesh(casingGeo, trimMat);
    casing1.rotation.z = Math.PI / 2;
    casing1.rotation.y = 0.6;
    casing1.position.set(0.28 * baseScale, 0.18, 0.24 * baseScale);
    miniGroup.add(casing1);

    // 2. Miniature Sculpted Body
    const bulk = archetype.isHeavy ? 1.18 : archetype.isSniper ? 0.92 : 1.0;
    const figureGroup = new THREE.Group();
    figureGroup.position.y = 0.16;
    miniGroup.add(figureGroup);

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      figureGroup.add(mesh);
      return mesh;
    };

    // Boots & Greaves
    for (const side of [-1, 1] as const) {
      const lx = side * 0.17 * bulk;
      const lz = side === -1 ? 0.04 : -0.03;
      addPart(new THREE.BoxGeometry(0.16 * bulk, 0.11, 0.25), armorShadeMat, lx, 0.055, lz + 0.03);
      addPart(new THREE.CylinderGeometry(0.085 * bulk, 0.105 * bulk, 0.34, 16), armorMat, lx, 0.27, lz);
      addPart(new THREE.SphereGeometry(0.08 * bulk, 14, 12), trimMat, lx, 0.44, lz + 0.05);
      addPart(new THREE.CylinderGeometry(0.095 * bulk, 0.082 * bulk, 0.24, 16), armorShadeMat, lx, 0.56, lz);
    }

    // Pelvis & Utility Belt
    addPart(new THREE.BoxGeometry(0.42 * bulk, 0.15, 0.24 * bulk), jointMat, 0, 0.72, 0);
    addPart(new THREE.BoxGeometry(0.45 * bulk, 0.075, 0.27 * bulk), leatherMat, 0, 0.81, 0);
    addPart(new THREE.BoxGeometry(0.11, 0.08, 0.04), trimMat, 0, 0.81, 0.14 * bulk);
    addPart(new THREE.BoxGeometry(0.09, 0.1, 0.07), leatherMat, -0.22 * bulk, 0.79, 0.05);
    addPart(new THREE.BoxGeometry(0.09, 0.1, 0.07), leatherMat, 0.22 * bulk, 0.79, 0.05);

    // Armored Torso & Chestplate
    addPart(new THREE.BoxGeometry(0.42 * bulk, 0.24, 0.26 * bulk), jointMat, 0, 0.94, 0);
    addPart(new THREE.BoxGeometry(0.52 * bulk, 0.3, 0.32 * bulk), armorMat, 0, 1.15, 0.01);
    // Gorget / Collar guard
    addPart(new THREE.CylinderGeometry(0.18 * bulk, 0.21 * bulk, 0.08, 18), trimMat, 0, 1.31, 0.01);
    // Chest emblem V-chevron
    addPart(new THREE.BoxGeometry(0.14 * bulk, 0.032, 0.04), trimMat, -0.07 * bulk, 1.18, 0.17 * bulk, 0, 0, -0.34);
    addPart(new THREE.BoxGeometry(0.14 * bulk, 0.032, 0.04), trimMat, 0.07 * bulk, 1.18, 0.17 * bulk, 0, 0, 0.34);

    // Dorsal Power Pack / Cloak
    addPart(new THREE.BoxGeometry(0.36 * bulk, 0.34, 0.18), armorShadeMat, 0, 1.16, -0.22 * bulk);
    for (const side of [-1, 1] as const) {
      addPart(
        new THREE.CylinderGeometry(0.055, 0.045, 0.18, 14),
        gunmetalMat,
        side * 0.21 * bulk,
        1.32,
        -0.25 * bulk,
        -0.35,
        0,
        side * -0.4,
      );
    }
    if (archetype.isSniper) {
      addPart(
        new THREE.CylinderGeometry(0.24 * bulk, 0.38 * bulk, 0.92, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
        leatherMat,
        0,
        0.84,
        -0.26 * bulk,
        0.16,
      );
    }

    // Layered Curved Pauldrons (Hombreras)
    for (const side of [-1, 1] as const) {
      const px = side * 0.36 * bulk;
      addPart(
        new THREE.SphereGeometry(0.18 * bulk, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        archetype.isMedic && side === 1 ? trimMat : armorMat,
        px,
        1.25,
        0,
        0,
        0,
        side * -0.42,
      );
      addPart(
        new THREE.TorusGeometry(0.16 * bulk, 0.025 * bulk, 10, 22, Math.PI * 1.15),
        trimMat,
        px,
        1.21,
        0,
        Math.PI / 2,
        side * 0.4,
        side * -0.2,
      );
    }

    // Helmet with glowing tactical visor
    addPart(new THREE.SphereGeometry(0.155, 20, 16), armorMat, 0, 1.48, 0.02);
    addPart(new THREE.BoxGeometry(0.22, 0.12, 0.17), armorShadeMat, 0, 1.41, 0.06);
    addPart(new THREE.BoxGeometry(0.05, 0.08, 0.22), trimMat, 0, 1.59, 0.02);
    // Respirator grille
    addPart(new THREE.CylinderGeometry(0.045, 0.055, 0.07, 12), gunmetalMat, 0, 1.39, 0.145, Math.PI / 2);
    // Glowing Visor Eyes
    const visorMesh = addPart(
      new THREE.BoxGeometry(0.17, 0.036, 0.04),
      visorMat,
      0,
      1.47,
      0.158,
    );

    // Leader crest / iron halo
    if (archetype.isLeader) {
      addPart(
        new THREE.TorusGeometry(0.21, 0.018, 8, 24, Math.PI * 1.35),
        trimMat,
        0,
        1.56,
        -0.06,
        0,
        0,
        -Math.PI * 0.175,
      );
      addPart(new THREE.BoxGeometry(0.04, 0.18, 0.28), trimMat, 0, 1.67, -0.02, -0.15);
    }

    // Arms & Tactical Weaponry
    if (archetype.isMelee) {
      // Right arm + Power Sword / Chainsword
      addPart(new THREE.CylinderGeometry(0.065 * bulk, 0.06 * bulk, 0.34, 14), armorMat, -0.34 * bulk, 1.07, 0.12, -0.75, 0, 0.15);
      addPart(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), leatherMat, -0.36 * bulk, 0.98, 0.26, 0.4, 0, 0);
      addPart(new THREE.BoxGeometry(0.12, 0.032, 0.04), trimMat, -0.36 * bulk, 1.05, 0.31, 0.4, 0, 0);
      addPart(new THREE.BoxGeometry(0.035, 0.66, 0.075), energyMat, -0.36 * bulk, 1.34, 0.42, 0.4, 0, 0);

      // Left arm + Storm Shield or Bolt Pistol
      addPart(new THREE.CylinderGeometry(0.065 * bulk, 0.06 * bulk, 0.32, 14), armorMat, 0.35 * bulk, 1.08, 0.14, -0.55, 0, -0.2);
      if (archetype.hasShield) {
        addPart(new THREE.BoxGeometry(0.38, 0.56, 0.05), armorMat, 0.41 * bulk, 1.05, 0.31, 0, -0.45, 0);
        addPart(new THREE.BoxGeometry(0.41, 0.59, 0.03), trimMat, 0.41 * bulk, 1.05, 0.295, 0, -0.45, 0);
        addPart(new THREE.BoxGeometry(0.08, 0.32, 0.07), trimMat, 0.41 * bulk, 1.05, 0.32, 0, -0.45, 0);
      } else {
        addPart(new THREE.BoxGeometry(0.08, 0.12, 0.24), gunmetalMat, 0.38 * bulk, 1.04, 0.34, 0.15, -0.15, 0);
      }
    } else {
      // Ranged aiming pose
      addPart(new THREE.CylinderGeometry(0.065 * bulk, 0.06 * bulk, 0.34, 14), armorMat, -0.32 * bulk, 1.08, 0.14, -0.95, 0.35, 0);
      addPart(new THREE.CylinderGeometry(0.065 * bulk, 0.06 * bulk, 0.34, 14), armorMat, 0.31 * bulk, 1.07, 0.15, -0.88, -0.45, 0);

      // Main rifle / bolter / plasma / sniper
      const barrelLen = archetype.isSniper ? 0.88 : 0.48;
      addPart(new THREE.BoxGeometry(0.1, 0.14, 0.38), gunmetalMat, 0.02, 1.07, 0.34, 0, -0.1, 0);
      addPart(new THREE.BoxGeometry(0.065, 0.15, 0.09), trimMat, 0.03, 0.96, 0.37, 0.15, -0.1, 0);
      addPart(
        new THREE.CylinderGeometry(0.028, 0.032, barrelLen, 14),
        gunmetalMat,
        0.0,
        1.09,
        0.38 + barrelLen * 0.42,
        Math.PI / 2,
        0,
        0.1,
      );
      // Scope
      addPart(
        new THREE.CylinderGeometry(0.024, 0.024, 0.22, 12),
        trimMat,
        0.02,
        1.17,
        0.36,
        Math.PI / 2,
        0,
        0.1,
      );

      if (archetype.isPlasmaOrMelta) {
        addPart(
          new THREE.BoxGeometry(0.082, 0.06, 0.2),
          energyMat,
          0.02,
          1.13,
          0.39,
          0,
          -0.1,
          0,
        );
      }

      if (archetype.isPsyker) {
        // Off-hand psychic force staff
        addPart(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 12), trimMat, 0.46 * bulk, 0.85, 0.14);
        addPart(new THREE.SphereGeometry(0.085, 16, 14), energyMat, 0.46 * bulk, 1.66, 0.14);
      }
    }

    // 3. Optional Holographic Portrait Plaque inside the 3D scene
    const holoGroup = new THREE.Group();
    holoGroup.position.set(baseRadius + 0.42, 1.08, -0.2);
    holoGroup.rotation.set(0, -0.32, 0);
    holoGroup.visible = showHolo;
    miniGroup.add(holoGroup);
    holoMeshRef.current = holoGroup;

    const fallbackTex = createHoloFallbackTexture(
      operative.codename || operative.name,
      operative.role,
      factionColor,
    );

    const plaqueGeo = new THREE.PlaneGeometry(0.68, 0.86);
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: fallbackTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    holoGroup.add(plaqueMesh);

    const frameGeo = new THREE.BoxGeometry(0.73, 0.91, 0.02);
    const frameMat = new THREE.MeshBasicMaterial({
      color: 0xffb340,
      transparent: true,
      opacity: 0.35,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.z = -0.015;
    holoGroup.add(frameMesh);

    // Holo emitter projector pod on the plinth
    const emitterGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.06, 14);
    const emitterMesh = new THREE.Mesh(emitterGeo, gunmetalMat);
    emitterMesh.position.set(0, -0.52, 0);
    holoGroup.add(emitterMesh);

    let portraitTexLoaded: THREE.Texture | null = null;
    let disposed = false;

    if (effectivePortrait && effectivePortrait.trim().length > 0) {
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        effectivePortrait,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          portraitTexLoaded = tex;
          plaqueMat.map = tex;
          plaqueMat.needsUpdate = true;
          renderer.render(scene, camera);
        },
        undefined,
        () => {
          // Keep clean procedural codename plaque if external portrait fails
        },
      );
    }

    renderer.render(scene, camera);

    // Subtle visor glow pulse (NO rotation on X/Y/Z!) when reduced motion is off
    let rafId = 0;
    const startMs = performance.now();
    if (!prefersReducedMotion && !incapacitated) {
      const tick = (nowMs: number) => {
        if (disposed) return;
        const sec = (nowMs - startMs) / 1000;
        visorMat.emissiveIntensity = 1.25 + Math.sin(sec * 2.4) * 0.25;
        energyMat.emissiveIntensity = 1.1 + Math.cos(sec * 2.1) * 0.22;
        if (miniatureGroupRef.current) {
          miniatureGroupRef.current.rotation.set(0, clampYawRad(yawRef.current), 0);
        }
        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(220, Math.floor(entry.contentRect.width));
      const h = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    // Keep reference check clean
    void visorMesh;

    return () => {
      disposed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();

      portraitTexLoaded?.dispose();
      fallbackTex.dispose();
      baseTopTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            disposeMaterialSafely(mat);
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }

      miniatureGroupRef.current = null;
      holoMeshRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [
    allegiance,
    archetype,
    effectivePortrait,
    factionColor,
    incapacitated,
    operative.baseMm,
    operative.codename,
    operative.name,
    operative.role,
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

        {webglError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="text-sm font-semibold text-[var(--text)]">
              {operative.name}
            </span>
            <span className="text-xs text-[var(--dim)]">
              Visor WebGL no disponible en este navegador.
            </span>
          </div>
        )}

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
