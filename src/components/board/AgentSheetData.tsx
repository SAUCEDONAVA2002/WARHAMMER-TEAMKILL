import { useMemo, type ReactNode } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { lookupWeaponRule } from "../../data/glossary";
import { UTILITY_GRENADE_TEXT } from "../../data/grenades";
import { baseLabel } from "../../lib/baseSize";
import { grenadeNote } from "../../lib/grenades";
import { getEffectiveStats } from "../../lib/kt24Rules";
import type {
  FactionData,
  OperativeOrder,
  OperativeState,
  OperativeTemplate,
  WeaponProfile,
} from "../../types/game";
import { IconButton, ORDER_LABEL, OrderIcon } from "../hud";
import { PloyList } from "./PloySheet";
import type { BoardState } from "./useBoardState";
import { WeaponCard } from "./WeaponCard";

const ORDERS: OperativeOrder[] = ["engage", "conceal"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-2xl font-bold uppercase leading-none">{title}</h3>
      {children}
    </section>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-t border-[var(--border-subtle)]">
      <summary className="font-sheet flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 text-xl font-bold uppercase leading-tight">
        {title}
        <ChevronDown
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-[var(--accent-text)] transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="fx-fade pb-4">{children}</div>
    </details>
  );
}

export function OrderSwitch({
  op,
  editable,
  onChange,
}: {
  op: OperativeState;
  editable: boolean;
  onChange: (order: OperativeOrder) => void;
}) {
  return (
    <div role="group" aria-label="Orden" className="relative grid grid-cols-2 bg-[var(--surface)] p-1">
      <span
        aria-hidden="true"
        className="hud-cut-sm absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-[var(--surface-2)] transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ transform: `translateX(${op.orderState === "engage" ? 0 : 100}%)` }}
      />
      {ORDERS.map((order) => {
        const selected = op.orderState === order;
        return (
          <button
            key={order}
            type="button"
            aria-pressed={selected}
            disabled={!editable}
            onClick={() => onChange(order)}
            className={`font-sheet relative flex min-h-12 items-center justify-center gap-2 text-lg font-bold uppercase leading-none ${
              selected
                ? order === "engage"
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--conceal)]"
                : "text-[var(--dim)]"
            }`}
          >
            <OrderIcon order={order} className="h-6 w-6" />
            {ORDER_LABEL[order]}
          </button>
        );
      })}
    </div>
  );
}

function ActionPoints({
  op,
  template,
  board,
  editable,
}: {
  op: OperativeState;
  template: OperativeTemplate;
  board: BoardState;
  editable: boolean;
}) {
  const stats = getEffectiveStats(template, op);
  const left = Math.max(0, stats.apl - op.apSpent);
  const last = board.lastActionOf(op);
  return (
    <Section title="Acciones">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-[var(--dim)]">
          <span className="flex gap-1" aria-hidden="true">
            {Array.from({ length: stats.apl }, (_, i) => (
              <span
                key={i}
                className={`h-6 w-4 -skew-x-12 transition-colors duration-200 ${i < left ? "bg-[var(--amber)]" : "bg-[var(--border-subtle)]"}`}
              />
            ))}
          </span>
          <span className="tabular-nums">
            Quedan <strong className="text-[var(--text)]">{left} de {stats.apl} PA</strong>
          </span>
        </p>
        {editable ? (
          <div className="flex items-center gap-1">
            <IconButton label="Bajar LPA" disabled={op.aplModifier <= -1 || stats.incapacitated} onClick={() => board.adjustApl(op, -1)}>
              <Minus aria-hidden="true" className="h-4 w-4" />
            </IconButton>
            <span className="font-sheet w-12 text-center text-base font-bold leading-tight tabular-nums">
              LPA {op.aplModifier > 0 ? `+${op.aplModifier}` : op.aplModifier}
            </span>
            <IconButton label="Subir LPA" disabled={op.aplModifier >= 1 || stats.incapacitated} onClick={() => board.adjustApl(op, 1)}>
              <Plus aria-hidden="true" className="h-4 w-4" />
            </IconButton>
          </div>
        ) : null}
      </div>
      {editable ? (
        <>
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-3">
            {board.actionsOf(op).filter(({ action }) => !action.grenade).map(({ action, cost, blocked }) => (
              <button
                key={action.id}
                type="button"
                disabled={stats.incapacitated || board.busy || blocked !== null || cost > left}
                onClick={() => void board.spendAction(op, action)}
                className={`hud-cut-sm hud-press font-sheet flex min-h-[52px] items-center justify-between gap-2 bg-[var(--surface)] px-3 py-1.5 text-left text-[17px] font-bold leading-tight ${
                  blocked ? "text-[var(--dim)]" : "disabled:opacity-40"
                }`}
              >
                <span className="min-w-0">
                  {action.name}
                  {blocked ? <span className="block text-sm font-semibold">{blocked}</span> : null}
                </span>
                <span className={`shrink-0 text-[15px] tabular-nums ${blocked ? "" : "text-[var(--amber)]"}`}>{cost} PA</span>
              </button>
            ))}
          </div>
          {last ? (
            <button
              type="button"
              disabled={board.busy}
              onClick={() => void board.correctAction(op, last)}
              className="mt-1 min-h-11 text-left text-[15px] font-bold text-[var(--accent-text)] underline underline-offset-4 disabled:opacity-40"
            >
              Corregir: quitar {last.name}
            </button>
          ) : null}
        </>
      ) : null}
    </Section>
  );
}

/** Humo y aturdidora: se usan aquí en los dos modos de sala. */
function UtilityGrenades({
  op,
  template,
  board,
  editable,
}: {
  op: OperativeState;
  template: OperativeTemplate;
  board: BoardState;
  editable: boolean;
}) {
  const actions = board.actionsOf(op).filter(({ action }) => action.grenade);
  if (actions.length === 0) return null;
  const stats = getEffectiveStats(template, op);
  const counted = board.room.mode === "complete";
  const left = Math.max(0, stats.apl - op.apSpent);
  const last = board.lastActionOf(op);
  const states = board.grenadesOf(op);
  return (
    <Section title="Granadas de utilidad">
      <ul className="flex flex-col gap-2">
        {actions.map(({ action, cost, blocked, note }) => (
          <li key={action.id} className="hud-cut bg-[var(--surface)] p-3">
            {editable ? (
              <button
                type="button"
                disabled={stats.incapacitated || board.busy || blocked !== null || (counted && cost > left)}
                onClick={() => void board.spendAction(op, action)}
                className="hud-cut-sm hud-press font-sheet flex min-h-[52px] w-full items-center justify-between gap-2 bg-[var(--surface-2)] px-3 py-1.5 text-left text-lg font-bold uppercase leading-tight disabled:opacity-60"
              >
                <span className="min-w-0">
                  Usar {action.name}
                  <span className="block text-sm font-semibold normal-case">{blocked ?? note}</span>
                </span>
                <span className="shrink-0 text-[15px] tabular-nums text-[var(--amber)]">{cost} PA</span>
              </button>
            ) : (
              <p className="font-sheet text-lg font-bold uppercase leading-tight">
                {action.name}
                <span className="block text-sm font-semibold normal-case text-[var(--accent-text)]">{note}</span>
              </p>
            )}
            {states
              .filter((state) => state.kind === action.grenade)
              .map((state) => (
                <p key={state.kind} className="mt-1.5 text-sm leading-snug text-[var(--dim)]">
                  {UTILITY_GRENADE_TEXT[state.kind]} {state.notice}
                </p>
              ))}
          </li>
        ))}
      </ul>
      {editable && !counted && actions.some(({ action }) => action.id === last?.actionId) && last ? (
        <button
          type="button"
          disabled={board.busy}
          onClick={() => void board.correctAction(op, last)}
          className="mt-1 min-h-11 text-left text-[15px] font-bold text-[var(--accent-text)] underline underline-offset-4 disabled:opacity-40"
        >
          Corregir: quitar {last.name}
        </button>
      ) : null}
    </Section>
  );
}

interface AgentSheetDataProps {
  op: OperativeState;
  template: OperativeTemplate;
  faction?: FactionData;
  board: BoardState;
  editable: boolean;
  onAttack?: (weapon: WeaponProfile) => void;
  onOpenLibrary: () => void;
}

export function AgentSheetData({
  op,
  template,
  faction,
  board,
  editable,
  onAttack,
  onOpenLibrary,
}: AgentSheetDataProps) {
  const stats = getEffectiveStats(template, op);
  const hurt = stats.wounded && !stats.incapacitated;
  const hasRanged = template.weapons.some((w) => w.kind === "ranged");
  const grenades = board.grenadesOf(op);
  const glossary = useMemo(() => {
    const found = new Map<string, { label: string; summary: string }>();
    for (const rule of template.weapons.flatMap((w) => w.rules)) {
      const match = lookupWeaponRule(rule);
      if (match && !found.has(match.entry.key)) {
        found.set(match.entry.key, { label: match.label, summary: match.entry.shortSummary });
      }
    }
    return [...found.values()];
  }, [template.weapons]);

  return (
    <div className="flex flex-col gap-6">
      {template.weapons.length > 0 ? (
        <Section title="Armas">
          {op.activated && op.orderState === "conceal" && hasRanged ? (
            <p className="mb-2 flex items-start gap-2 text-sm leading-snug text-[var(--conceal)]">
              <OrderIcon order="conceal" className="mt-0.5 h-4 w-4" />
              Con orden Oculto solo dispara un arma Silenciosa y no puede cargar.
            </p>
          ) : null}
          <div className="grid gap-2 lg:grid-cols-2">
            {template.weapons.map((weapon) => {
              const grenade = weapon.grenade && grenades.find((state) => state.kind === weapon.grenade);
              return (
                <WeaponCard
                  key={weapon.id}
                  weapon={weapon}
                  hurt={hurt}
                  note={grenade ? grenadeNote(grenade) : undefined}
                  onAttack={onAttack && !stats.incapacitated && !grenade?.blocked ? () => onAttack(weapon) : undefined}
                />
              );
            })}
          </div>
        </Section>
      ) : (
        <p className="text-base text-[var(--dim)]">Este agente no lleva armas.</p>
      )}

      {board.room.mode === "complete" ? (
        <ActionPoints op={op} template={template} board={board} editable={editable} />
      ) : null}

      <UtilityGrenades op={op} template={template} board={board} editable={editable} />

      {template.rules.length > 0 ? (
        <Section title="Reglas especiales">
          <dl className="flex flex-col gap-3">
            {template.rules.map((rule) => (
              <div key={rule.name}>
                <dt className="font-sheet flex items-baseline justify-between gap-3 text-lg font-bold uppercase leading-tight text-[var(--accent-text)]">
                  {rule.name}
                  {rule.apCost !== undefined ? (
                    <span className="shrink-0 text-base text-[var(--amber)]">{rule.apCost} PA</span>
                  ) : null}
                </dt>
                <dd className="mt-0.5 text-[15px] leading-relaxed">{rule.description}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}

      <div className="board-sheet-body border-b border-[var(--border-subtle)]">
        {glossary.length > 0 ? (
          <Fold title="Qué significan sus reglas de armas">
            <dl className="flex flex-col gap-2 text-[15px] leading-snug">
              {glossary.map(({ label, summary }) => (
                <div key={label}>
                  <dt className="font-bold">{label}</dt>
                  <dd className="text-[var(--dim)]">{summary}</dd>
                </div>
              ))}
            </dl>
          </Fold>
        ) : null}
        {faction && faction.ploys.length > 0 ? (
          <Fold title={`Ardides de ${faction.name}`}>
            <PloyList ploys={faction.ploys} board={board} readOnly={!editable} />
          </Fold>
        ) : null}
        <Fold title="Palabras clave y peana">
          <p className="text-[15px] leading-relaxed text-[var(--dim)]">
            {template.keywords.join(", ")}. Peana de {baseLabel(template)}.
          </p>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="mt-1 text-[15px] font-bold text-[var(--accent-text)] underline underline-offset-4"
          >
            Ver la facción en la biblioteca
          </button>
        </Fold>
      </div>
    </div>
  );
}
