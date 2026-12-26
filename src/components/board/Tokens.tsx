import { CircleDot, Dices, Minus, Plus } from "lucide-react";
import { TOKEN_BY_ID, type TokenDef } from "../../data/tokens";
import { canRemoveToken, EXIT_ROLL, tokensOn, type HurtExit } from "../../lib/tokens";
import type { OperativeState, OperativeToken } from "../../types/game";
import { BottomSheet, HudButton, IconButton } from "../hud";
import { isStanding, splitAgentName } from "./boardUtils";
import type { BoardState } from "./useBoardState";

interface Badge {
  key: string;
  label: string;
  short: string;
  harms: boolean;
}

const withCount = (name: string, { levels }: TokenDef, count: number): string => {
  if (levels && count > 0) return `${name} ${levels[count - 1]}`;
  return count > 1 ? `${name} ${count}` : name;
};

function badgesOf(op: OperativeState): Badge[] {
  if (!isStanding(op)) return [];
  const { aplModifier } = op;
  const aplText = `LPA ${aplModifier > 0 ? "+" : ""}${aplModifier}`;
  return [
    ...(op.tokens ?? []).flatMap((token) => {
      const def = TOKEN_BY_ID.get(token.id);
      return def ? [{ key: `${token.id}-${token.playerId}`, label: withCount(def.name, def, token.count), short: withCount(def.badge ?? def.name, def, token.count), harms: def.on !== "friend" }] : [];
    }),
    ...(aplModifier !== 0 ? [{ key: "apl", label: aplText, short: aplText, harms: aplModifier < 0 }] : []),
  ];
}

/** Lo que lleva encima, para leerlo en voz alta. */
export const tokensText = (op: OperativeState): string => badgesOf(op).map(({ label }) => label).join(", ");

const BADGE = "font-sheet flex max-w-full items-center gap-0.5 border bg-[var(--bg)] px-1 py-1 text-[13px] font-bold leading-none";

/** Las fichas sobre el retrato. No se tocan: el retrato abre la ficha del agente, y ahí se cambian. `max`: las que caben. */
export function TokenBadges({ op, max = Infinity, className = "" }: { op: OperativeState; max?: number; className?: string }) {
  const all = badgesOf(op);
  const badges = all.length > max ? all.slice(0, max - 1) : all;
  if (badges.length === 0) return null;
  return (
    <span aria-hidden="true" className={`pointer-events-none flex flex-wrap content-end gap-1 ${className}`}>
      {badges.map(({ key, short, harms }) => (
        <span
          key={key}
          className={`fx-pill-in ${BADGE} ${
            harms ? "border-[var(--danger)] text-[var(--danger-text)]" : "border-[var(--accent)] text-[var(--accent-text)]"
          }`}
        >
          <CircleDot className="h-3 w-3 shrink-0" strokeWidth={3} />
          <span className="truncate">{short}</span>
        </span>
      ))}
      {all.length > badges.length ? <span className={`${BADGE} border-[var(--border)]`}>+{all.length - badges.length}</span> : null}
    </span>
  );
}

function Stepper({ op, def, ownerId, board }: { op: OperativeState; def: TokenDef; ownerId: string; board: BoardState }) {
  const count = tokensOn(op, def.id, ownerId);
  const token = op.tokens?.find((item) => item.id === def.id && item.playerId === ownerId);
  const mine = board.current?.id;
  const canAdd = ownerId === mine && count < (def.max ?? 1);
  const canTake = token !== undefined && mine !== undefined && canRemoveToken(token, op, mine);
  if (!board.canEdit || (!canAdd && !canTake)) return null;
  return (
    <span className="flex shrink-0 gap-1.5">
      {canTake ? (
        <IconButton label={`Quitar ${def.name}`} disabled={board.busy} onClick={() => board.changeToken(op, def, ownerId, -1)}>
          <Minus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        </IconButton>
      ) : null}
      {canAdd ? (
        <IconButton label={`Poner ${def.name}`} disabled={board.busy || (!isStanding(op) && !def.undying)} onClick={() => board.changeToken(op, def, ownerId, 1)}>
          <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        </IconButton>
      ) : null}
    </span>
  );
}

function TokenRow({ op, def, token, ownerId, board }: { op: OperativeState; def: TokenDef; token?: OperativeToken; ownerId: string; board: BoardState }) {
  const owner = board.playersById[ownerId];
  const own = ownerId === board.current?.id;
  return (
    <li className={`flex items-center gap-3 px-3 py-2 ${token ? "bg-[var(--accent-deep)]" : "bg-[var(--surface-2)]"}`}>
      <span className="min-w-0 flex-1">
        <span className="font-sheet block text-lg font-bold leading-tight">
          {withCount(def.name, def, token?.count ?? 0)}
          {own || !owner ? null : <span className="ml-2 text-sm text-[var(--dim)]">de {owner.displayName}</span>}
        </span>
        <span className="block text-sm leading-snug text-[var(--dim)]">{def.text}</span>
      </span>
      <Stepper op={op} def={def} ownerId={ownerId} board={board} />
    </li>
  );
}

/** Todas las fichas que este jugador puede poner o quitar de un agente. */
export function TokenSheet({ op, board, onClose }: { op: OperativeState | null; board: BoardState; onClose: () => void }) {
  const me = board.current?.id ?? "";
  const own = op ? board.tokensFor(op) : [];
  const others = (op?.tokens ?? []).filter(({ id, playerId }) => playerId !== me || !own.some((def) => def.id === id));
  return (
    <BottomSheet open={op !== null} onClose={onClose} title={op ? `Fichas de ${splitAgentName(op.customName).name}` : ""}>
      {op ? (
        <ul className="flex flex-col gap-1.5">
          {others.map((token) => {
            const def = TOKEN_BY_ID.get(token.id);
            return def ? <TokenRow key={`${token.id}-${token.playerId}`} op={op} def={def} token={token} ownerId={token.playerId} board={board} /> : null;
          })}
          {own.map((def) => (
            <TokenRow
              key={def.id}
              op={op}
              def={def}
              token={op.tokens?.find(({ id, playerId }) => id === def.id && playerId === me)}
              ownerId={me}
              board={board}
            />
          ))}
        </ul>
      ) : null}
    </BottomSheet>
  );
}

const EXIT_LABELS: Record<HurtExit, string> = {
  stay: "y dejarla puesta",
  roll: `y 1D6 para apagarla (${EXIT_ROLL}+)`,
  apl: "y apagarla con 1 LPA menos",
};

/** Daño que le hacen al activarse las fichas que lleva. Lo aplica su dueño una vez por ronda. */
export function ActivationHurt({ op, board }: { op: OperativeState; board: BoardState }) {
  if (!board.canEdit || op.playerId !== board.current?.id || !isStanding(op)) return null;
  return board.activationHurtOf(op).flatMap((hurt) => {
    const amount = hurt.roll ? `${hurt.count}D3` : hurt.count;
    const exits: readonly (HurtExit | undefined)[] = hurt.def.hurt?.exits ?? [undefined];
    return exits.map((exit) => (
      <HudButton
        key={`${hurt.token.id}-${hurt.token.playerId}-${exit ?? ""}`}
        tone="danger"
        disabled={board.busy}
        onClick={() => board.applyActivationHurt(op, hurt, exit)}
        icon={hurt.roll ? <Dices aria-hidden="true" className="h-5 w-5 shrink-0" /> : <Minus aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={3} />}
        className="w-full normal-case!"
      >
        Se activa con {hurt.def.name}: {hurt.roll ? "tirar" : "aplicar"} {amount} de daño{exit ? ` ${EXIT_LABELS[exit]}` : ""}
      </HudButton>
    ));
  });
}

export function TokenPanel({ op, board, onEdit }: { op: OperativeState; board: BoardState; onEdit: () => void }) {
  const held = op.tokens ?? [];
  const canPlace = board.canEdit && board.tokensFor(op).some((def) => def.undying || isStanding(op));
  if (!canPlace && held.length === 0) return null;
  return (
    <section aria-label="Fichas" className="flex flex-col gap-1.5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="font-sheet text-lg font-bold uppercase leading-none text-[var(--dim)]">Fichas</h3>
        {canPlace ? (
          <HudButton icon={<Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />} onClick={onEdit}>
            Poner ficha
          </HudButton>
        ) : null}
      </div>
      {held.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {held.map((token) => {
            const def = TOKEN_BY_ID.get(token.id);
            return def ? <TokenRow key={`${token.id}-${token.playerId}`} op={op} def={def} token={token} ownerId={token.playerId} board={board} /> : null;
          })}
        </ul>
      ) : null}
      <ActivationHurt op={op} board={board} />
    </section>
  );
}
