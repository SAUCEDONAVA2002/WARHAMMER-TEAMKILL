import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { HudButton } from "../hud";
import { ROOM_CODE_LENGTH } from "./entryData";
import { CodeCells, WaitingDots } from "./pieces";

const SLOW_MS = 4_000;

interface RestoringScreenProps {
  code: string;
  failed: boolean;
  onRetry: () => void;
  onAbandon: () => void;
}

/** Vuelve a la partida guardada; sin red conserva el lugar y deja reintentar. */
export function RestoringScreen({ code, failed, onRetry, onAbandon }: RestoringScreenProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="en-screen items-center justify-center gap-7 px-6 text-center">
      {failed ? (
        <WifiOff aria-hidden="true" className="fx-pop h-16 w-16 text-[var(--danger-text)]" />
      ) : (
        <div className="en-scope">
          <RefreshCw aria-hidden="true" className="h-8 w-8 text-[var(--accent-text)]" />
        </div>
      )}
      <div role="status" className="w-full max-w-[300px]">
        <h1 className="mb-4 text-3xl font-extrabold uppercase leading-none">
          {failed ? "No hay conexión con la sala" : "Volviendo a tu partida"}
        </h1>
        <CodeCells code={code} length={Math.max(ROOM_CODE_LENGTH, code.length)} />
        <p className="mt-4 text-[15px] leading-snug text-[var(--dim)]">
          {failed ? "Tu lugar sigue guardado. Revisa la red y vuelve a intentar." : `Sala ${code}`}
        </p>
      </div>
      {failed || slow ? (
        <div className="fx-rise flex w-full max-w-[300px] flex-col gap-2">
          {failed ? (
            <HudButton tone="primary" size="lg" onClick={onRetry}>
              Reintentar
            </HudButton>
          ) : null}
          <HudButton onClick={onAbandon}>Ir al inicio</HudButton>
        </div>
      ) : null}
    </main>
  );
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <div role="status" className="en-screen fx-fade items-center justify-center gap-6">
      <div className="en-scope" />
      <p className="font-sheet flex items-center gap-2 text-2xl font-bold uppercase">
        {label} <WaitingDots />
      </p>
    </div>
  );
}
