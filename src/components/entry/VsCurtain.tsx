import { lazy, useEffect, useRef, useState } from "react";
import type { VsHyperFramesProps } from "../VsHyperFrames";
import { LoadBoundary } from "./LoadBoundary";

export const loadVs = () => import("../VsHyperFrames");
const VsHyperFrames = lazy(() => loadVs().then((m) => ({ default: m.VsHyperFrames })));

/** Lo que tardan las franjas en abrirse. La pantalla siguiente ya está debajo y responde. */
const OPEN_MS = 380;

interface VsCurtainProps extends Omit<VsHyperFramesProps, "purpose" | "closing"> {
  purpose: VsHyperFramesProps["purpose"] | null;
}

/** Mantiene el VS montado mientras se abre sobre la pantalla que sigue. */
export function VsCurtain({ purpose, ...props }: VsCurtainProps) {
  const isOpen = purpose !== null;
  const [wasOpen, setWasOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [take, setTake] = useState(0);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setMounted(true);
      setTake((n) => n + 1);
    }
  }

  const lastOpen = useRef<VsHyperFramesProps | null>(null);
  useEffect(() => {
    if (purpose) lastOpen.current = { ...props, purpose };
  });

  useEffect(() => {
    if (isOpen || !mounted) return;
    const timer = window.setTimeout(() => setMounted(false), OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, mounted]);

  const shown = purpose ? { ...props, purpose } : lastOpen.current;
  if (!shown || (!isOpen && !mounted)) return null;
  return (
    <LoadBoundary label="Preparando">
      <VsHyperFrames key={`${shown.purpose}-${take}`} {...shown} closing={!isOpen} />
    </LoadBoundary>
  );
}
