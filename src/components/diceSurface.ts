import * as THREE from "three";

/** Lienzo donde se dibuja una tirada. */
export interface DiceSurface {
  element: HTMLCanvasElement;
  resize: (width: number, height: number) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  release: () => void;
}

const SHARED_IDLE_MS = 1_500;

function pixelRatio(): number {
  return Math.min(window.devicePixelRatio || 1, 2);
}

function createRenderer(): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(pixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

/** dispose() no suelta el contexto: sin esto cada tirada deja uno vivo hasta que pasa el recolector. */
function destroyRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.dispose();
  renderer.forceContextLoss();
}

export function openOwnSurface(): DiceSurface {
  const renderer = createRenderer();
  return {
    element: renderer.domElement,
    resize: (width, height) => renderer.setSize(width, height),
    render: (scene, camera) => renderer.render(scene, camera),
    release: () => destroyRenderer(renderer),
  };
}

let shared: { renderer: THREE.WebGLRenderer; users: number; width: number; height: number } | null = null;

/** Varios dados a la vez usan un solo contexto WebGL y copian el resultado a su lienzo: los teléfonos admiten pocos. */
export function openSharedSurface(): DiceSurface {
  const element = document.createElement("canvas");
  const context = element.getContext("2d");
  if (!context) throw new Error("Sin lienzo 2D para copiar la tirada.");

  shared ??= { renderer: createRenderer(), users: 0, width: 0, height: 0 };
  const pool = shared;
  pool.users += 1;
  const ratio = pool.renderer.getPixelRatio();
  let width = 1;
  let height = 1;

  return {
    element,
    resize: (nextWidth, nextHeight) => {
      width = nextWidth;
      height = nextHeight;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      if (width > pool.width || height > pool.height) {
        pool.width = Math.max(width, pool.width);
        pool.height = Math.max(height, pool.height);
        pool.renderer.setSize(pool.width, pool.height, false);
      }
    },
    render: (scene, camera) => {
      const { renderer } = pool;
      // El origen de WebGL está abajo; con el margen arriba, la copia empieza en la esquina superior.
      renderer.setViewport(0, pool.height - height, width, height);
      renderer.setScissor(0, pool.height - height, width, height);
      renderer.setScissorTest(true);
      renderer.render(scene, camera);
      context.clearRect(0, 0, element.width, element.height);
      context.drawImage(
        renderer.domElement,
        0, 0, element.width, element.height,
        0, 0, element.width, element.height,
      );
    },
    release: () => {
      pool.users -= 1;
      window.setTimeout(() => {
        if (pool.users > 0 || shared !== pool) return;
        shared = null;
        destroyRenderer(pool.renderer);
      }, SHARED_IDLE_MS);
    },
  };
}
