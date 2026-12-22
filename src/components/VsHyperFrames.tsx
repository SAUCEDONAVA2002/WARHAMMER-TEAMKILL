import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowLeft, Dices, LogOut, Play } from "lucide-react";
import type { FactionData, PlayerRecord, TeamFormat } from "../types/game";
import { FORMAT_LABEL, isRealPhoto, leadPortrait } from "./entry/entryData";
import { getActivePlayers } from "./entry/initiativeState";
import { LeaveSheet } from "./entry/LeaveSheet";
import { ActionBar, ErrorNote, FactionEmblem, FitText, Portrait, WaitingDots } from "./entry/pieces";
import { bandStyle, SeamMark, Seams } from "./entry/stage";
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

const CLASH_COLORS = { attacker: "#ff5a00", defender: "#c4323a" } as const;
const SPARKS = 14;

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

function VsMark({ size }: { size: "lg" | "sm" }) {
  return (
    <div
      data-vs-badge
      className={`hud-octagon flex items-center justify-center bg-[var(--amber)] ${size === "lg" ? "h-[88px] w-[88px]" : "h-12 w-12"}`}
    >
      <span
        className={`hud-octagon font-sheet flex items-center justify-center bg-[var(--bg)] font-black italic leading-none text-[var(--text)] ${
          size === "lg" ? "h-[82px] w-[82px] text-5xl" : "h-[42px] w-[42px] text-2xl"
        }`}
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
  onContinue,
}: VsHyperFramesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [leaving, setLeaving] = useState(false);

  const isTeams = teamFormat === "2v2";
  const fighters = clashAgents ? clashFighters(clashAgents) : playerFighters(players, factionsById, isTeams);
  const count = Math.max(2, fighters.length);
  const cast = fighters.map((f) => f.id).join();

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const landscape = window.matchMedia("(orientation: landscape)").matches;
      const bands = gsap.utils.toArray<HTMLElement>("[data-vs-band]");
      const plates = gsap.utils.toArray<HTMLElement>("[data-vs-plate]");
      const impact = 0.36;
      const fromSide = (index: number) => (index % 2 === 0 ? -1 : 1);

      const tl = gsap.timeline();
      timeline.current = tl;
      bands.forEach((band, index) => {
        tl.from(
          band,
          { [landscape ? "yPercent" : "xPercent"]: 105 * fromSide(index), duration: impact, ease: "power3.in" },
          0,
        );
      });
      tl.from("[data-vs-art]", { scale: 1.32, duration: 1.15, ease: "expo.out" }, impact);
      tl.fromTo("[data-vs-flash]", { opacity: 0.9 }, { opacity: 0, duration: 0.3, ease: "power2.out" }, impact);
      tl.fromTo(
        "[data-vs-stage]",
        { x: -9, y: 5 },
        { x: 0, y: 0, duration: 0.42, ease: "elastic.out(1.4, 0.22)" },
        impact,
      );
      tl.from("[data-vs-seams]", { opacity: 0, duration: 0.08 }, impact);
      tl.from("[data-vs-badge]", { scale: 3.2, opacity: 0, rotate: -24, duration: 0.42, ease: "back.out(1.9)" }, impact + 0.06);
      gsap.utils.toArray<HTMLElement>("[data-vs-spark]").forEach((spark, index) => {
        const angle = (index / SPARKS) * Math.PI * 2 + 0.3;
        const reach = 110 + (index % 4) * 42;
        tl.fromTo(
          spark,
          { x: 0, y: 0, scale: 1, opacity: 1 },
          {
            x: Math.cos(angle) * reach,
            y: Math.sin(angle) * reach,
            scale: 0.2,
            opacity: 0,
            duration: 0.55 + (index % 3) * 0.12,
            ease: "power3.out",
          },
          impact + 0.04,
        );
      });
      plates.forEach((plate, index) => {
        tl.from(
          plate,
          { xPercent: 110 * fromSide(index), opacity: 0, duration: 0.42, ease: "expo.out" },
          impact + 0.14 + index * 0.07,
        );
      });
    }, root);

    return () => {
      timeline.current = null;
      ctx.revert();
    };
  }, [cast]);

  const isClash = purpose === "clash";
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
    clash: { label: "Tirar los dados", icon: Dices },
  }[purpose];
  const ActionIcon = action.icon;

  return (
    <section
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}: ${fighters.map((f) => f.name).join(" contra ")}`}
      className="fx-fade fixed inset-0 z-50 flex h-[100dvh] flex-col bg-[var(--bg)] pt-[env(safe-area-inset-top)]"
    >
      <div
        data-vs-stage
        className="en-stage"
        onPointerDown={() => timeline.current?.progress(1)}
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
                  <FactionEmblem faction={fighter.faction} className="en-vs-crest" />
                  <Portrait eager blend src={fighter.portrait} faction={fighter.faction} className="h-full w-full" />
                </div>
                <div data-vs-plate className="en-vs-name">
                  <div className={`en-plate w-full ${nameFirst ? "en-plate-left" : "en-plate-right"}`}>
                    {fighter.tag ? (
                      <p className="mb-0.5 text-[13px] font-bold leading-tight text-[var(--amber)]">{fighter.tag}</p>
                    ) : null}
                    <div className={`flex items-center gap-2.5 ${nameFirst ? "" : "flex-row-reverse"}`}>
                      {fighter.photo ? (
                        <Portrait eager src="" photo={fighter.photo} className="h-11 w-11 shrink-0" />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <h2>
                          <FitText max={count === 2 ? "2.375rem" : "1.75rem"}>{fighter.name}</FitText>
                        </h2>
                        <p className="mt-1 text-[15px] font-semibold leading-tight text-[var(--dim)]">{fighter.detail}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <Seams count={count} />
        {Array.from({ length: count - 1 }, (_, i) => i + 1)
          .filter((index) => !isTeams || isClash || index === Math.ceil(count / 2))
          .map((index) => (
            <SeamMark key={index} index={index} count={count}>
              <VsMark size={count === 2 || isTeams ? "lg" : "sm"} />
            </SeamMark>
          ))}
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10">
          {Array.from({ length: SPARKS }, (_, i) => (
            <span key={i} data-vs-spark className="absolute h-1.5 w-1.5 bg-[var(--amber)] opacity-0" />
          ))}
        </div>
        <div aria-hidden="true" data-vs-flash className="pointer-events-none absolute inset-0 z-10 bg-[var(--text)] opacity-0" />
      </div>

      <ActionBar>
        {errorMessage ? <ErrorNote key={errorMessage}>{errorMessage}</ErrorNote> : null}
        <div className="flex items-stretch gap-2">
          {exit ? (
            <IconButton label="Salir" className="h-auto! w-14! shrink-0" onClick={() => setLeaving(true)}>
              <LogOut aria-hidden="true" className="h-5 w-5 -scale-x-100" />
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
              onClick={onContinue}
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
