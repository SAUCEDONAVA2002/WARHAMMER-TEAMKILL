import { useLayoutEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { History, LogOut, RefreshCw } from "lucide-react";
import type { FactionData, OperativeState, PlayerRecord } from "../../types/game";
import { HudButton } from "../hud";
import { isStanding, MAX_VP_TOTAL, prefersReducedMotion, resolvePortrait, squadHealth, teamOf } from "./boardUtils";
import { FitText } from "./FitText";
import { PlayerMark } from "./PlayerMark";
import { Portrait } from "./Portrait";
import type { BoardState } from "./useBoardState";

const scoreOf = (p: PlayerRecord) => Math.min(MAX_VP_TOTAL, p.victoryPoints);

interface Verdict {
  headline: string;
  winners: PlayerRecord[];
}

function resolveVerdict(board: BoardState): Verdict {
  const { activePlayers, room, current } = board;
  if (room.teamFormat === "2v2" && activePlayers.length > 2) {
    const [a, b] = (["A", "B"] as const).map((team) => {
      const members = activePlayers.filter((p) => teamOf(p) === team);
      return { team, members, total: members.reduce((sum, p) => sum + scoreOf(p), 0) };
    });
    if (!a || !b || a.total === b.total) return { headline: `Empate a ${a?.total ?? 0} PV`, winners: [] };
    const best = a.total > b.total ? a : b;
    const mine = best.members.some((p) => p.id === current?.id);
    return {
      headline: mine ? "Tu equipo gana" : `Gana ${best.members.map((p) => p.displayName).join(" y ")}`,
      winners: best.members,
    };
  }
  const [first, second] = [...activePlayers].sort((x, y) => scoreOf(y) - scoreOf(x));
  if (!first) return { headline: "Partida terminada", winners: [] };
  if (second && scoreOf(second) === scoreOf(first)) {
    return { headline: `Empate a ${scoreOf(first)} PV`, winners: [] };
  }
  return { headline: first.id === current?.id ? "Has ganado" : `Gana ${first.displayName}`, winners: [first] };
}

/** Los que siguen en pie, con quien sufrió menos daño en el centro. */
function podiumOf(board: BoardState, winners: PlayerRecord[]): OperativeState[] {
  const pool = (winners.length > 0 ? winners : board.activePlayers).flatMap((p) => board.opsOf(p.id));
  const ranked = [...pool].sort(
    (x, y) => Number(isStanding(y)) - Number(isStanding(x)) || x.damage / x.maxWounds - y.damage / y.maxWounds,
  );
  const [center, left, right] = ranked;
  return [left, center, right].filter((op): op is OperativeState => op !== undefined);
}

interface EndScreenProps {
  board: BoardState;
  factionsById: Record<string, FactionData>;
  onHide: () => void;
  onOpenHistory: () => void;
  onLeave: () => void;
}

export function EndScreen({ board, factionsById, onHide, onOpenHistory, onLeave }: EndScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { headline, winners } = resolveVerdict(board);
  const podium = podiumOf(board, winners);
  const standings = [...board.activePlayers].sort((x, y) => scoreOf(y) - scoreOf(x));
  const tone = winners[0]?.colorHex ?? "var(--accent)";

  useLayoutEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from("[data-end=rays]", { opacity: 0, scale: 0.4, duration: 0.7 })
        .from("[data-end=agent]", { yPercent: 60, opacity: 0, scale: 0.8, duration: 0.55, stagger: { each: 0.09, from: "center" }, ease: "back.out(1.5)" }, 0.1)
        .from("[data-end=title]", { scale: 2.4, opacity: 0, duration: 0.4, ease: "power4.in" }, 0.35)
        .fromTo("[data-end=shake]", { x: -9 }, { x: 0, duration: 0.45, ease: "elastic.out(1.4, 0.25)" }, 0.75)
        .from("[data-end=row]", { x: -40, opacity: 0, duration: 0.35, stagger: 0.08 }, 0.8);
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((node) => {
        const target = { value: 0 };
        gsap.to(target, {
          value: Number(node.dataset.count),
          duration: 0.8,
          delay: 0.95,
          ease: "power1.out",
          onUpdate: () => {
            node.textContent = String(Math.round(target.value));
          },
        });
      });
      gsap.to("[data-end=rays]", { rotate: 360, duration: 60, repeat: -1, ease: "none" });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fin-titulo"
      className="fixed inset-0 z-40 overflow-y-auto overflow-x-hidden overscroll-contain bg-[var(--bg)]"
    >
      <div data-end="shake" className="pb-safe mx-auto flex min-h-full w-full max-w-xl flex-col px-4 [@media(max-height:500px)]:max-w-5xl [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:items-center [@media(max-height:500px)]:gap-6">
        <header className="relative flex flex-col items-center pt-[max(16px,env(safe-area-inset-top))]">
          <span
            aria-hidden="true"
            data-end="rays"
            className="rays absolute left-1/2 top-[40%] h-[130vmin] w-[130vmin] opacity-45"
            style={{ "--rays": tone, translate: "-50% -50%" } as CSSProperties}
          />
          <div aria-hidden="true" className="relative flex h-[clamp(150px,32dvh,340px)] w-full max-w-md items-end justify-center gap-2">
            {podium.map((op) => {
              const isCenter = op === podium[podium.length === 3 ? 1 : 0];
              return (
                <span
                  key={op.id}
                  data-end="agent"
                  className={`hud-cut p-[2px] ${isCenter ? "h-full w-[40%]" : "h-[72%] w-[27%]"}`}
                  style={{ backgroundColor: isCenter ? "var(--amber)" : tone }}
                >
                  <Portrait src={resolvePortrait(op, board.templateOf(op))} eager className="hud-cut h-full w-full" />
                </span>
              );
            })}
          </div>
          <h2 id="fin-titulo" ref={titleRef} tabIndex={-1} className="relative mt-3 w-full text-center outline-none">
            <span data-end="title" className="block">
              <FitText text={headline} max={58} min={26} className="font-black uppercase italic" />
            </span>
          </h2>
          <p className="relative mt-1 text-[15px] text-[var(--dim)]">
            Terminó en la ronda {board.room.round}
          </p>
        </header>

        <div className="mt-4 flex flex-1 flex-col gap-4 pb-4">
          <ol className="flex flex-col gap-1.5">
            {standings.map((p) => {
              const health = squadHealth(board.opsOf(p.id));
              const won = winners.includes(p);
              return (
                <li
                  key={p.id}
                  data-end="row"
                  className={`hud-cut flex items-center gap-3 py-2.5 pl-3 pr-4 ${won ? "bg-[var(--surface-2)]" : "bg-[var(--surface)]"}`}
                >
                  <PlayerMark player={p} faction={factionsById[p.factionId]} className="h-11 w-10" />
                  <span className="min-w-0 flex-1">
                    <span className="font-sheet block break-words text-xl font-bold uppercase leading-tight">
                      {p.displayName}
                      {p.id === board.current?.id ? <span className="text-[var(--accent-text)]"> (tú)</span> : null}
                    </span>
                    <span className="block text-sm leading-tight text-[var(--dim)]">
                      {health.standing} de {health.total} agentes en pie
                    </span>
                  </span>
                  <span className={`font-sheet text-5xl font-bold leading-none tabular-nums ${won ? "text-[var(--amber)]" : ""}`}>
                    <span data-count={scoreOf(p)}>{scoreOf(p)}</span>
                    <span className="ml-1 text-base text-[var(--dim)]">PV</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-auto flex flex-col gap-2">
            {board.isSpectator ? null : (
              <HudButton
                tone="primary"
                size="lg"
                disabled={board.busy}
                onClick={() => void board.rematch(false)}
                icon={<RefreshCw aria-hidden="true" className="h-6 w-6" />}
              >
                Jugar la revancha
              </HudButton>
            )}
            <div className="grid grid-cols-2 gap-2">
              {board.isSpectator ? null : (
                <HudButton disabled={board.busy} onClick={() => void board.rematch(true)}>Revancha sin VS</HudButton>
              )}
              <HudButton onClick={onHide} className={board.isSpectator ? "col-span-2" : ""}>Ver el tablero</HudButton>
              <HudButton onClick={onOpenHistory} icon={<History aria-hidden="true" className="h-5 w-5" />}>Historial</HudButton>
              <HudButton tone="danger" onClick={onLeave} icon={<LogOut aria-hidden="true" className="h-5 w-5" />}>Salir</HudButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
