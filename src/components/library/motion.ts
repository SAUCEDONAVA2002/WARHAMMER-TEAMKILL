import { useRef, type MouseEvent, type PointerEvent } from "react";

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lleva el elemento desde el rectángulo de la tarjeta tocada hasta su sitio. */
export function flyFrom(element: HTMLElement, from: DOMRect) {
  if (prefersReducedMotion()) return;
  const to = element.getBoundingClientRect();
  if (!to.width || !from.width) return;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const easing = getComputedStyle(element).getPropertyValue("--ease-out").trim() || "ease-out";
  element.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`, opacity: 0.55 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 340, easing },
  );
}

export function scrollParent(node: HTMLElement): HTMLElement {
  let current = node.parentElement;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (overflowY === "auto" || overflowY === "scroll") return current;
    current = current.parentElement;
  }
  return document.documentElement;
}

const SWIPE_DISTANCE_PX = 56;
const INTENT_PX = 10;

interface SwipeStart {
  id: number;
  x: number;
  y: number;
  horizontal: boolean;
}

/** Deslizar en horizontal con el dedo; el scroll vertical queda para el navegador. */
export function useSwipe(onSwipe: (step: 1 | -1) => void, enabled = true) {
  const start = useRef<SwipeStart | null>(null);
  const swiped = useRef(false);

  const settle = (element: HTMLElement) => {
    element.style.transition = "transform var(--t-ui) var(--ease-out)";
    element.style.transform = "";
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      swiped.current = false;
      if (!enabled || event.pointerType === "mouse") return;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const origin = start.current;
      if (!origin || origin.id !== event.pointerId) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (!origin.horizontal) {
        if (Math.abs(dx) < INTENT_PX || Math.abs(dx) < Math.abs(dy) * 1.4) {
          if (Math.abs(dy) > INTENT_PX) start.current = null;
          return;
        }
        origin.horizontal = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      event.currentTarget.style.transition = "none";
      event.currentTarget.style.transform = `translateX(${dx * 0.55}px)`;
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const origin = start.current;
      start.current = null;
      if (!origin?.horizontal) return;
      swiped.current = true;
      settle(event.currentTarget);
      const dx = event.clientX - origin.x;
      if (Math.abs(dx) > SWIPE_DISTANCE_PX) onSwipe(dx < 0 ? 1 : -1);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      start.current = null;
      settle(event.currentTarget);
    },
    onClickCapture(event: MouseEvent) {
      if (!swiped.current) return;
      swiped.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
