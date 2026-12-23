import { LogOut } from "lucide-react";
import { IconButton } from "../hud";
import { WaitingDots } from "./pieces";

interface GateHeaderProps {
  title: string;
  hint: string;
  offline: boolean;
  onLeave: () => void;
}

export function GateHeader({ title, hint, offline, onLeave }: GateHeaderProps) {
  return (
    <>
      <header className="en-topbar shrink-0">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold uppercase leading-none">{title}</h1>
            <p className="mt-0.5 text-[13px] leading-tight text-[var(--dim)]">{hint}</p>
          </div>
          <IconButton label="Salir" onClick={onLeave}>
            <LogOut aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        </div>
      </header>
      {offline ? (
        <p role="status" className="fx-fade flex items-center justify-center gap-2 bg-[var(--amber)] px-4 py-1.5 text-sm font-bold text-[var(--on-accent)]">
          Sin conexión, reintentando <WaitingDots />
        </p>
      ) : null}
    </>
  );
}
