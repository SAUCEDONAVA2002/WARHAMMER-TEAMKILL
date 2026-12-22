import { Check, Crown, Repeat2 } from "lucide-react";
import type { FactionData, PlayerRecord } from "../../types/game";
import { isRealPhoto, leadPortrait } from "./entryData";
import { FitText, Portrait, TeamDie, WaitingDots } from "./pieces";

interface PlayerSlotProps {
  player: PlayerRecord;
  faction?: FactionData;
  isMe: boolean;
  agentCount: number;
  squadNumber: number | null;
  compact: boolean;
  onChangeFaction?: () => void;
}

export function PlayerSlot({ player, faction, isMe, agentCount, squadNumber, compact, onChangeFaction }: PlayerSlotProps) {
  const hasPhoto = isRealPhoto(player.avatarUrl);
  const factionName = `${faction?.name ?? player.factionId}${squadNumber ? ` ${squadNumber}` : ""}`;
  return (
    <li
      data-ready={player.ready}
      data-compact={compact}
      data-player={player.id}
      className="en-slot en-arrive hud-cut-sm"
      style={{ ["--team" as string]: player.colorHex, ["--i" as string]: player.teamSlot - 1 }}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" className="en-slot-wave">
        <polygon points="30,2 70,2 98,30 98,70 70,98 30,98 2,70 2,30" />
      </svg>
      <span aria-hidden="true" className="en-slot-cut" />
      <div className="en-slot-head">
        <span className="flex items-center gap-1.5 pl-3 text-sm font-bold">
          {compact ? <TeamDie colorHex={player.colorHex} size={22} /> : null}
          {isMe ? "Tú" : `Jugador ${player.teamSlot}`}
          {player.isHost ? (
            <>
              <Crown aria-hidden="true" className="h-4 w-4 text-[var(--amber)]" />
              <span className="sr-only">Anfitrión</span>
            </>
          ) : null}
        </span>
        {onChangeFaction ? (
          <button
            type="button"
            onClick={onChangeFaction}
            aria-label="Cambiar facción"
            className="hud-press flex h-11 w-11 items-center justify-center"
          >
            <Repeat2 aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <Portrait
        eager
        blend
        src={leadPortrait(faction)}
        photo={hasPhoto ? player.avatarUrl : ""}
        faction={faction}
        className="en-slot-art"
      />

      <div className="en-slot-info">
        <FitText letters max="1.625rem">{player.displayName}</FitText>
        <p className="mt-1 text-sm font-semibold leading-tight text-[var(--text)]">{factionName}</p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className={compact ? "sr-only" : "flex items-center gap-1 text-sm text-[var(--dim)]"}>
            {compact ? null : <TeamDie colorHex={player.colorHex} size={22} />}
            {agentCount} {agentCount === 1 ? "agente" : "agentes"}
          </span>
          {player.ready ? (
            <span className="en-stamp font-sheet inline-flex items-center gap-1 bg-[var(--life)] px-2 py-1 text-base font-extrabold uppercase leading-none text-[var(--on-life)]">
              <Check aria-hidden="true" className="h-4 w-4" strokeWidth={4} />
              Listo
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text)]">
              Preparando <WaitingDots />
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

export function EmptySlot({ number, optional }: { number: number; optional: boolean }) {
  return (
    <li className="en-empty gap-1.5 px-3 py-4 text-center">
      <span className="font-sheet text-4xl font-extrabold leading-none text-[var(--dim)] tabular-nums">{number}</span>
      <span className="text-sm font-semibold leading-tight text-[var(--dim)]">
        {optional ? "Lugar libre, opcional" : "Esperando rival"}
      </span>
    </li>
  );
}
