import type { ReactNode } from "react";
import type { OperativeOrder, OperativeState } from "../../types/game";
import { BottomSheet, ORDER_LABEL, OrderIcon } from "../hud";
import { splitAgentName } from "./boardUtils";

const ORDER_EFFECT: Record<OperativeOrder, string> = {
  engage: "Puede disparar, cargar y reaccionar. El rival puede dispararle si lo ve.",
  conceal: "En cobertura no es objetivo. Solo dispara con armas Silenciosas; no carga ni reacciona.",
};
const ORDERS: OperativeOrder[] = ["engage", "conceal"];

interface OrderSheetProps {
  op: OperativeState | null;
  onClose: () => void;
  onPick: (op: OperativeState, order: OperativeOrder) => void;
  children?: ReactNode;
}

export function OrderSheet({ op, onClose, onPick, children }: OrderSheetProps) {
  return (
    <BottomSheet
      open={op !== null}
      onClose={onClose}
      title={op ? `${splitAgentName(op.customName).name}: ¿con qué orden?` : ""}
    >
      {children}
      <div className="grid grid-cols-2 gap-2.5 pb-1">
        {ORDERS.map((order) => {
          const current = op?.orderState === order;
          return (
            <button
              key={order}
              type="button"
              aria-label={`Ya jugué con orden ${ORDER_LABEL[order]}. ${ORDER_EFFECT[order]}`}
              onClick={() => op && onPick(op, order)}
              className={`hud-cut hud-press flex min-h-[176px] flex-col items-center gap-2 px-3 pb-4 pt-5 text-center ${
                order === "engage"
                  ? "fx-left bg-[var(--accent-deep)] text-[var(--accent-text)]"
                  : "fx-right bg-[color-mix(in_srgb,var(--conceal)_14%,var(--surface))] text-[var(--conceal)]"
              }`}
            >
              <OrderIcon order={order} className="h-14 w-14" />
              <span className="font-sheet text-2xl font-bold uppercase leading-none">{ORDER_LABEL[order]}</span>
              <span className="text-sm leading-snug text-[var(--text)]">{ORDER_EFFECT[order]}</span>
              {current ? <span className="mt-auto text-xs font-bold text-[var(--dim)]">La que tiene ahora</span> : null}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
