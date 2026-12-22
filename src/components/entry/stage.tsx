import type { CSSProperties, ReactNode } from "react";

const SLANT_PCT = 5.5;

/** Bordes de las franjas inclinadas; el primero y el último quedan rectos contra la pantalla. */
function edge(index: number, count: number): [start: number, end: number] {
  if (index === 0) return [0, 0];
  if (index === count) return [100, 100];
  const middle = (index / count) * 100;
  const slant = count === 2 ? SLANT_PCT * 1.6 : SLANT_PCT;
  return [middle + slant, middle - slant];
}

function column(side: "a" | "b", from: number, to: number): Record<`--${string}`, string> {
  return { [`--${side}-top`]: `${from}%`, [`--${side}-size`]: `${to - from}%` };
}

export function bandStyle(index: number, count: number, colorHex: string): CSSProperties {
  const [startA, endA] = edge(index, count);
  const [startB, endB] = edge(index + 1, count);
  const top = Math.min(startA, endA);
  const size = Math.max(startB, endB) - top;
  const vars: Record<`--${string}`, string> = {
    "--team": colorHex,
    "--clip-p": `polygon(0 ${startA}%, 100% ${endA}%, 100% ${endB}%, 0 ${startB}%)`,
    "--clip-l": `polygon(${startA}% 0, ${startB}% 0, ${endB}% 100%, ${endA}% 100%)`,
    "--top": `${top}%`,
    "--size": `${size}%`,
    "--foot-left": `${((endA - top) / size) * 100}%`,
    "--foot-size": `${((endB - endA) / size) * 100}%`,
    // Lo que la diagonal le quita a la columna en la esquina donde va el nombre.
    "--cut": `${(startB - endB) / 4}%`,
    ...column("a", (startA * 3 + endA) / 4, (startB * 3 + endB) / 4),
    ...column("b", (startA + endA * 3) / 4, (startB + endB * 3) / 4),
  };
  return vars;
}

export interface SeamLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Costuras en fracciones del escenario, para lo que se dibuja fuera del SVG. */
export function seamLines(count: number, landscape: boolean): SeamLine[] {
  return Array.from({ length: count - 1 }, (_, i) => {
    const [start, end] = edge(i + 1, count).map((value) => value / 100) as [number, number];
    return landscape ? { x1: start, y1: 0, x2: end, y2: 1 } : { x1: 0, y1: start, x2: 1, y2: end };
  });
}

export function Seams({ count }: { count: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="en-seams">
      {Array.from({ length: count - 1 }, (_, i) => {
        const [start, end] = edge(i + 1, count);
        return (
          <g key={i} data-vs-seam>
            <line data-dir="p" x1="0" y1={start} x2="100" y2={end} />
            <line data-dir="l" x1={start} y1="0" x2={end} y2="100" />
          </g>
        );
      })}
    </svg>
  );
}

export function SeamMark({ index, count, children }: { index: number; count: number; children: ReactNode }) {
  return (
    <div className="en-seam-mark z-10" style={{ ["--at" as string]: `${(index / count) * 100}%` }}>
      {children}
    </div>
  );
}
