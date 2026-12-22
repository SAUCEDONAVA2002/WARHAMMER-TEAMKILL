import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Camera, Eye, Swords } from "lucide-react";
import type { Html5Qrcode } from "html5-qrcode";
import { BottomSheet, HudButton } from "../hud";
import { extractRoomCode, ROOM_CODE_LENGTH } from "./entryData";
import { CodeCells, StepTitle, WaitingDots } from "./pieces";

function QrScanner({ onCode }: { onCode: (code: string) => void }) {
  const regionId = `qr-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  useEffect(() => {
    let active = true;
    let scanner: Html5Qrcode | null = null;

    const starting = import("html5-qrcode")
      .then(async (module) => {
        if (!active) return;
        scanner = new module.Html5Qrcode(regionId);
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (text) => {
            const code = extractRoomCode(text);
            if (active && code.length === ROOM_CODE_LENGTH) onCodeRef.current(code);
          },
          () => undefined,
        );
        if (active) setReady(true);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const denied = String(err).includes("NotAllowedError");
        setError(
          denied
            ? "El navegador no tiene permiso para usar la cámara. Actívalo o escribe el código a mano."
            : "No se pudo abrir la cámara de este teléfono. Escribe el código a mano.",
        );
      });

    return () => {
      active = false;
      void starting.then(async () => {
        if (scanner?.isScanning) await scanner.stop();
        scanner?.clear();
      });
    };
  }, [regionId]);

  if (error) {
    return (
      <p role="alert" className="py-6 text-center text-[15px] leading-snug text-[var(--danger-text)]">
        {error}
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-sm">
      <div className="relative min-h-[260px] overflow-hidden bg-black">
        <div id={regionId} className="w-full" />
        {ready ? null : (
          <p role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-[var(--dim)]">
            Abriendo la cámara <WaitingDots />
          </p>
        )}
      </div>
      <p className="mt-3 text-center text-[15px] text-[var(--dim)]">Apunta al QR que muestra el anfitrión.</p>
    </div>
  );
}

interface CodeStepProps {
  code: string;
  onCodeChange: (code: string) => void;
  spectator: boolean;
  onSpectatorChange: (spectator: boolean) => void;
  invited: boolean;
  invalid: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function CodeStep({
  code,
  onCodeChange,
  spectator,
  onSpectatorChange,
  invited,
  invalid,
  inputRef,
}: CodeStepProps) {
  const [scanning, setScanning] = useState(false);
  const [focused, setFocused] = useState(false);
  const hintId = useId();
  const complete = code.length === ROOM_CODE_LENGTH;

  return (
    <div className="flex flex-col gap-6">
      <StepTitle
        title={invited && complete ? "Te invitaron a jugar" : "Código de la sala"}
        hint={
          invited && complete
            ? "Esta es la sala. Confirma y arma tu comando."
            : "Pídeselo a quien creó la sala. Son 6 letras y números."
        }
      />

      <div className="en-enter" style={{ ["--i" as string]: 1 }}>
        <label className={`relative block ${invalid ? "en-shake" : ""}`} key={invalid ? "invalid" : "ok"}>
          <span className="sr-only">Código de la sala</span>
          <CodeCells
            code={code}
            length={ROOM_CODE_LENGTH}
            activeIndex={focused ? Math.min(code.length, ROOM_CODE_LENGTH - 1) : -1}
          />
          {/* Un solo campo real bajo las casillas: pegar, borrar y el lector de pantalla funcionan como siempre. */}
          <input
            ref={inputRef}
            type="text"
            name="room-code"
            value={code}
            onChange={(event) => {
              const next = extractRoomCode(event.target.value);
              onCodeChange(next);
              if (next.length === ROOM_CODE_LENGTH && next !== code) event.target.blur();
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={invalid}
            aria-describedby={hintId}
            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent opacity-0"
          />
        </label>
        <p id={hintId} className="mt-2.5 text-sm text-[var(--dim)]">
          Puedes pegarlo con guiones, en minúsculas o el enlace completo.
        </p>
      </div>

      <div className="en-enter" style={{ ["--i" as string]: 2 }}>
        <HudButton className="w-full min-h-[52px]!" icon={<Camera aria-hidden="true" className="h-5 w-5" />} onClick={() => setScanning(true)}>
          Escanear el QR
        </HudButton>
      </div>

      <fieldset className="en-enter" style={{ ["--i" as string]: 3 }}>
        <legend className="mb-2 text-sm font-bold text-[var(--dim)]">Cómo entras</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              [false, "A jugar", "Con tu comando", Swords],
              [true, "A mirar", "Solo ves la partida", Eye],
            ] as const
          ).map(([value, title, desc, Icon]) => {
            const selected = spectator === value;
            return (
              <button
                key={title}
                type="button"
                aria-pressed={selected}
                onClick={() => onSpectatorChange(value)}
                className={`en-card hud-press hud-cut-sm min-h-[84px] justify-center px-3.5 py-3 ${selected ? "bg-[var(--surface-2)]!" : ""}`}
              >
                <span className="flex items-center gap-2">
                  <Icon aria-hidden="true" className={`h-5 w-5 ${selected ? "text-[var(--accent-text)]" : "text-[var(--dim)]"}`} />
                  <span className="font-sheet text-xl font-bold uppercase leading-none">{title}</span>
                </span>
                <span className="mt-1.5 text-sm text-[var(--dim)]">{desc}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <BottomSheet open={scanning} onClose={() => setScanning(false)} title="Escanear el QR">
        <QrScanner
          onCode={(found) => {
            onCodeChange(found);
            setScanning(false);
          }}
        />
      </BottomSheet>
    </div>
  );
}
