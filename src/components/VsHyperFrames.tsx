import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { Crosshair, Play, Shield, Swords, Users } from "lucide-react";
import type { FactionData, PlayerRecord, TeamFormat } from "../types/game";

export interface ClashAgentsInfo {
  attackerName: string;
  attackerPortrait: string;
  defenderName: string;
  defenderPortrait: string;
  weaponName: string;
}

export interface VsHyperFramesProps {
  players: PlayerRecord[];
  factionsById: Record<string, FactionData>;
  teamFormat: TeamFormat;
  onContinue: () => void;
  isHost: boolean;
  clashAgents?: ClashAgentsInfo | null;
}

function isRealPhoto(url: string | undefined | null): url is string {
  return Boolean(url) && !String(url).startsWith("data:image/svg+xml");
}

function leadMiniature(faction?: FactionData): string | null {
  const clean = faction?.heroImages.find((src) => !src.includes("/factions/"));
  return clean ?? null;
}

function FactionIcon({ svg, label }: { svg?: string; label: string }) {
  if (!svg) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-[var(--accent-text)]"
      >
        <Shield className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] p-1 text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

interface FighterCardProps {
  player: PlayerRecord;
  faction?: FactionData;
  align?: "left" | "right" | "center";
  compact?: boolean;
  dataSlot: string;
}

function FighterCard({ player, faction, align = "left", compact = false, dataSlot }: FighterCardProps) {
  const heroImage = leadMiniature(faction);
  const photo = isRealPhoto(player.avatarUrl) ? player.avatarUrl : null;
  const color = player.colorHex || faction?.accentColor || "#c93a08";

  return (
    <article
      data-vs-card={dataSlot}
      className={`clip-corner relative flex overflow-hidden border border-[var(--border)] bg-[var(--surface)] ${
        compact ? "min-h-[156px] p-3.5" : "min-h-[210px] p-4 sm:min-h-[260px] sm:p-6"
      }`}
      style={{
        boxShadow: `inset 0 0 0 1px rgba(255,250,242,0.06), 0 12px 32px rgba(0,0,0,0.65)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `linear-gradient(${align === "right" ? "235deg" : "125deg"}, ${color} 0%, transparent 62%)`,
        }}
      />

      {heroImage ? (
        <img
          src={heroImage}
          alt={`Figurita de ${faction?.name ?? "la facción"}`}
          className={`pointer-events-none absolute bottom-0 h-[92%] max-w-[52%] object-contain object-bottom ${
            align === "right" ? "left-1" : "right-1"
          }`}
        />
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1.5"
        style={{ backgroundColor: color }}
      />

      <div
        className={`relative z-10 flex w-full flex-col justify-between gap-3 ${
          align === "right" ? "items-end text-right" : align === "center" ? "items-center text-center" : "items-start text-left"
        }`}
      >
        <div
          className={`flex items-center gap-3 ${
            align === "right" ? "flex-row-reverse" : align === "center" ? "flex-col" : "flex-row"
          }`}
        >
          <div
            className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md border-2 bg-[var(--bg)] sm:h-16 sm:w-16"
            style={{ borderColor: color }}
          >
            {photo ? (
              <img
                src={photo}
                alt={player.displayName}
                className="h-full w-full object-cover"
              />
            ) : heroImage ? (
              <img
                src={heroImage}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <Shield className="h-6 w-6 text-[var(--accent-text)]" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {player.teamGroup ? (
                <span
                  className="rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[var(--text)]"
                  style={{ backgroundColor: "rgba(7,6,6,0.85)", border: `1px solid ${color}` }}
                >
                  Equipo {player.teamGroup}
                </span>
              ) : null}
              <span className="tabular-nums text-xs font-semibold uppercase tracking-widest text-[var(--dim)]">
                Slot {player.teamSlot}
              </span>
            </div>

            <h2 className="font-sheet mt-1 truncate text-2xl font-black uppercase tracking-wide text-[var(--text)] sm:text-3xl">
              {player.displayName}
            </h2>
          </div>
        </div>

        <div
          className={`flex items-center gap-2.5 rounded border border-[var(--border)] bg-[#0c0a09]/90 px-3 py-2 ${
            align === "right" ? "flex-row-reverse" : "flex-row"
          }`}
        >
          <FactionIcon svg={faction?.iconSvg} label={faction?.name ?? player.factionId} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold uppercase tracking-wide text-[var(--text)]">
              {faction?.name ?? player.factionId}
            </p>
            <p className="text-xs text-[var(--dim)]">
              {faction?.allegiance ?? "Comando"}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export function VsHyperFrames({
  players,
  factionsById,
  teamFormat,
  onContinue,
  isHost,
  clashAgents = null,
}: VsHyperFramesProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isSpectator)
        .slice()
        .sort((a, b) => a.teamSlot - b.teamSlot),
    [players]
  );

  const teamA = useMemo(
    () => activePlayers.filter((p) => p.teamGroup === "A" || (p.teamGroup === null && p.teamSlot <= 2)),
    [activePlayers]
  );

  const teamB = useMemo(
    () => activePlayers.filter((p) => p.teamGroup === "B" || (p.teamGroup === null && p.teamSlot > 2)),
    [activePlayers]
  );

  const isClash = Boolean(clashAgents);
  const playerCount = activePlayers.length;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-vs-card]");
      const badge = root.querySelector<HTMLElement>("[data-vs-badge]");
      const slash = root.querySelector<HTMLElement>("[data-vs-slash]");
      const footer = root.querySelector<HTMLElement>("[data-vs-footer]");
      const weaponPill = root.querySelector<HTMLElement>("[data-vs-weapon]");

      if (reducedMotion) {
        gsap.set([...cards, badge, slash, footer, weaponPill].filter(Boolean), {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

      if (slash) {
        tl.fromTo(
          slash,
          { scaleY: 0, opacity: 0 },
          { scaleY: 1, opacity: 1, duration: 0.35 },
          0
        );
      }

      cards.forEach((card, index) => {
        const slot = card.dataset.vsCard ?? "";
        const fromX =
          slot === "left" || slot === "a" || slot === "tl" || slot === "bl"
            ? -80
            : slot === "right" || slot === "b" || slot === "tr" || slot === "br"
              ? 80
              : 0;
        const fromY = slot === "top" || slot === "tl" || slot === "tr" ? -36 : slot === "bottom" || slot === "bl" || slot === "br" ? 36 : 0;

        tl.fromTo(
          card,
          { opacity: 0, x: fromX, y: fromY, scale: 0.94 },
          { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.5 },
          0.08 + index * 0.08
        );
      });

      if (badge) {
        tl.fromTo(
          badge,
          { opacity: 0, scale: 2.2, rotate: -14 },
          { opacity: 1, scale: 1, rotate: 0, duration: 0.45, ease: "back.out(1.7)" },
          0.32
        );
      }

      if (weaponPill) {
        tl.fromTo(
          weaponPill,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.35 },
          0.48
        );
      }

      if (footer) {
        tl.fromTo(
          footer,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.35 },
          0.55
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, [isClash, playerCount, teamFormat, clashAgents?.attackerName, clashAgents?.defenderName]);

  const formatLabel = isClash
    ? "CHOQUE DE COMBATE"
    : teamFormat === "2v2"
      ? "OPERACION 2 VS 2"
      : playerCount === 3
        ? "TRIDENTE TACTICO"
        : playerCount >= 4
          ? "TODOS CONTRA TODOS (4)"
          : "DUELO DE COMANDOS";

  return (
    <section
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={formatLabel}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[var(--bg)] px-4 py-5 sm:px-8 sm:py-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-35"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(201, 58, 8, 0.25), transparent 45%), radial-gradient(circle at 80% 80%, rgba(185, 44, 50, 0.22), transparent 45%)",
        }}
      />

      <div
        data-vs-slash
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[var(--accent)] to-transparent opacity-60 lg:block"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded border border-[var(--accent)] bg-[var(--surface)] text-[var(--accent-text)]">
            {isClash ? <Swords className="h-5 w-5" /> : <Users className="h-5 w-5" />}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent-text)]">
              Kill Team HyperFrames
            </p>
            <h1 className="font-sheet text-xl font-black uppercase tracking-wider text-[var(--text)] sm:text-2xl">
              {formatLabel}
            </h1>
          </div>
        </div>

        <span className="tabular-nums rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
          {isClash ? "Enfrentamiento" : `${playerCount} Jugadores`}
        </span>
      </header>

      <div className="relative z-10 mx-auto my-auto flex w-full max-w-6xl flex-col items-center justify-center py-6">
        {clashAgents ? (
          <div className="relative grid w-full grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-8">
            <article
              data-vs-card="left"
              className="clip-corner relative flex min-h-[240px] flex-col justify-end overflow-hidden border-2 border-[var(--accent)] bg-[var(--surface)] p-5 sm:min-h-[340px]"
            >
              {clashAgents.attackerPortrait ? (
                <img
                  src={clashAgents.attackerPortrait}
                  alt={clashAgents.attackerName}
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-75"
                />
              ) : null}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070606] via-[#070606]/55 to-transparent"
              />
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 rounded bg-[var(--accent)] px-2.5 py-1 text-xs font-black uppercase tracking-widest text-[var(--on-accent)]">
                  <Crosshair className="h-3.5 w-3.5" />
                  Atacante
                </span>
                <h2 className="font-sheet mt-2 text-3xl font-black uppercase tracking-wide text-[var(--text)] sm:text-4xl">
                  {clashAgents.attackerName}
                </h2>
              </div>
            </article>

            <div
              data-vs-badge
              className="z-20 mx-auto -my-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--amber)] bg-[var(--bg)] shadow-[0_0_32px_rgba(201,58,8,0.65)] md:absolute md:left-1/2 md:top-1/2 md:my-0 md:h-24 md:w-24 md:-translate-x-1/2 md:-translate-y-1/2"
            >
              <span className="font-sheet text-3xl font-black italic tracking-tighter text-[var(--amber)] md:text-4xl">
                VS
              </span>
            </div>

            <article
              data-vs-card="right"
              className="clip-corner relative flex min-h-[240px] flex-col justify-end overflow-hidden border-2 border-[var(--danger)] bg-[var(--surface)] p-5 text-right sm:min-h-[340px]"
            >
              {clashAgents.defenderPortrait ? (
                <img
                  src={clashAgents.defenderPortrait}
                  alt={clashAgents.defenderName}
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-75"
                />
              ) : null}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070606] via-[#070606]/55 to-transparent"
              />
              <div className="relative z-10 flex flex-col items-end">
                <span className="inline-flex items-center gap-1.5 rounded bg-[var(--danger)] px-2.5 py-1 text-xs font-black uppercase tracking-widest text-[var(--on-accent)]">
                  <Shield className="h-3.5 w-3.5" />
                  Defensor
                </span>
                <h2 className="font-sheet mt-2 text-3xl font-black uppercase tracking-wide text-[var(--text)] sm:text-4xl">
                  {clashAgents.defenderName}
                </h2>
              </div>
            </article>

            <div
              data-vs-weapon
              className="md:col-span-2 flex justify-center"
            >
              <div className="inline-flex items-center gap-2 rounded border border-[var(--amber)] bg-[#141110]/95 px-4 py-2 text-sm font-bold uppercase tracking-wider text-[var(--text)]">
                <Swords className="h-4 w-4 text-[var(--amber)]" />
                <span>Arma: {clashAgents.weaponName}</span>
              </div>
            </div>
          </div>
        ) : teamFormat === "2v2" && playerCount >= 3 ? (
          <div className="relative grid w-full grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-1.5">
                <span className="font-sheet text-sm font-black uppercase tracking-widest text-[var(--accent-text)]">
                  Escuadra A
                </span>
                <span className="tabular-nums text-xs text-[var(--dim)]">
                  {teamA.length} comandos
                </span>
              </div>
              {teamA.map((player) => (
                <FighterCard
                  key={player.id}
                  player={player}
                  faction={factionsById[player.factionId]}
                  align="left"
                  compact
                  dataSlot="a"
                />
              ))}
            </div>

            <div
              data-vs-badge
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] shadow-[0_0_28px_rgba(201,58,8,0.5)] lg:h-24 lg:w-24"
            >
              <span className="font-sheet text-3xl font-black italic text-[var(--accent-text)] lg:text-4xl">
                VS
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 lg:flex-row-reverse">
                <span className="font-sheet text-sm font-black uppercase tracking-widest text-[var(--danger-text)]">
                  Escuadra B
                </span>
                <span className="tabular-nums text-xs text-[var(--dim)]">
                  {teamB.length} comandos
                </span>
              </div>
              {teamB.map((player) => (
                <FighterCard
                  key={player.id}
                  player={player}
                  faction={factionsById[player.factionId]}
                  align="right"
                  compact
                  dataSlot="b"
                />
              ))}
            </div>
          </div>
        ) : playerCount === 3 ? (
          <div className="relative flex w-full flex-col items-center gap-4">
            <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
              {activePlayers.map((player, index) => (
                <FighterCard
                  key={player.id}
                  player={player}
                  faction={factionsById[player.factionId]}
                  align={index === 0 ? "left" : index === 2 ? "right" : "center"}
                  dataSlot={index === 0 ? "left" : index === 2 ? "right" : "top"}
                />
              ))}
            </div>
            <div
              data-vs-badge
              className="flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] px-6 py-2 shadow-[0_0_24px_rgba(201,58,8,0.45)]"
            >
              <Swords className="h-5 w-5 text-[var(--amber)]" />
              <span className="font-sheet text-xl font-black uppercase tracking-widest text-[var(--text)]">
                TRIDENTE VS
              </span>
            </div>
          </div>
        ) : playerCount >= 4 ? (
          <div className="relative grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {activePlayers.slice(0, 4).map((player, index) => {
              const slotMap = ["tl", "tr", "bl", "br"] as const;
              const align = index % 2 === 0 ? "left" : "right";
              return (
                <FighterCard
                  key={player.id}
                  player={player}
                  faction={factionsById[player.factionId]}
                  align={align}
                  compact
                  dataSlot={slotMap[index]}
                />
              );
            })}
            <div
              data-vs-badge
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--amber)] bg-[var(--bg)] shadow-[0_0_28px_rgba(255,179,64,0.45)] sm:absolute sm:left-1/2 sm:top-1/2 sm:h-20 sm:w-20 sm:-translate-x-1/2 sm:-translate-y-1/2"
            >
              <span className="font-sheet text-2xl font-black italic text-[var(--amber)]">
                VS
              </span>
            </div>
          </div>
        ) : (
          <div className="relative grid w-full grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-6">
            {activePlayers[0] ? (
              <FighterCard
                player={activePlayers[0]}
                faction={factionsById[activePlayers[0].factionId]}
                align="left"
                dataSlot="left"
              />
            ) : null}

            <div
              data-vs-badge
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] shadow-[0_0_32px_rgba(201,58,8,0.6)] md:h-24 md:w-24"
            >
              <span className="font-sheet text-3xl font-black italic text-[var(--accent-text)] md:text-4xl">
                VS
              </span>
            </div>

            {activePlayers[1] ? (
              <FighterCard
                player={activePlayers[1]}
                faction={factionsById[activePlayers[1].factionId]}
                align="right"
                dataSlot="right"
              />
            ) : (
              <div
                data-vs-card="right"
                className="flex min-h-[210px] items-center justify-center rounded border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]"
              >
                Esperando oponente...
              </div>
            )}
          </div>
        )}
      </div>

      <footer
        data-vs-footer
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-4 sm:flex-row"
      >
        <p className="text-sm text-[var(--dim)]">
          {isClash
            ? "Confirma los combatientes para pasar a la tirada de dados."
            : isHost
              ? "Todos los comandos listos. Inicia el despliegue en la mesa."
              : "Esperando a que el anfitrion inicie la partida."}
        </p>

        <button
          type="button"
          onClick={onContinue}
          disabled={!isClash && !isHost}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-6 py-3 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Play className="h-4 w-4" />
          <span>{isClash ? "Resolver Combate" : isHost ? "Comenzar Batalla" : "Esperando anfitrion"}</span>
        </button>
      </footer>
    </section>
  );
}
