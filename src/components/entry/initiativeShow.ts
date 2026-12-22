import gsap from "gsap";
import { createStageFx, glintLoop, openBands, pauseWhileHidden } from "./stageFx";

export interface InitiativeShow {
  /** Un dado acaba de caer. */
  land: (playerId: string) => void;
  /** Se conoce al ganador de la tirada. */
  crown: (playerId: string) => void;
  /** Anuncia quién empieza y abre las franjas sobre el tablero. */
  leave: () => void;
  dispose: () => void;
}

const EMBERS = 14;
const OPEN_AT_S = 0.58;

export function createInitiativeShow(root: HTMLElement, canvas: HTMLCanvasElement, count: number): InitiativeShow {
  const fx = createStageFx(canvas, count);
  const bandOf = (playerId: string) => root.querySelector<HTMLElement>(`[data-init-band="${CSS.escape(playerId)}"]`);
  const bands = () => gsap.utils.toArray<HTMLElement>("[data-init-band]", root);

  const dieCenter = (band: HTMLElement) => {
    const frame = canvas.getBoundingClientRect();
    const die = (band.querySelector("[data-die]") ?? band).getBoundingClientRect();
    return { x: die.left + die.width / 2 - frame.left, y: die.top + die.height / 2 - frame.top };
  };

  let glint: gsap.core.Timeline | null = null;
  const context = gsap.context(() => {
    fx.lights.forEach((light, index) => {
      gsap.fromTo(light, { flare: 0.8 }, { flare: 0, duration: 0.6, delay: 0.16 + index * 0.1, ease: "power2.out" });
    });
    glint = glintLoop(fx);
  }, root);
  fx.embers(EMBERS);
  const unwatch = pauseWhileHidden(() => [glint]);

  return {
    land: (playerId) => {
      const band = bandOf(playerId);
      if (!band) return;
      const point = dieCenter(band);
      fx.sparksAt(point, 12, 0.5);
      context.add(() => {
        gsap.fromTo(
          band.querySelectorAll("[data-init-info]"),
          { y: 5 },
          { y: 0, duration: 0.4, ease: "elastic.out(1.2, 0.35)", overwrite: true },
        );
      });
    },
    crown: (playerId) => {
      const band = bandOf(playerId);
      if (!band) return;
      fx.wave(dieCenter(band), 170);
      fx.sparksAt(dieCenter(band), 26, 0.8);
      context.add(() => {
        fx.lights.forEach((light) => {
          gsap.fromTo(light, { flare: 0.9 }, { flare: 0, duration: 0.7, ease: "power2.out", overwrite: "auto" });
        });
        const art = band.querySelectorAll("[data-init-art]");
        gsap.fromTo(art, { scale: 1.16 }, { scale: 1, duration: 0.7, ease: "expo.out", transformOrigin: "50% 100%" });
      });
    },
    leave: () => {
      glint?.kill();
      context.add(() => {
        const panel = root.querySelector("[data-init-panel]");
        const edges = root.querySelectorAll(".en-topbar, .en-actionbar");
        const openAt = panel ? OPEN_AT_S : 0;
        const timeline = gsap.timeline();
        if (panel) {
          timeline
            .from(panel, { xPercent: -130, duration: 0.26, ease: "power3.out" }, 0)
            .from(panel.querySelectorAll("[data-letter]"), { yPercent: 118, rotate: 7, duration: 0.3, ease: "expo.out", stagger: { amount: 0.12 } }, 0.12)
            .to(panel, { xPercent: 130, duration: 0.3, ease: "power3.in" }, openAt);
        }
        timeline
          .call(() => fx.lights.forEach((_, index) => fx.sparksOn(index, 14, 0.8)), undefined, openAt)
          .set(bands(), { animation: "none" }, 0)
          .set(root, { backgroundColor: "transparent" }, openAt)
          .set(root.querySelector(".en-stage"), { backgroundColor: "transparent" }, openAt)
          .to(root.querySelectorAll("[data-vs-seam]"), { opacity: 0, duration: 0.1 }, openAt)
          .to(edges, { yPercent: (index) => (index === 0 ? -110 : 110), duration: 0.28, ease: "power2.in" }, openAt)
          .add(openBands(bands()), openAt);
      });
    },
    dispose: () => {
      unwatch();
      context.revert();
      fx.dispose();
    },
  };
}
