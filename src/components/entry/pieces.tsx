import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AlertTriangle, Shield } from "lucide-react";
import type { FactionData } from "../../types/game";
import { MiniPortrait } from "../hud/MiniPortrait";

type StyleWithVars = CSSProperties & Record<`--${string}`, string | number>;

/** Letras sueltas para revelarlas una a una; el lector de pantalla recibe el texto entero. */
export function Letters({ children }: { children: string }) {
  let order = 0;
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(/\s+/).map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {wordIndex > 0 ? " " : null}
            <span className="en-word">
              {[...word].map((letter, index) => (
                <span key={index} data-letter className="en-letter" style={{ ["--l" as string]: order++ }}>
                  {letter}
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/** Ajusta el cuerpo a la palabra más larga para que ningún nombre se parta. */
export function FitText({
  children,
  max = "1.5rem",
  min = "0.8125rem",
  className = "",
  letters = false,
}: {
  children: string;
  max?: string;
  min?: string;
  className?: string;
  /** Divide el texto en letras para animarlas. */
  letters?: boolean;
}) {
  const longest = Math.max(1, ...children.split(/\s+/).map((word) => word.length));
  const style: StyleWithVars = { "--len": longest, "--max": max, "--min": min };
  return (
    <span className={`en-fit font-sheet ${className}`} style={style}>
      <span>{letters ? <Letters>{children}</Letters> : children}</span>
    </span>
  );
}

export function FactionEmblem({ faction, className = "h-8 w-8" }: { faction?: FactionData; className?: string }) {
  if (!faction?.iconSvg) {
    return <Shield aria-hidden="true" className={`shrink-0 text-[var(--accent-text)] ${className}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: faction.iconSvg }}
    />
  );
}

/** Retrato decorativo: el nombre siempre va escrito al lado. */
export function Portrait({
  src,
  photo = "",
  faction,
  className = "",
  blend = false,
  eager = false,
}: {
  src: string;
  photo?: string;
  faction?: FactionData;
  className?: string;
  /** El fondo oscuro de la foto toma el color que tenga debajo. */
  blend?: boolean;
  eager?: boolean;
}) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  if (photo && photo !== failedPhoto) {
    return (
      <span className={`en-photo ${className}`}>
        <img src={photo} alt="" draggable={false} decoding="async" onError={() => setFailedPhoto(photo)} />
      </span>
    );
  }
  return (
    <MiniPortrait
      src={src}
      eager={eager}
      className={`${blend ? "en-blend" : ""} ${className}`}
      fallback={<FactionEmblem faction={faction} className="h-2/5 max-h-24 w-2/5" />}
    />
  );
}

const PIPS: Record<number, ReadonlyArray<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [28, 50], [28, 76], [72, 24], [72, 50], [72, 76]],
};
const DIE_FACES = ["front", "back", "right", "left", "top", "bottom"] as const;
const FACE_VALUE: Record<(typeof DIE_FACES)[number], number> = {
  front: 5,
  back: 2,
  right: 3,
  left: 4,
  top: 6,
  bottom: 1,
};

/** Dado ligero en CSS para muestras y esperas; la tirada real usa WarhammerDice3D. */
export function TeamDie({
  colorHex,
  size,
  motion = "none",
}: {
  colorHex: string;
  size: number;
  motion?: "none" | "roll" | "idle" | "shake";
}) {
  const style: StyleWithVars = { "--die": `${size}px`, "--die-color": colorHex };
  return (
    <span aria-hidden="true" className="en-die" style={style}>
      <span key={motion === "roll" ? colorHex : "still"} className={`en-die-cube en-die-${motion}`}>
        {DIE_FACES.map((face) => (
          <svg key={face} viewBox="0 0 100 100" className={`en-die-face en-die-${face}`}>
            {(PIPS[FACE_VALUE[face]] ?? []).map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="9.5" />
            ))}
          </svg>
        ))}
      </span>
    </span>
  );
}

export function StepTitle({ title, hint }: { title: string; hint?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Tras un error el foco ya está en el campo que hay que corregir.
    if (document.activeElement instanceof HTMLInputElement) return;
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="en-enter [@media(max-height:500px)]:sr-only">
      <h1 ref={ref} tabIndex={-1} className="text-[2rem] font-extrabold uppercase leading-none outline-none">
        {title}
      </h1>
      {hint ? <p className="mt-1.5 max-w-prose text-[15px] leading-snug text-[var(--dim)]">{hint}</p> : null}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="en-alert mb-2 flex items-start gap-2 bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold leading-snug text-[var(--danger-text)] shadow-[inset_0_0_0_1px_var(--danger)]"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

const KEYBOARD_MIN_PX = 90;

/** Barra de acción en la zona del pulgar; sube con el teclado en pantalla. */
export function ActionBar({ children, width = "max-w-3xl" }: { children: ReactNode; width?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const bar = ref.current;
    if (!viewport || !bar) return;
    const follow = () => {
      const hidden = window.innerHeight - viewport.height - viewport.offsetTop;
      bar.style.transform =
        viewport.scale === 1 && hidden > KEYBOARD_MIN_PX ? `translateY(${-hidden}px)` : "";
    };
    viewport.addEventListener("resize", follow);
    viewport.addEventListener("scroll", follow);
    return () => {
      viewport.removeEventListener("resize", follow);
      viewport.removeEventListener("scroll", follow);
    };
  }, []);
  return (
    <div ref={ref} className="en-actionbar">
      <div className={`mx-auto w-full ${width}`}>{children}</div>
    </div>
  );
}

/** Código en casillas: siempre una sola línea. */
export function CodeCells({
  code,
  length,
  activeIndex = -1,
  className = "",
}: {
  code: string;
  length: number;
  activeIndex?: number;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={`en-code ${className}`}>
      {Array.from({ length }, (_, i) => {
        const char = code[i];
        return (
          <span key={i} className="en-code-cell" data-filled={Boolean(char)} data-active={i === activeIndex}>
            {char ? <b key={char} className="fx-pop">{char}</b> : null}
          </span>
        );
      })}
    </span>
  );
}

export function WaitingDots() {
  return (
    <span aria-hidden="true" className="en-dots">
      <i />
      <i />
      <i />
    </span>
  );
}

/** Vibración corta en teléfonos que la admiten. */
export function buzz(pattern: number | number[]): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate?.(pattern);
}
