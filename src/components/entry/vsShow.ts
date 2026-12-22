import gsap from "gsap";
import { afterPaint, createStageFx, glintLoop, openBands, pauseWhileHidden } from "./stageFx";

export interface VsShow {
  /** Salta la entrada y deja la escena en su estado final. */
  skip: () => void;
  /** Respuesta inmediata al pulsar, mientras contesta la sala. */
  charge: () => void;
  /** Abre las franjas sobre la pantalla siguiente. */
  open: () => void;
  dispose: () => void;
}

const FALL_S = 0.26;
const DUEL_IMPACT_S = 0.46;
const FIRST_IMPACT_S = 0.4;
const NEXT_IMPACT_S = 0.15;
const STAMP_S = 0.15;
const EMBERS_PER_PX = 1 / 14_000;
const MAX_EMBERS = 44;

interface VsCast {
  count: number;
  /** Dos equipos comparten un único sello en la costura central. */
  isTeams: boolean;
  /** Cae el primer sello VS. */
  onStamp: () => void;
}

export function createVsShow(root: HTMLElement, canvas: HTMLCanvasElement, { count, isTeams, onStamp }: VsCast): VsShow {
  const fx = createStageFx(canvas, count);
  const pick = (selector: string) => gsap.utils.toArray<HTMLElement>(selector, root);
  const stage = pick("[data-vs-stage]");
  const bands = pick("[data-vs-band]");
  const badges = pick("[data-vs-badge]");
  const moving = [...stage, ...bands, ...pick("[data-vs-art]")];
  const isDuel = count === 2;
  const lastBand = count - 1;
  const impactOf = (index: number) => (isDuel ? DUEL_IMPACT_S : FIRST_IMPACT_S + index * NEXT_IMPACT_S);

  const running: { intro: gsap.core.Timeline | null; idle: gsap.core.Timeline | null } = { intro: null, idle: null };
  let skipped = false;

  const breathe = () => {
    const idle = gsap.timeline();
    running.idle = idle;
    bands.forEach((band, index) => {
      const drift = index % 2 === 0 ? 1 : -1;
      const breath = { duration: 3.6, ease: "sine.inOut", repeat: -1, yoyo: true };
      const start = index % 2 === 0 ? 0 : 1.8;
      // Se encoge desde el tamaño de reposo: así la figura nunca se sale de su franja.
      idle.to(band.querySelector("[data-vs-breath]"), { scale: 0.972, x: 4 * drift, ...breath }, start);
      idle.to(band.querySelector("[data-vs-crest]"), { scale: 1.07, x: -9 * drift, ...breath }, start);
    });
    badges.forEach((badge, index) => {
      const beat = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });
      beat
        .to(badge, { scale: 1.08, duration: 0.13, ease: "power2.out" })
        .to(badge, { scale: 1, duration: 0.17, ease: "power1.in" })
        .to(badge, { scale: 1.05, duration: 0.12, ease: "power2.out" })
        .to(badge, { scale: 1, duration: 0.34, ease: "power1.out" });
      idle.add(beat, 0.5 + index * 0.2);
    });
    idle.add(glintLoop(fx), 0);
  };

  // Se suelta la entrada al terminar: reanudar una línea de tiempo acabada repetiría su cierre.
  const settle = () => {
    running.intro = null;
    gsap.set(moving, { clearProps: "willChange" });
    context.add(breathe);
  };

  const context = gsap.context(() => {
    const axis = window.matchMedia("(orientation: landscape)").matches ? "yPercent" : "xPercent";
    const timeline = gsap.timeline({ paused: true, onComplete: settle });
    running.intro = timeline;
    // Sin esto el navegador vuelve a pintar cada franja en cada cambio de escala.
    gsap.set(moving, { willChange: "transform" });
    const effect = (at: number, run: () => void) => {
      timeline.call(() => {
        if (!skipped) run();
      }, undefined, at);
    };

    fx.lights.forEach((light, index) => {
      const at = isDuel ? 0 : index * NEXT_IMPACT_S;
      const forward = index % 2 === 0;
      const clash = impactOf(index + 1);
      timeline
        .set(light, { trail: 1 }, at)
        .fromTo(light, { head: forward ? 0 : 1.3 }, { head: forward ? 1.3 : 0, duration: 0.36, ease: "power2.in" }, at)
        .set(light, { trail: 0, flare: 1 }, clash)
        .to(light, { flare: 0, duration: 0.55, ease: "power2.out" }, clash);
      effect(clash, () => fx.sparksOn(index, isDuel ? 54 : 24, isDuel ? 1.1 : 0.85));
    });

    bands.forEach((band, index) => {
      const side = index % 2 === 0 ? -1 : 1;
      const impact = impactOf(index);
      const inside = (selector: string) => band.querySelectorAll(selector);
      timeline
        .from(band, { [axis]: 105 * side, duration: FALL_S, ease: "power3.in" }, impact - FALL_S)
        .fromTo(inside("[data-vs-flash]"), { opacity: 0.9 }, { opacity: 0, duration: 0.3, ease: "power2.out", immediateRender: false }, impact)
        .from(inside("[data-vs-art]"), { scale: 1.36, x: 26 * side, duration: 0.7, ease: "expo.out" }, impact)
        .from(inside("[data-vs-plate]"), { xPercent: 108 * side, duration: 0.34, ease: "expo.out" }, impact + 0.05)
        .from(inside("[data-letter]"), { yPercent: 118, rotate: 7, duration: 0.36, ease: "expo.out", stagger: { amount: 0.2 } }, impact + 0.14)
        .from(inside("[data-vs-line]"), { opacity: 0, x: 14 * side, duration: 0.26, ease: "power2.out", stagger: 0.05 }, impact + 0.3);
      if (isDuel && index === 0) return;
      // La escala baja sin rebote: mientras tiembla, el escenario sigue tapando los bordes.
      timeline
        .fromTo(
          stage,
          { x: -9 * side, y: 6 },
          { x: 0, y: 0, duration: 0.42, ease: "elastic.out(1.3, 0.26)", immediateRender: false, overwrite: "auto" },
          impact,
        )
        .fromTo(
          stage,
          { scale: 1.06 },
          { scale: 1, duration: 0.42, ease: "sine.inOut", immediateRender: false, overwrite: "auto" },
          impact,
        );
    });

    pick("[data-vs-seam]").forEach((seam, index) => {
      timeline.from(seam, { opacity: 0, duration: 0.06 }, impactOf(index + 1));
    });

    badges.forEach((badge, index) => {
      const hit = (isTeams ? impactOf(lastBand) : impactOf(index + 1)) + STAMP_S;
      const seam = Number(badge.dataset.seam ?? 0);
      if (index === 0) effect(hit, onStamp);
      timeline
        .from(badge, { scale: 3, rotate: -26, opacity: 0, duration: STAMP_S, ease: "power3.in" }, hit - STAMP_S)
        .fromTo(badge, { scale: 0.86 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, 0.4)", immediateRender: false }, hit);
      effect(hit, () => fx.wave(fx.pointOn(seam), isDuel || isTeams ? 250 : 130));
    });

    timeline.call(() => fx.embers(Math.min(MAX_EMBERS, Math.round(canvas.clientWidth * canvas.clientHeight * EMBERS_PER_PX))), undefined, impactOf(lastBand));
  }, root);

  const unwatch = pauseWhileHidden(() => [running.intro, running.idle]);
  let cancelStart = afterPaint(() => running.intro?.play());

  const skip = () => {
    if (!running.intro) return;
    skipped = true;
    running.intro.progress(1);
  };

  return {
    skip,
    charge: () => {
      context.add(() => {
        gsap.fromTo(fx.lights, { flare: 0.9 }, { flare: 0, duration: 0.7, ease: "power2.out" });
      });
    },
    open: () => {
      skip();
      running.idle?.kill();
      cancelStart = afterPaint(() => context.add(() => {
        fx.lights.forEach((light, index) => {
          fx.sparksOn(index, 18, 0.9);
          gsap.fromTo(light, { flare: 1 }, { flare: 0, duration: 0.3, ease: "power2.out", overwrite: true });
        });
        gsap.to(pick("[data-vs-seam]"), { opacity: 0, duration: 0.12 });
        gsap.to(badges, { scale: 1.7, opacity: 0, duration: 0.22, ease: "power2.out", overwrite: true });
        gsap.to(root.querySelector(".en-actionbar"), { yPercent: 110, duration: 0.26, ease: "power2.in" });
        openBands(bands);
      }));
    },
    dispose: () => {
      cancelStart();
      unwatch();
      context.revert();
      fx.dispose();
    },
  };
}
