import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Dices, LogOut, Play } from "lucide-react";
import versusVoice from "../assets/audio/versus.mp3";
import { loadClip, playClip } from "../lib/sound";
import type { FactionData, PlayerRecord, TeamFormat } from "../types/game";
import { FORMAT_LABEL, isRealPhoto, leadPortrait } from "./entry/entryData";
import { getActivePlayers } from "./entry/initiativeState";
import { LeaveSheet } from "./entry/LeaveSheet";
import { ActionBar, ErrorNote, FactionEmblem, FitText, Portrait, WaitingDots } from "./entry/pieces";
import { bandStyle, SeamMark, Seams } from "./entry/stage";
import { prefersStillness } from "./entry/stageFx";
import { createVsShow, type VsShow } from "./entry/vsShow";
import { HudButton, IconButton } from "./hud";

export interface ClashAgentsInfo {
  attackerName: string;
  attackerPortrait: string;
  defenderName: string;
  defenderPortrait: string;
  weaponName: string;
}

interface VsExit {
  code: string;
  onLeave: () => void;
  onBackToRoom?: () => void;
}

export interface VsHyperFramesProps {
  players: PlayerRecord[];
  factionsById: Readonly<Record<string, FactionData>>;
  teamFormat: TeamFormat;
  purpose: "start" | "preview" | "clash";
  canContinue: boolean;
  busy?: boolean;
  errorMessage?: string | null;
  clashAgents?: ClashAgentsInfo | null;
  exit?: VsExit;
  /** Abre las franjas y deja pasar los toques a la pantalla siguiente. */
  closing?: boolean;
  /** Cierra sin seguir adelante. */
  onBack?: () => void;
  onContinue: () => void;
}

interface Fighter {
  id: string;
  name: string;
  detail: string;
  colorHex: string;
  portrait: string;
  photo?: string;
  faction?: FactionData;
  tag?: string;
}

const CLASH_COLORS = { attacker: "var(--accent)", defender: "var(--danger)" } as const;

function playerFighters(
  players: PlayerRecord[],
  factionsById: VsHyperFramesProps["factionsById"],
  isTeams: boolean,
): Fighter[] {
  return getActivePlayers(players).map((player) => {
    const faction = factionsById[player.factionId];
    const group = player.teamGroup ?? (player.teamSlot <= 2 ? "A" : "B");
    return {
      id: player.id,
      name: player.displayName,
      detail: faction?.name ?? player.factionId,
      colorHex: player.colorHex,
      portrait: leadPortrait(faction),
      photo: isRealPhoto(player.avatarUrl) ? player.avatarUrl : undefined,
      faction,
      tag: isTeams ? `Equipo ${group}` : undefined,
    };
  });
}

function clashFighters(clash: ClashAgentsInfo): Fighter[] {
  return [
    {
      id: "attacker",
      name: clash.attackerName,
      detail: clash.weaponName,
      colorHex: CLASH_COLORS.attacker,
      portrait: clash.attackerPortrait,
      tag: "Ataca",
    },
    {
      id: "defender",
      name: clash.defenderName,
      detail: "Recibe el ataque",
      colorHex: CLASH_COLORS.defender,
      portrait: clash.defenderPortrait,
      tag: "Defiende",
    },
  ];
}

const MARK_SIZE = {
  lg: { frame: "h-[88px] w-[88px]", core: "h-[82px] w-[82px] text-5xl" },
  md: { frame: "h-[62px] w-[62px]", core: "h-[56px] w-[56px] text-[2rem]" },
  sm: { frame: "h-12 w-12", core: "h-[42px] w-[42px] text-2xl" },
} as const;

function VsMark({ size, seam }: { size: keyof typeof MARK_SIZE; seam: number }) {
  return (
    <div
      data-vs-badge
      data-seam={seam}
      className={`hud-octagon flex items-center justify-center bg-[var(--amber)] ${MARK_SIZE[size].frame}`}
    >
      <span
        className={`hud-octagon font-sheet flex items-center justify-center bg-[var(--bg)] font-black italic leading-none text-[var(--text)] ${MARK_SIZE[size].core}`}
      >
        VS
      </span>
    </div>
  );
}

export function VsHyperFrames({
  players,
  factionsById,
  teamFormat,
  purpose,
  canContinue,
  busy = false,
  errorMessage = null,
  clashAgents = null,
  exit,
  closing = false,
  onBack,
  onContinue,
}: VsHyperFramesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const show = useRef<VsShow | null>(null);
  const [leaving, setLeaving] = useState(false);

  const isTeams = teamFormat === "2v2";
  const fighters = clashAgents ? clashFighters(clashAgents) : playerFighters(players, factionsById, isTeams);
  const count = Math.max(2, fighters.length);
  const cast = fighters.map((f) => f.id).join();

  const isClash = purpose === "clash";
  const oneBadge = isTeams && !isClash;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const announce = () => void playClip(versusVoice);
    if (prefersStillness()) {
      announce();
      return;
    }
    void loadClip(versusVoice)?.catch(() => undefined);
    const current = createVsShow(root, canvas, { count, isTeams: oneBadge, onStamp: announce });
    show.current = current;
    return () => {
      show.current = null;
      current.dispose();
    };
  }, [cast, count, oneBadge]);

  useLayoutEffect(() => {
    if (closing) show.current?.open();
  }, [closing]);

  const title = isClash
    ? "Choque"
    : isTeams
      ? FORMAT_LABEL["2v2"]
      : fighters.length > 2
        ? `${fighters.length} comandos`
        : "Duelo";
  const action = {
    start: { label: busy ? "Desplegando" : "Comenzar batalla", icon: Play },
    preview: { label: "Volver a la partida", icon: ArrowLeft },
    clash: { label: "Ir a la tirada", icon: Dices },
  }[purpose];
  const ActionIcon = action.icon;

  return (
    <section
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      inert={closing}
      aria-label={`${title}: ${fighters.map((f) => f.name).join(" contra ")}`}
      className={`fixed inset-0 z-50 flex h-[100dvh] flex-col overflow-hidden pt-[env(safe-area-inset-top)] ${closing ? "pointer-events-none" : "bg-[var(--bg)]"}`}
    >
      <div
        data-vs-stage
        className={`en-stage ${closing ? "bg-transparent!" : ""}`}
        onPointerDown={() => show.current?.skip()}
      >
        {fighters.map((fighter, index) => {
          const nameFirst = index % 2 === 0;
          return (
            <div
              key={fighter.id}
              data-vs-band
              data-count={count}
              data-side={nameFirst ? "a" : "b"}
              className="en-band en-vs"
              style={bandStyle(index, count, fighter.colorHex)}
            >
              <div className="en-band-tint" />
              <div className="en-vs-half">
                <div data-vs-art className="en-vs-art">
                  <span data-vs-crest className="en-vs-crest">
                    <FactionEmblem faction={fighter.faction} className="h-full w-full text-[var(--text)]!" />
                  </span>
                  <div data-vs-breath className="en-vs-breath">
                    <Portrait eager blend src={fighter.portrait} faction={fighter.faction} className="h-full w-full" />
                  </div>
                </div>
                <div data-vs-plate className="en-vs-name">
                  <div className={`en-plate w-full ${nameFirst ? "en-plate-left" : "en-plate-right"}`}>
                    {fighter.tag ? (
                      <p data-vs-line className="mb-0.5 text-[13px] font-bold leading-tight text-[var(--amber)]">{fighter.tag}</p>
                    ) : null}
                    <div className={`flex items-center gap-2.5 ${nameFirst ? "" : "flex-row-reverse"}`}>
                      {fighter.photo ? (
                        <Portrait eager src="" photo={fighter.photo} className="h-11 w-11 shrink-0" />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <h2>
                          <FitText letters max={count === 2 ? "2.375rem" : "1.75rem"}>{fighter.name}</FitText>
                        </h2>
                        <p data-vs-line className="mt-1 text-[15px] font-semibold leading-tight text-[var(--dim)]">{fighter.detail}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div aria-hidden="true" data-vs-flash className="pointer-events-none absolute inset-0 bg-[var(--text)] opacity-0" />
            </div>
          );
        })}
        <Seams count={count} />
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        {Array.from({ length: count - 1 }, (_, i) => i + 1)
          .filter((index) => !oneBadge || index === Math.ceil(count / 2))
          .map((index) => (
            <SeamMark key={index} index={index} count={count}>
              <VsMark size={count === 2 ? "lg" : oneBadge ? "md" : "sm"} seam={index - 1} />
            </SeamMark>
          ))}
      </div>

      <ActionBar>
        {errorMessage ? <ErrorNote key={errorMessage}>{errorMessage}</ErrorNote> : null}
        <div className="flex items-stretch gap-2">
          {exit ? (
            <IconButton label="Salir" className="h-auto! w-14! shrink-0" onClick={() => setLeaving(true)}>
              <LogOut aria-hidden="true" className="h-5 w-5 -scale-x-100" />
            </IconButton>
          ) : null}
          {onBack ? (
            <IconButton label="Volver sin tirar" className="h-auto! w-14! shrink-0" onClick={onBack}>
              <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          ) : null}
          {canContinue ? (
            <HudButton
              autoFocus
              tone="primary"
              size="lg"
              disabled={busy}
              className="en-cta min-w-0 flex-1"
              icon={<ActionIcon aria-hidden="true" className="h-5 w-5" />}
              onClick={() => {
                show.current?.charge();
                onContinue();
              }}
            >
              {action.label}
            </HudButton>
          ) : (
            <p role="status" className="flex min-h-[56px] flex-1 items-center justify-center gap-2 text-[15px] font-semibold">
              Esperando a que comience la batalla <WaitingDots />
            </p>
          )}
        </div>
      </ActionBar>

      {exit ? (
        <LeaveSheet
          open={leaving}
          code={exit.code}
          onClose={() => setLeaving(false)}
          onLeave={exit.onLeave}
          onBackToRoom={exit.onBackToRoom}
        />
      ) : null}
    </section>
  );
}
