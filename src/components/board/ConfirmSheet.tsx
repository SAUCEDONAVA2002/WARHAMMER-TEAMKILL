import { LAST_ROUND } from "./boardUtils";
import { HISTORY_HOURS } from "../../lib/matchHistory";
import { BottomSheet, HudButton } from "../hud";

export type ConfirmKind = "endRound" | "finish" | "leave";

interface ConfirmSheetProps {
  kind: ConfirmKind | null;
  round: number;
  code: string;
  /** Quién tiene agentes en pie sin activar. */
  pending: string | null;
  onCancel: () => void;
  onConfirm: (kind: ConfirmKind) => void;
}

function copyFor(kind: ConfirmKind, round: number, code: string, pending: string | null) {
  if (kind === "endRound") {
    return {
      title: `¿Cerrar la ronda ${round}?`,
      body: `Todos los agentes vuelven a estar por jugar, cada jugador recibe sus PM y empieza la estrategia de la ronda ${round + 1}. No se puede deshacer.`,
      action: pending ? "Cerrar igualmente" : `Cerrar ronda ${round}`,
    };
  }
  if (kind === "finish") {
    return {
      title: "¿Finalizar la partida?",
      body: `${round < LAST_ROUND ? `Van en la ronda ${round} de ${LAST_ROUND}. ` : ""}Se muestra el resultado y queda ${HISTORY_HOURS} horas en el historial.`,
      action: pending ? "Finalizar igualmente" : "Finalizar",
    };
  }
  return {
    title: "¿Salir de la sala?",
    body: `Este teléfono deja de seguir la partida. Para volver, entra con el código ${code}.`,
    action: "Salir",
  };
}

export function ConfirmSheet({ kind, round, code, pending, onCancel, onConfirm }: ConfirmSheetProps) {
  const copy = kind ? copyFor(kind, round, code, pending) : null;
  return (
    <BottomSheet
      open={kind !== null}
      onClose={onCancel}
      title={copy?.title ?? ""}
      footer={
        kind && copy ? (
          <div className="grid grid-cols-2 gap-2">
            <HudButton size="lg" autoFocus onClick={onCancel}>Cancelar</HudButton>
            <HudButton size="lg" tone={kind === "leave" ? "danger" : "primary"} onClick={() => onConfirm(kind)}>
              {copy.action}
            </HudButton>
          </div>
        ) : null
      }
    >
      {pending && kind !== "leave" ? (
        <p role="alert" className="mb-3 border-l-4 border-[var(--amber)] bg-[var(--surface-2)] px-3 py-2 text-[17px] font-bold leading-snug">
          {pending}
        </p>
      ) : null}
      <p className="pb-2 text-[17px] leading-relaxed">{copy?.body}</p>
    </BottomSheet>
  );
}
