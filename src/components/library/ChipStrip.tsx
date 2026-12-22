import { useEffect, useRef } from "react";
import { HudChip } from "../hud";
import { prefersReducedMotion } from "./motion";

export interface ChipOption<T extends string> {
  id: T;
  label: string;
  count: number;
}

interface ChipStripProps<T extends string> {
  label: string;
  options: ChipOption<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Reparte los filtros en columnas iguales; para cuatro o menos, sin desplazamiento. */
  fit?: boolean;
}

/** Tira de filtros deslizable; el borde se desvanece solo del lado donde queda algo por ver. */
export function ChipStrip<T extends string>({ label, options, value, onChange, fit }: ChipStripProps<T>) {
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = strip.current;
    if (!node) return;
    const update = () => {
      node.dataset.moreLeft = String(node.scrollLeft > 2);
      node.dataset.moreRight = String(node.scrollLeft + node.clientWidth < node.scrollWidth - 2);
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [options]);

  useEffect(() => {
    const node = strip.current;
    const chip = node?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!node || !chip) return;
    const offset = chip.getBoundingClientRect().left - node.getBoundingClientRect().left;
    node.scrollBy({
      left: offset - (node.clientWidth - chip.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [value]);

  return (
    <div ref={strip} role="group" aria-label={label} className={`gap-2 p-1 ${fit ? "lib-chips-fit" : "lib-strip scroll-strip flex"}`}>
      {options.map((option) => (
        <HudChip
          key={option.id}
          selected={value === option.id}
          disabled={option.count === 0 && value !== option.id}
          onClick={() => onChange(option.id)}
          className="disabled:opacity-45"
        >
          {option.label}
          <span className="font-sheet text-base tabular-nums">{option.count}</span>
        </HudChip>
      ))}
    </div>
  );
}
