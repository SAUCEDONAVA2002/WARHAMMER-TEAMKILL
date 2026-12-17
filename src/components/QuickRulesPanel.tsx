import { ChevronDown } from "lucide-react";
import { CORE_ACTIONS, QUICK_RULES_SECTIONS } from "../data/glossary";

const ORDER_COMPARISON_ROWS = [
  {
    aspect: "Blanco de disparo",
    engage: "Sí (si es visible)",
    conceal: "No en cobertura",
  },
  {
    aspect: "Disparar",
    engage: "Permitido",
    conceal: "Solo Silenciosa",
  },
  {
    aspect: "Cargar",
    engage: "Permitido",
    conceal: "Prohibido",
  },
  {
    aspect: "Contraacción",
    engage: 'Sí (1 PA, máx 2")',
    conceal: "No puede reaccionar",
  },
] as const;

const CP_DISTRIBUTION_ROWS = [
  { phase: "Inicio de batalla", amount: "2 PM cada jugador" },
  { phase: "PI 1 (Estrategia)", amount: "+1 PM ambos jugadores" },
  { phase: "PI 2 a 4 (Estrategia)", amount: "+1 PM iniciativa / +2 PM rival" },
  { phase: "Coste estándar", amount: "1 PM por ardid o Repetición de mando" },
] as const;

export function QuickRulesPanel() {
  return (
    <div className="flex flex-col gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4">
      <div className="border-b border-[var(--border)] pb-2.5">
        <h3 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
          Reglas Breves KT24
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
          Resumen táctico completo en español para consultar sin salir de la partida.
        </p>
      </div>

      {/* Tabla comparativa Trabarse vs Ocultarse */}
      <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-2.5">
        <h4 className="font-sheet mb-2 text-sm font-bold uppercase tracking-wider text-[var(--accent-text)]">
          Órdenes: Trabarse vs Ocultarse
        </h4>
        <table className="w-full border-collapse text-xs leading-snug">
          <thead>
            <tr className="border-b-2 border-[var(--accent-text)] text-left text-[11px] uppercase tracking-wide text-[var(--dim)]">
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Regla
              </th>
              <th scope="col" className="py-1.5 px-1.5 font-bold text-[var(--accent-text)]">
                Trabarse
              </th>
              <th scope="col" className="py-1.5 pl-1.5 font-bold text-[var(--amber)]">
                Ocultarse
              </th>
            </tr>
          </thead>
          <tbody>
            {ORDER_COMPARISON_ROWS.map((row, idx) => (
              <tr
                key={row.aspect}
                className={`border-b border-[var(--border)]/40 ${
                  idx % 2 === 1 ? "bg-[var(--surface-2)]/60" : ""
                }`}
              >
                <th scope="row" className="py-2 pr-2 text-left font-bold text-[var(--text)]">
                  {row.aspect}
                </th>
                <td className="py-2 px-1.5 text-[var(--text)]">{row.engage}</td>
                <td className="py-2 pl-1.5 text-[var(--dim)]">{row.conceal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tabla de reparto de PM */}
      <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-2.5">
        <h4 className="font-sheet mb-2 text-sm font-bold uppercase tracking-wider text-[var(--amber)]">
          Reparto de Puntos de Mando (PM)
        </h4>
        <table className="w-full border-collapse text-xs leading-snug">
          <thead>
            <tr className="border-b-2 border-[var(--amber)] text-left text-[11px] uppercase tracking-wide text-[var(--dim)]">
              <th scope="col" className="py-1.5 pr-2 font-bold">
                Momento
              </th>
              <th scope="col" className="py-1.5 pl-2 font-bold">
                PM recibidos
              </th>
            </tr>
          </thead>
          <tbody>
            {CP_DISTRIBUTION_ROWS.map((row, idx) => (
              <tr
                key={row.phase}
                className={`border-b border-[var(--border)]/40 ${
                  idx % 2 === 1 ? "bg-[var(--surface-2)]/60" : ""
                }`}
              >
                <th scope="row" className="py-2 pr-2 text-left font-bold text-[var(--text)]">
                  {row.phase}
                </th>
                <td className="py-2 pl-2 text-[var(--dim)]">{row.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Secciones desplegables de reglas */}
      <div className="flex flex-col gap-2">
        {QUICK_RULES_SECTIONS.map((section) => (
          <details
            key={section.id}
            className="group rounded border border-[var(--border)] bg-[var(--bg)]"
          >
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-bold uppercase text-[var(--text)] [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black text-[var(--amber)]">
                  {section.badge}
                </span>
                <span className="min-w-0 break-words leading-tight">{section.title}</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="space-y-2 border-t border-[var(--border)] px-3 py-2.5 text-xs leading-relaxed text-[var(--dim)]">
              {section.blocks.map((block, idx) => (
                <div key={idx} className="space-y-1">
                  {block.heading ? (
                    <p className="font-bold uppercase text-[var(--accent-text)]">
                      {block.heading}
                    </p>
                  ) : null}
                  {block.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="text-[var(--text)]">
                      {p}
                    </p>
                  ))}
                  {block.bullets ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {block.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </details>
        ))}

        {/* Acciones Básicas completas */}
        <details className="group rounded border border-[var(--border)] bg-[var(--bg)]">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-bold uppercase text-[var(--text)] [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-black text-[var(--accent-text)]">
                PA
              </span>
              <span className="min-w-0 break-words leading-tight">
                Acciones Básicas ({CORE_ACTIONS.length})
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="space-y-2 border-t border-[var(--border)] p-2.5">
            {CORE_ACTIONS.map((action) => (
              <article key={action.id} className="border border-[var(--border)] bg-[var(--surface)]">
                <header className="font-sheet flex items-center justify-between gap-2 bg-[var(--accent)] px-3 py-1.5 text-sm font-bold uppercase text-[var(--on-accent)]">
                  <span className="min-w-0 break-words leading-tight">{action.name}</span>
                  <span className="shrink-0 tabular-nums">{action.apCost} PA</span>
                </header>
                <div className="space-y-1.5 px-3 py-2 text-xs leading-relaxed">
                  <p className="flex gap-2 text-[var(--text)]">
                    <span aria-hidden="true" className="shrink-0 text-[var(--life)]">
                      ▶
                    </span>
                    <span>{action.summary}</span>
                  </p>
                  {action.restrictions.map((restriction) => (
                    <p key={restriction} className="flex gap-2 text-[var(--dim)]">
                      <span aria-hidden="true" className="shrink-0 text-[var(--danger-text)]">
                        ◆
                      </span>
                      <span>{restriction}</span>
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
