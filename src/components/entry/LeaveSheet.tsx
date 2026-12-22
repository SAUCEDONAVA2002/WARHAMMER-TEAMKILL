import { LogOut } from "lucide-react";
import { BottomSheet, HudButton } from "../hud";

interface LeaveSheetProps {
  open: boolean;
  code: string;
  onClose: () => void;
  onLeave: () => void;
  onBackToRoom?: () => void;
}

export function LeaveSheet({ open, code, onClose, onLeave, onBackToRoom }: LeaveSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="¿Salir de la sala?">
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        Tu lugar se guarda. Para volver desde este teléfono usa el código{" "}
        <strong className="font-sheet text-lg tracking-wide text-[var(--text)]">{code}</strong>.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {onBackToRoom ? (
          <HudButton size="lg" onClick={onBackToRoom}>
            Volver a la sala de espera
          </HudButton>
        ) : null}
        <HudButton size="lg" onClick={onClose}>
          Quedarme
        </HudButton>
        <HudButton size="lg" tone="danger" icon={<LogOut aria-hidden="true" className="h-5 w-5" />} onClick={onLeave}>
          Salir
        </HudButton>
      </div>
    </BottomSheet>
  );
}
