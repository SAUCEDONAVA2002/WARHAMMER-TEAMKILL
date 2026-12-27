import { useMemo, useState, type CSSProperties } from "react";
import { Trophy } from "lucide-react";
import { HISTORY_HOURS } from "../../lib/matchHistory";
import type { FactionData, MatchHistoryRecord } from "../../types/game";
import { HudChip } from "../hud";
import { formatDate } from "./dates";
import { Figure } from "./Figure";
import { getLeadMiniature } from "./miniatures";

interface RivalryRow {
  key: string;
  label: string;
  wins: number;
  losses: number;
  matches: number;
  totalVp: number;
}

type Player = MatchHistoryRecord["playersSummary"][number];

function rank(
  matches: MatchHistoryRecord[],
  keyOf: (player: Player) => string,
  labelOf: (player: Player) => string,
  won: (player: Player, match: MatchHistoryRecord) => boolean,
): RivalryRow[] {
  const rows = new Map<string, RivalryRow>();
  for (const match of matches) {
    for (const player of match.playersSummary) {
      const key = keyOf(player);
      const row = rows.get(key) ?? { key, label: labelOf(player), wins: 0, losses: 0, matches: 0, totalVp: 0 };
      row.matches += 1;
      row.totalVp += player.vp;
      if (won(player, match)) row.wins += 1;
      else row.losses += 1;
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.wins - a.wins || b.totalVp - a.totalVp || a.label.localeCompare(b.label, "es"),
  );
}

const FORMAT_LABEL: Record<MatchHistoryRecord["teamFormat"], string> = {
  duel: "1 vs 1",
  ffa: "Todos contra todos",
  "2v2": "2 vs 2",
};

interface MatchListProps {
  matches: MatchHistoryRecord[];
  factionsById: Record<string, FactionData>;
}

function Rivalry({ matches, factionsById }: MatchListProps) {
  const [scope, setScope] = useState<"players" | "factions">("players");
  const factionName = (id: string) => factionsById[id]?.name ?? id;

  const players = useMemo(
    () =>
      rank(
        matches,
        (p) => p.displayName.trim().toLowerCase(),
        (p) => p.displayName,
        (p, match) => p.displayName === match.winnerName,
      ),
    [matches],
  );
  const factions = useMemo(
    () =>
      rank(
        matches,
        (p) => p.factionId,
        (p) => factionsById[p.factionId]?.name ?? p.factionId,
        (p, match) => p.displayName === match.winnerName && p.factionId === match.winnerFactionId,
      ),
    [matches, factionsById],
  );
  const rows = scope === "players" ? players : factions;

  return (
    <section className="hud-panel p-3">
      <h3 className="text-xl font-bold uppercase">Rivalidad</h3>
      <div role="group" aria-label="Agrupar rivalidad por" className="mt-2 flex gap-2">
        <HudChip selected={scope === "players"} onClick={() => setScope("players")}>
          Jugadores
        </HudChip>
        <HudChip selected={scope === "factions"} onClick={() => setScope("factions")}>
          Facciones
        </HudChip>
      </div>
      <ol key={scope} className="mt-3 space-y-3">
        {rows.map((row, index) => {
          const rate = row.matches > 0 ? row.wins / row.matches : 0;
          return (
            <li key={row.key} className="fx-rise" style={{ "--i": index } as CSSProperties}>
              <div className="flex items-baseline gap-2">
                <span className="font-sheet w-5 shrink-0 text-lg font-bold tabular-nums text-[var(--accent-text)]">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 font-bold leading-snug">
                  {scope === "factions" ? factionName(row.key) : row.label}
                </span>
                <span className="font-sheet shrink-0 text-2xl font-bold leading-none tabular-nums text-[var(--amber)]">
                  {row.totalVp} <span className="text-sm text-[var(--dim)]">PV</span>
                </span>
              </div>
              <div className="ml-7 mt-1">
                <div aria-hidden="true" className="lib-bar h-2">
                  <span className="bg-[var(--life)]" style={{ transform: `scaleX(${rate})` }} />
                </div>
                <p className="mt-1 text-xs tabular-nums text-[var(--dim)]">
                  <span className="font-bold text-[var(--life)]">
                    {row.wins} {row.wins === 1 ? "victoria" : "victorias"}
                  </span>
                  {" · "}
                  <span className="font-bold text-[var(--danger-text)]">
                    {row.losses} {row.losses === 1 ? "derrota" : "derrotas"}
                  </span>
                  {" · "}
                  {Math.round(rate * 100)}%
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function MatchCard({ match, factionsById, index }: { match: MatchHistoryRecord; factionsById: Record<string, FactionData>; index: number }) {
  const factionName = (id: string) => factionsById[id]?.name ?? id;
  const winner = factionsById[match.winnerFactionId];
  const topVp = Math.max(1, ...match.playersSummary.map((p) => p.vp));

  return (
    <li className="fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
      <article className="hud-panel p-3">
        <header className="flex items-start gap-3">
          <span className="relative block h-20 w-[3.75rem] shrink-0 shadow-[0_0_0_1px_var(--amber)]">
            <Figure src={winner ? getLeadMiniature(winner) : null} emblem={winner?.iconSvg} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="lib-stamp flex w-fit items-center gap-1 text-xs font-bold uppercase text-[var(--amber)]">
              <Trophy aria-hidden="true" className="h-3.5 w-3.5" />
              Ganador
            </p>
            <h4 className="text-xl font-extrabold uppercase leading-tight">{match.winnerName}</h4>
            <p className="text-xs text-[var(--dim)]">{factionName(match.winnerFactionId)}</p>
            <time dateTime={match.finishedAt} className="text-xs tabular-nums text-[var(--dim)]">
              {formatDate(match.finishedAt)}
            </time>
          </div>
        </header>

        <ul className="mt-2.5 space-y-2">
          {match.playersSummary.map((player, position) => (
            <li key={`${match.id}-${position}`} className="bg-[var(--bg)] px-2.5 py-2">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold leading-snug">{player.displayName}</p>
                  <p className="text-xs leading-snug text-[var(--dim)]">
                    {factionName(player.factionId)} · {player.eliminatedCount}{" "}
                    {player.eliminatedCount === 1 ? "baja" : "bajas"}
                  </p>
                </div>
                <p className="font-sheet shrink-0 text-3xl font-bold leading-none tabular-nums">
                  {player.vp} <span className="text-sm text-[var(--dim)]">PV</span>
                </p>
              </div>
              <div aria-hidden="true" className="lib-bar mt-1.5 h-1.5">
                <span
                  style={{
                    transform: `scaleX(${player.vp / topVp})`,
                    backgroundColor: player.colorHex || "var(--accent)",
                  }}
                />
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-2 text-xs uppercase tracking-wide text-[var(--dim)]">
          Sala {match.roomCode} · {match.roundsPlayed} {match.roundsPlayed === 1 ? "ronda" : "rondas"} ·{" "}
          {FORMAT_LABEL[match.teamFormat]} · {match.mode === "complete" ? "Completo" : "Simplificado"}
        </p>
      </article>
    </li>
  );
}

export function MatchList({ matches, factionsById }: MatchListProps) {
  return (
    <div className="space-y-4">
      <Rivalry matches={matches} factionsById={factionsById} />
      <section>
        <h3 className="text-xl font-bold uppercase">
          Partidas recientes <span className="tabular-nums text-[var(--accent-text)]">{matches.length}</span>
        </h3>
        <p className="mb-2 text-sm text-[var(--dim)]">Se muestran las de las últimas {HISTORY_HOURS} horas.</p>
        <ul className="space-y-2.5">
          {matches.map((match, index) => (
            <MatchCard key={match.id} match={match} factionsById={factionsById} index={index} />
          ))}
        </ul>
      </section>
    </div>
  );
}
