import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  RefreshCw,
  ShieldAlert,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import type {
  FactionData,
  MatchHistoryRecord,
  RulesVersionRecord,
} from "../types/game";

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
}

interface RivalryRow {
  key: string;
  label: string;
  wins: number;
  losses: number;
  matches: number;
  totalVp: number;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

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
}: MatchHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<"history" | "rules">(initialTab);
  const [rivalryScope, setRivalryScope] = useState<"players" | "factions">(
    "players",
  );
  const [approvingId, setApprovingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const playerRivalry = useMemo<RivalryRow[]>(() => {
    const map = new Map<string, RivalryRow>();
    for (const match of matches) {
      for (const p of match.playersSummary) {
        const key = p.displayName.trim().toLowerCase();
        const current = map.get(key) ?? {
          key,
          label: p.displayName,
          wins: 0,
          losses: 0,
          matches: 0,
          totalVp: 0,
        };
        current.matches += 1;
        current.totalVp += p.vp;
        if (p.displayName === match.winnerName) {
          current.wins += 1;
        } else {
          current.losses += 1;
        }
        map.set(key, current);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        b.wins - a.wins ||
        b.totalVp - a.totalVp ||
        a.label.localeCompare(b.label, "es"),
    );
  }, [matches]);

  const factionRivalry = useMemo<RivalryRow[]>(() => {
    const map = new Map<string, RivalryRow>();
    for (const match of matches) {
      for (const p of match.playersSummary) {
        const key = p.factionId;
        const factionName = factionsById[key]?.name ?? key;
        const current = map.get(key) ?? {
          key,
          label: factionName,
          wins: 0,
          losses: 0,
          matches: 0,
          totalVp: 0,
        };
        current.matches += 1;
        current.totalVp += p.vp;
        if (
          p.displayName === match.winnerName &&
          p.factionId === match.winnerFactionId
        ) {
          current.wins += 1;
        } else {
          current.losses += 1;
        }
        map.set(key, current);
      }
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        b.wins - a.wins ||
        b.totalVp - a.totalVp ||
        a.label.localeCompare(b.label, "es"),
    );
  }, [matches, factionsById]);

  const pendingQueue = useMemo(
    () => rulesReviewQueue.filter((item) => item.status === "pending"),
    [rulesReviewQueue],
  );

  const resolvedQueue = useMemo(
    () => rulesReviewQueue.filter((item) => item.status !== "pending"),
    [rulesReviewQueue],
  );

  if (!open) return null;

  const activeRivalryRows =
    rivalryScope === "players" ? playerRivalry : factionRivalry;

  const handleApprove = async (itemId: string) => {
    if (!onApproveReviewItem) return;
    setApprovingId(itemId);
    try {
      await onApproveReviewItem(itemId);
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Historial de partidas y actualizaciones de reglas"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#070606]/85 p-0 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-xl border border-[var(--border)] bg-[var(--surface)] sm:rounded-lg"
      >
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--amber)]">
              {activeTab === "history" ? (
                <History className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2 className="font-sheet text-xl font-black uppercase tracking-wide text-[var(--text)]">
                Archivo Táctico
              </h2>
              <p className="text-xs text-[var(--dim)]">
                Reglas activas: {rulesVersion.version}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div
          role="tablist"
          aria-label="Pestañas de archivo"
          className="grid grid-cols-2 gap-1.5 border-b border-[var(--border)] bg-[var(--bg)] p-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            onClick={() => setActiveTab("history")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded px-2.5 text-xs font-black uppercase tracking-wider ${
              activeTab === "history"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span className="truncate">Historial y Rivalidad</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rules"}
            onClick={() => setActiveTab("rules")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded px-2.5 text-xs font-black uppercase tracking-wider ${
              activeTab === "rules"
                ? "bg-[var(--accent)] text-[var(--on-accent)]"
                : "text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            <RefreshCw className="h-4 w-4 shrink-0" />
            <span className="truncate">Actualizaciones</span>
            {pendingQueue.length > 0 ? (
              <span className="tabular-nums rounded-full bg-[var(--amber)] px-2 py-0.5 text-[11px] font-black text-[#070606]">
                {pendingQueue.length}
              </span>
            ) : null}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          {activeTab === "history" ? (
            <div className="flex flex-col gap-5">
              <section className="rounded border border-[var(--border)] bg-[var(--bg)] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-sheet flex items-center gap-2 text-base font-black uppercase tracking-wider text-[var(--amber)]">
                    <Swords className="h-4 w-4 shrink-0" />
                    <span>Resumen de Rivalidad</span>
                  </h3>

                  <div
                    role="group"
                    aria-label="Agrupar rivalidad por"
                    className="inline-flex overflow-hidden rounded border border-[var(--border)]"
                  >
                    <button
                      type="button"
                      aria-pressed={rivalryScope === "players"}
                      onClick={() => setRivalryScope("players")}
                      className={`min-h-[44px] px-3 text-xs font-bold uppercase ${
                        rivalryScope === "players"
                          ? "bg-[var(--surface-2)] text-[var(--text)]"
                          : "bg-[var(--bg)] text-[var(--dim)]"
                      }`}
                    >
                      Jugadores
                    </button>
                    <button
                      type="button"
                      aria-pressed={rivalryScope === "factions"}
                      onClick={() => setRivalryScope("factions")}
                      className={`min-h-[44px] px-3 text-xs font-bold uppercase ${
                        rivalryScope === "factions"
                          ? "bg-[var(--surface-2)] text-[var(--text)]"
                          : "bg-[var(--bg)] text-[var(--dim)]"
                      }`}
                    >
                      Facciones
                    </button>
                  </div>
                </div>

                {activeRivalryRows.length === 0 ? (
                  <p className="text-xs text-[var(--dim)]">
                    Todavía no hay partidas finalizadas para calcular rivalidad.
                  </p>
                ) : (
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--dim)]">
                        <th className="py-2 pr-2 font-bold">
                          {rivalryScope === "players" ? "Jugador" : "Facción"}
                        </th>
                        <th className="px-1.5 py-2 text-center font-bold">
                          Vict.
                        </th>
                        <th className="px-1.5 py-2 text-center font-bold">
                          Derr.
                        </th>
                        <th className="px-1.5 py-2 text-center font-bold">
                          %
                        </th>
                        <th className="py-2 pl-1.5 text-right font-bold">
                          VP
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {activeRivalryRows.map((row) => {
                        const winRate =
                          row.matches > 0
                            ? Math.round((row.wins / row.matches) * 100)
                            : 0;
                        return (
                          <tr key={row.key}>
                            <td className="break-words py-2.5 pr-2 font-bold text-[var(--text)]">
                              {row.label}
                            </td>
                            <td className="tabular-nums px-1.5 py-2.5 text-center font-black text-[var(--life)]">
                              {row.wins}
                            </td>
                            <td className="tabular-nums px-1.5 py-2.5 text-center font-bold text-[var(--danger-text)]">
                              {row.losses}
                            </td>
                            <td className="tabular-nums px-1.5 py-2.5 text-center text-[var(--dim)]">
                              {winRate}%
                            </td>
                            <td className="tabular-nums py-2.5 pl-1.5 text-right font-bold text-[var(--amber)]">
                              {row.totalVp}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <h3 className="font-sheet text-base font-black uppercase tracking-wider text-[var(--text)]">
                  Partidas Guardadas ({matches.length})
                </h3>

                {matches.length === 0 ? (
                  <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-6 text-center text-sm text-[var(--dim)]">
                    Aún no hay partidas registradas en el historial.
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {matches.map((match) => {
                      const winnerFaction =
                        factionsById[match.winnerFactionId]?.name ??
                        match.winnerFactionId;
                      return (
                        <li
                          key={match.id}
                          className="rounded border border-[var(--border)] bg-[var(--bg)] p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                            <div className="flex items-center gap-2">
                              <Trophy className="h-4 w-4 shrink-0 text-[var(--amber)]" />
                              <span className="text-sm font-black uppercase text-[var(--text)]">
                                {match.winnerName}
                              </span>
                              <span className="text-xs text-[var(--dim)]">
                                ({winnerFaction})
                              </span>
                            </div>
                            <span className="tabular-nums flex items-center gap-1 text-xs text-[var(--dim)]">
                              <Clock className="h-3.5 w-3.5 shrink-0" />
                              {formatDate(match.finishedAt)}
                            </span>
                          </div>

                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {match.playersSummary.map((p, idx) => {
                              const factionName =
                                factionsById[p.factionId]?.name ?? p.factionId;
                              return (
                                <div
                                  key={`${match.id}-${idx}`}
                                  className="flex items-center justify-between gap-2 rounded bg-[var(--surface)] px-3 py-2 text-xs"
                                  style={{
                                    borderLeft: `3px solid ${p.colorHex || "#c93a08"}`,
                                  }}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-[var(--text)]">
                                      {p.displayName}
                                    </p>
                                    <p className="truncate text-[11px] text-[var(--dim)]">
                                      {factionName} · {p.eliminatedCount} bajas
                                    </p>
                                  </div>
                                  <span className="tabular-nums shrink-0 rounded bg-[var(--bg)] px-2 py-1 text-sm font-black text-[var(--accent-text)]">
                                    {p.vp} VP
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-wider text-[var(--dim)]">
                            <span>Sala {match.roomCode}</span>
                            <span className="tabular-nums">
                              {match.roundsPlayed} rondas
                            </span>
                            <span>
                              {match.teamFormat === "2v2"
                                ? "2 vs 2"
                                : match.teamFormat === "ffa"
                                  ? "Todos vs Todos"
                                  : "1 vs 1"}
                            </span>
                            <span>
                              {match.mode === "complete"
                                ? "Completo"
                                : "Simplificado"}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <section className="rounded border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-text)]">
                      Sincronización Warhammer Community
                    </p>
                    <h3 className="font-sheet mt-0.5 text-xl font-black uppercase text-[var(--text)]">
                      Versión activa: {rulesVersion.version}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--dim)]">
                      Fuente: {rulesVersion.source} · Actualizado{" "}
                      {formatDate(rulesVersion.updatedAt)}
                    </p>
                  </div>

                  {onCheckRulesUpdate ? (
                    <button
                      type="button"
                      disabled={checkingRules}
                      onClick={() => void onCheckRulesUpdate()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs font-black uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${checkingRules ? "animate-spin" : ""}`}
                      />
                      <span>
                        {checkingRules ? "Comprobando..." : "Comprobar ahora"}
                      </span>
                    </button>
                  ) : null}
                </div>

                {rulesVersion.notes ? (
                  <p className="mt-3 rounded bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--dim)]">
                    {rulesVersion.notes}
                  </p>
                ) : null}
              </section>

              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-sheet text-base font-black uppercase tracking-wider text-[var(--amber)]">
                    Cola de Revisión Pendiente ({pendingQueue.length})
                  </h3>
                  <span className="text-xs text-[var(--dim)]">
                    Revisión manual
                  </span>
                </div>

                {pendingQueue.length === 0 ? (
                  <div className="flex items-center gap-3 rounded border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--life)]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <p>
                      No hay cambios pendientes de aprobación. Tus reglas están
                      al día.
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {pendingQueue.map((item) => {
                      const factionName = item.factionId
                        ? (factionsById[item.factionId]?.name ?? item.factionId)
                        : "Reglas Generales";
                      const isWorking = approvingId === item.id;

                      return (
                        <li
                          key={item.id}
                          className="rounded border border-[var(--amber)]/60 bg-[var(--bg)] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--amber)]">
                                {factionName}
                              </span>
                              <h4 className="mt-1.5 text-sm font-black text-[var(--text)]">
                                {item.title}
                              </h4>
                            </div>
                            <span className="tabular-nums text-xs text-[var(--dim)]">
                              {formatDate(item.detectedAt)}
                            </span>
                          </div>

                          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                            {item.summary}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            {item.sourceUrl ? (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-[var(--accent-text)] underline underline-offset-2"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Ver fuente oficial</span>
                              </a>
                            ) : (
                              <span />
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                              {onDismissReviewItem ? (
                                <button
                                  type="button"
                                  disabled={isWorking}
                                  onClick={() =>
                                    void onDismissReviewItem(item.id)
                                  }
                                  className="inline-flex min-h-[44px] items-center rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold uppercase text-[var(--dim)] hover:text-[var(--text)] disabled:opacity-50"
                                >
                                  Descartar
                                </button>
                              ) : null}

                              {onApproveReviewItem ? (
                                <button
                                  type="button"
                                  disabled={isWorking}
                                  onClick={() => void handleApprove(item.id)}
                                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--heal)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  <span>
                                    {isWorking
                                      ? "Aplicando..."
                                      : "Aprobar en un toque"}
                                  </span>
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {resolvedQueue.length > 0 ? (
                <section className="flex flex-col gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                    Cambios Revisados Recientemente
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {resolvedQueue.slice(0, 6).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                      >
                        <span className="truncate text-[var(--dim)]">
                          {item.title}
                        </span>
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                            item.status === "approved"
                              ? "bg-[#19321b] text-[var(--life)]"
                              : "bg-[var(--surface-2)] text-[var(--dim)]"
                          }`}
                        >
                          {item.status === "approved"
                            ? "Aprobado"
                            : "Descartado"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
