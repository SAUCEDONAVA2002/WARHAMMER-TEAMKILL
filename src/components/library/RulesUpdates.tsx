import { useState, type CSSProperties } from "react";
import { Check, ExternalLink, RefreshCw, TriangleAlert } from "lucide-react";
import type { FactionData, RulesVersionRecord } from "../../types/game";
import type { RulesReviewItem } from "../MatchHistoryModal";
import { HudButton } from "../hud";
import { formatDate } from "./dates";

interface RulesUpdatesProps {
  version: RulesVersionRecord;
  queue: RulesReviewItem[];
  factionsById: Record<string, FactionData>;
  onApprove?: (itemId: string) => void | Promise<void>;
  onDismiss?: (itemId: string) => void | Promise<void>;
  onCheck?: () => void | Promise<void>;
  checking: boolean;
  error?: string | null;
}

export function RulesUpdates({
  version,
  queue,
  factionsById,
  onApprove,
  onDismiss,
  onCheck,
  checking,
  error,
}: RulesUpdatesProps) {
  const [working, setWorking] = useState<{ id: string; action: "approve" | "dismiss" } | null>(null);
  const [failure, setFailure] = useState<{ id: string; message: string } | null>(null);
  const pending = queue.filter((item) => item.status === "pending");
  const resolved = queue.filter((item) => item.status !== "pending");

  const run = async (id: string, action: "approve" | "dismiss") => {
    const handler = action === "approve" ? onApprove : onDismiss;
    if (!handler) return;
    setWorking({ id, action });
    setFailure(null);
    try {
      await handler(id);
    } catch (reason: unknown) {
      setFailure({ id, message: reason instanceof Error ? reason.message : "Sin respuesta del servidor." });
    } finally {
      setWorking(null);
    }
  };

  return (
    <div className="space-y-4">
      <section className="hud-panel p-3">
        <p className="text-xs font-bold uppercase text-[var(--accent-text)]">Versión activa</p>
        <h3 className="text-3xl font-extrabold uppercase leading-none">{version.version}</h3>
        <p className="mt-1 text-xs text-[var(--dim)]">
          Fuente: {version.source} · Actualizado {formatDate(version.updatedAt)}
        </p>
        {version.notes ? (
          <p className="mt-2 bg-[var(--bg)] p-2.5 text-sm leading-relaxed text-[var(--dim)]">{version.notes}</p>
        ) : null}
        {onCheck ? (
          <HudButton
            className="mt-3 w-full"
            disabled={checking}
            onClick={() => void onCheck()}
            icon={<RefreshCw aria-hidden="true" className={`h-4 w-4 ${checking ? "motion-safe:animate-spin" : ""}`} />}
          >
            {checking ? "Comprobando" : "Comprobar ahora"}
          </HudButton>
        ) : null}
      </section>

      {error ? (
        <div role="alert" className="flex gap-2.5 border border-[var(--danger)] bg-[var(--surface)] p-3 text-sm">
          <TriangleAlert aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--danger-text)]" />
          <p>
            No se pudo comprobar las reglas: {error} Toca «Comprobar ahora» para reintentar.
          </p>
        </div>
      ) : null}

      <section>
        <h3 className="mb-2 text-xl font-bold uppercase">
          Revisión pendiente <span className="tabular-nums text-[var(--amber)]">{pending.length}</span>
        </h3>

        {pending.length === 0 ? (
          checking ? (
            <div role="status" className="hud-panel space-y-2 p-3">
              <span className="sr-only">Comprobando cambios de reglas</span>
              <span className="block h-4 w-1/2 bg-[var(--border-subtle)] motion-safe:animate-pulse" />
              <span className="block h-3 w-full bg-[var(--border-subtle)] motion-safe:animate-pulse" />
            </div>
          ) : (
            <div role="status" className="hud-panel flex items-center gap-3 p-3">
              <span className="hud-octagon lib-stamp flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--life)] text-[var(--on-life)]">
                <Check aria-hidden="true" className="h-6 w-6" />
              </span>
              <p className="text-sm">
                <strong className="font-sheet block text-lg uppercase">Sin cambios por revisar</strong>
                <span className="text-[var(--dim)]">Las reglas activas ya incluyen todo lo aprobado.</span>
              </p>
            </div>
          )
        ) : (
          <ul className="space-y-2.5">
            {pending.map((item, index) => {
              const busy = working?.id === item.id ? working.action : null;
              const scope = item.factionId ? (factionsById[item.factionId]?.name ?? item.factionId) : "Reglas generales";
              return (
                <li key={item.id} className="fx-rise" style={{ "--i": index } as CSSProperties}>
                  <article className="border border-[var(--amber)] bg-[var(--surface)] p-3">
                    <p className="text-xs font-bold uppercase text-[var(--amber)]">{scope}</p>
                    <h4 className="text-lg font-bold leading-tight">{item.title}</h4>
                    <p className="text-xs tabular-nums text-[var(--dim)]">{formatDate(item.detectedAt)}</p>
                    <p className="mt-2 text-sm leading-relaxed">{item.summary}</p>
                    {item.sourceUrl ? (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-[var(--accent-text)] underline underline-offset-4"
                      >
                        <ExternalLink aria-hidden="true" className="h-4 w-4" />
                        Ver fuente oficial
                      </a>
                    ) : null}
                    {failure?.id === item.id ? (
                      <p role="alert" className="mt-1 text-sm text-[var(--danger-text)]">
                        No se guardó el cambio: {failure.message} Vuelve a intentarlo.
                      </p>
                    ) : null}
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {onDismiss ? (
                        <HudButton disabled={working !== null} onClick={() => void run(item.id, "dismiss")}>
                          {busy === "dismiss" ? "Descartando" : "Descartar"}
                        </HudButton>
                      ) : null}
                      {onApprove ? (
                        <HudButton
                          tone="life"
                          disabled={working !== null}
                          onClick={() => void run(item.id, "approve")}
                          icon={<Check aria-hidden="true" className="h-4 w-4" />}
                        >
                          {busy === "approve" ? "Aplicando" : "Aprobar"}
                        </HudButton>
                      ) : null}
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {resolved.length > 0 ? (
        <section>
          <h3 className="mb-2 text-base font-bold uppercase text-[var(--dim)]">Revisados recientemente</h3>
          <ul className="space-y-1.5">
            {resolved.slice(0, 6).map((item) => (
              <li key={item.id} className="lib-fade flex items-center gap-3 bg-[var(--bg)] px-3 py-2 text-sm">
                <span className="min-w-0 flex-1 leading-snug text-[var(--dim)]">{item.title}</span>
                <span
                  className={`font-sheet shrink-0 border px-2 text-xs font-bold uppercase leading-5 ${
                    item.status === "approved"
                      ? "border-[var(--life)] text-[var(--life)]"
                      : "border-[var(--border)] text-[var(--dim)]"
                  }`}
                >
                  {item.status === "approved" ? "Aprobado" : "Descartado"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
