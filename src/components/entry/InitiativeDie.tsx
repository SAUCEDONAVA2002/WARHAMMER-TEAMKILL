import { useEffect, useRef, useState } from "react";
import type { InitiativeRoll } from "./initiativeState";
import type { InitiativeDie as DieScene } from "./initiativeDieScene";
import { TeamDie } from "./pieces";
import { prefersStillness } from "./stageFx";

/** Con la pestaña en segundo plano el dado no avanza: el resultado sale igual. */
const LAND_LIMIT_MS = 5_000;
const FLAT_LAND_MS = 700;

interface InitiativeDieProps {
  colorHex: string;
  roll: InitiativeRoll | null;
  shaking: boolean;
  /** Hacia dónde se abre la tirada: 1 a la derecha, -1 a la izquierda. */
  side: number;
  onLanded: (key: string) => void;
}

/** Un solo dado de principio a fin: espera, se agita, cae y se queda. El resultado lo da la sala. */
export function InitiativeDie({ colorHex, roll, shaking, side, onLanded }: InitiativeDieProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<DieScene | null>(null);
  const [isFlat, setIsFlat] = useState(false);
  const report = useRef(onLanded);
  report.current = onLanded;

  useEffect(() => {
    let active = true;
    let made: DieScene | null = null;
    import("./initiativeDieScene").then(
      ({ createInitiativeDie }) => {
        if (!active) return;
        made = createInitiativeDie(colorHex, prefersStillness());
        setScene(made);
      },
    ).catch(() => active && setIsFlat(true));
    return () => {
      active = false;
      setScene(null);
      made?.dispose();
    };
  }, [colorHex]);

  useEffect(() => {
    const box = holder.current;
    if (!scene || !box) return;
    box.append(scene.element);
    const fit = () => {
      if (box.clientWidth > 0 && box.clientHeight > 0) scene.resize(box.clientWidth, box.clientHeight);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => {
      observer.disconnect();
      scene.element.remove();
    };
  }, [scene]);

  const rollKey = roll?.key ?? null;
  const value = roll?.value ?? null;
  useEffect(() => {
    if (rollKey === null || value === null) {
      scene?.play(shaking ? "shake" : "idle");
      return;
    }
    let done = false;
    const land = () => {
      if (done) return;
      done = true;
      report.current(rollKey);
    };
    scene?.play("thrown", { value, side, onLand: land });
    const limit = window.setTimeout(land, isFlat ? FLAT_LAND_MS : LAND_LIMIT_MS);
    return () => {
      done = true;
      window.clearTimeout(limit);
    };
  }, [scene, isFlat, rollKey, value, shaking, side]);

  if (isFlat) {
    return (
      <span className="flex h-full items-center justify-center">
        {value === null ? (
          <TeamDie colorHex={colorHex} size={92} motion={shaking ? "shake" : "idle"} />
        ) : (
          <span className="font-sheet text-8xl font-black">{value}</span>
        )}
      </span>
    );
  }
  return <div ref={holder} aria-hidden="true" className="h-full w-full [&>canvas]:block" />;
}
