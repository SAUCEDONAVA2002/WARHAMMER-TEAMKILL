import { Component, Suspense, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { HudButton } from "../hud";
import { LoadingScreen } from "./StatusScreen";

interface LoadBoundaryProps {
  label: string;
  /** Sustituyen a la pantalla completa cuando lo diferido es solo una pieza. */
  loading?: ReactNode;
  failure?: ReactNode;
  children: ReactNode;
}

export function LoadFailure({ title }: { title: string }) {
  return (
    <div role="alert" className="fx-fade flex flex-col items-center gap-4 px-6 py-8 text-center">
      <h2 className="text-3xl font-extrabold uppercase leading-none">{title}</h2>
      <p className="max-w-[300px] text-[15px] leading-snug text-[var(--dim)]">
        Revisa la conexión y recarga. Si estás en una partida, vuelves a tu lugar.
      </p>
      <HudButton
        tone="primary"
        size="lg"
        icon={<RefreshCw aria-hidden="true" className="h-5 w-5" />}
        onClick={() => window.location.reload()}
      >
        Recargar
      </HudButton>
    </div>
  );
}

/** Una pantalla diferida puede no llegar (sin red o tras publicar otra versión): se ofrece recargar. */
export class LoadBoundary extends Component<LoadBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { label, loading, failure, children } = this.props;
    if (!this.state.failed) {
      return <Suspense fallback={loading ?? <LoadingScreen label={label} />}>{children}</Suspense>;
    }
    if (failure !== undefined) return failure;
    return (
      <div className="en-screen items-center justify-center">
        <LoadFailure title="Esta pantalla no se pudo abrir" />
      </div>
    );
  }
}
