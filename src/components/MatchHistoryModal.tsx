import { useEffect, useId, useState } from "react";
import { History, TriangleAlert } from "lucide-react";
import { HISTORY_HOURS } from "../lib/matchHistory";
import type { FactionData, MatchHistoryRecord, RulesVersionRecord } from "../types/game";
import { BottomSheet, HudButton } from "./hud";
import { MatchList } from "./library/MatchList";
import { RulesUpdates } from "./library/RulesUpdates";
import { TabPanel, Tabs } from "./library/Tabs";
import "../styles/library.css";

export interface RulesReviewItem {
  id: string;
  title: string;
  factionId?: string | null;
  sourceUrl?: string | null;
  summary: string;
  detectedAt: string;
  status: "pending" | "approved" | "dismissed";
}

export interface MatchHistoryModalProps {
  open: boolean;
  onClose: () => void;
  matches: MatchHistoryRecord[];
  factionsById: Record<string, FactionData>;
  rulesVersion: RulesVersionRecord;
  rulesReviewQueue: RulesReviewItem[];
  onApproveReviewItem?: (itemId: string) => void | Promise<void>;
  onDismissReviewItem?: (itemId: string) => void | Promise<void>;
  onCheckRulesUpdate?: () => void | Promise<void>;
  checkingRules?: boolean;
  initialTab?: "history" | "rules";
  historyLoading?: boolean;
  historyError?: string | null;
  onRetryHistory?: () => void;
  rulesError?: string | null;
}

type ArchiveTab = "history" | "rules";

export function MatchHistoryModal({
  open,
  onClose,
  matches,
  factionsById,
  rulesVersion,
  rulesReviewQueue,
  onApproveReviewItem,
  onDismissReviewItem,
  onCheckRulesUpdate,
  checkingRules = false,
  initialTab = "history",
  historyLoading = false,
  historyError = null,
  onRetryHistory,
  rulesError = null,
}: MatchHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<ArchiveTab>(initialTab);
  const panelId = useId();
  const pendingCount = rulesReviewQueue.filter((item) => item.status === "pending").length;

  useEffect(() => {
    if (open) setActiveTab(initialTab);
  }, [open, initialTab]);

  const history = () => {
    if (historyError) {
      return (
        <div role="alert" className="hud-panel p-5 text-center">
          <TriangleAlert aria-hidden="true" className="mx-auto h-8 w-8 text-[var(--danger-text)]" />
          <p className="font-sheet mt-2 text-xl font-bold uppercase">No se pudo cargar el historial</p>
          <p className="mt-1 text-sm text-[var(--dim)]">{historyError}</p>
          {onRetryHistory ? (
            <HudButton tone="primary" className="mt-3" onClick={onRetryHistory}>
              Reintentar
            </HudButton>
          ) : null}
        </div>
      );
    }
    if (historyLoading && matches.length === 0) {
      return (
        <div role="status" className="space-y-2.5">
          <p className="font-sheet text-base font-bold uppercase text-[var(--dim)]">Cargando partidas</p>
          {[0, 1, 2].map((slot) => (
            <div key={slot} className="hud-panel space-y-2 p-3 motion-safe:animate-pulse">
              <span className="block h-5 w-2/5 bg-[var(--border-subtle)]" />
              <span className="block h-10 w-full bg-[var(--border-subtle)]" />
              <span className="block h-10 w-full bg-[var(--border-subtle)]" />
            </div>
          ))}
        </div>
      );
    }
    if (matches.length === 0) {
      return (
        <div className="hud-panel p-5 text-center">
          <span className="hud-octagon lib-stamp mx-auto flex h-16 w-16 items-center justify-center bg-[var(--surface-2)] text-[var(--accent-text)]">
            <History aria-hidden="true" className="h-8 w-8" />
          </span>
          <p className="font-sheet mt-3 text-xl font-bold uppercase">Sin partidas recientes</p>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Al terminar una partida aparece aquí durante {HISTORY_HOURS} horas, con su ganador y los PV de cada jugador.
          </p>
          <HudButton className="mt-3" onClick={onClose}>
            Cerrar y jugar
          </HudButton>
        </div>
      );
    }
    return <MatchList matches={matches} factionsById={factionsById} />;
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Archivo táctico">
      <div className="min-h-[66dvh]">
        <div className="sticky top-0 z-10 bg-[var(--surface)] pb-2">
          <Tabs<ArchiveTab>
            label="Secciones del archivo"
            value={activeTab}
            onChange={setActiveTab}
            panelId={panelId}
            options={[
              { id: "history", label: "Historial" },
              { id: "rules", label: "Actualizaciones", badge: pendingCount },
            ]}
          />
          <p className="mt-1.5 text-xs text-[var(--dim)]">Reglas activas: {rulesVersion.version}</p>
        </div>
        <TabPanel id={panelId}>
          <div key={activeTab} className={activeTab === "history" ? "lib-from-left" : "lib-from-right"}>
            {activeTab === "history" ? (
              history()
            ) : (
              <RulesUpdates
                version={rulesVersion}
                queue={rulesReviewQueue}
                factionsById={factionsById}
                onApprove={onApproveReviewItem}
                onDismiss={onDismissReviewItem}
                onCheck={onCheckRulesUpdate}
                checking={checkingRules}
                error={rulesError}
              />
            )}
          </div>
        </TabPanel>
      </div>
    </BottomSheet>
  );
}
