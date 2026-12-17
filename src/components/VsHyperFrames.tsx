import { useEffect, useMemo, useRef, useState } from "react";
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
  const trimmed = typeof url === "string" ? url.trim() : "";
  return trimmed.length > 0 && !trimmed.startsWith("data:image/svg+xml");
}

function leadMiniature(faction?: FactionData): string | null {
  return (
    faction?.operatives[0]?.portraitUrl ||
    faction?.heroImages.find((s) => !s.includes("/factions/")) ||
    faction?.heroImages[0] ||
    null
  );
}

interface FactionIconProps {
  svg?: string;
  label: string;
  size?: "sm" | "md" | "lg" | "xl";
}

function FactionIcon({ svg, label, size = "sm" }: FactionIconProps) {
  const boxClass =
    size === "xl"
      ? "h-16 w-16 p-2.5 sm:h-20 sm:w-20"
      : size === "lg"
        ? "h-10 w-10 p-1.5"
        : size === "md"
          ? "h-8 w-8 p-1.5"
          : "h-6 w-6 p-1";

  const fallbackIconClass =
    size === "xl"
      ? "h-10 w-10"
      : size === "lg"
        ? "h-7 w-7"
        : size === "md"
          ? "h-5 w-5"
          : "h-4 w-4";

  if (!svg) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center text-[var(--accent-text)] ${boxClass}`}
      >
        <Shield className={fallbackIconClass} />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full ${boxClass}`}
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

function FighterCard({
  player,
  faction,
  align = "left",
  compact = false,
  dataSlot,
}: FighterCardProps) {
  const heroImage = leadMiniature(faction);
  const hasRealAvatar = isRealPhoto(player.avatarUrl);
  const color = player.colorHex || faction?.accentColor || "#c93a08";

  const [imgError, setImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [heroImage]);

  useEffect(() => {
    setAvatarError(false);
  }, [player.avatarUrl]);

  const showHero = Boolean(heroImage) && !imgError;
  const showPhoto = hasRealAvatar && !avatarError;
  const factionLabel = faction?.name ?? player.factionId;

  return (
    <article
      data-vs-card={dataSlot}
      className="clip-corner relative flex min-w-0 flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)]"
      style={{
        boxShadow:
          "inset 0 0 0 1px rgba(255,250,242,0.06), 0 12px 32px rgba(0,0,0,0.7)",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none h-1.5 w-full shrink-0"
        style={{ backgroundColor: color }}
      />

      <div
        className={`relative flex w-full items-end justify-center overflow-hidden border-b border-[var(--border-subtle)] bg-[#121519] ${
          compact
            ? "h-32 sm:h-40"
            : "h-44 sm:h-64 md:h-72"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at 50% 65%, ${color} 0%, transparent 70%)`,
          }}
        />

        {showHero && heroImage ? (
          <img
            src={heroImage}
            alt=""
            onError={() => setImgError(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setImgError(true);
              }
            }}
            className="relative z-10 h-full w-full object-contain object-bottom p-1.5 sm:p-2"
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <FactionIcon svg={faction?.iconSvg} label={factionLabel} size="xl" />
          </div>
        )}

      </div>

      <div
        className={`relative z-10 flex flex-1 flex-col justify-between gap-2.5 p-2.5 sm:p-4 ${
          align === "right"
            ? "items-center text-center sm:items-end sm:text-right"
            : align === "center"
              ? "items-center text-center"
              : "items-center text-center sm:items-start sm:text-left"
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-1">
          {player.teamGroup ? (
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[var(--text)] sm:px-2 sm:text-xs"
              style={{ border: `1px solid ${color}` }}
            >
              Eq. {player.teamGroup}
            </span>
          ) : null}
          <span className="tabular-nums rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--dim)] sm:px-2 sm:text-xs">
            Jugador {player.teamSlot}
          </span>
        </div>

        <div
          className={`flex w-full min-w-0 flex-col items-center gap-2 sm:gap-3 ${
            align === "right"
              ? "sm:flex-row-reverse"
              : align === "center"
                ? "sm:flex-col"
                : "sm:flex-row"
          }`}
        >
          {showPhoto ? (
            <div
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded border-2 bg-[var(--bg)]"
              style={{ borderColor: color }}
            >
              <img
                src={player.avatarUrl}
                alt=""
                onError={() => setAvatarError(true)}
                onLoad={(e) => {
                  if (e.currentTarget.naturalWidth === 0) {
                    setAvatarError(true);
                  }
                }}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          <div className="w-full min-w-0">
            <h2 className="font-sheet text-[13px] font-black uppercase leading-tight tracking-wide text-[var(--text)] [overflow-wrap:anywhere] min-[360px]:text-[15px] sm:text-2xl md:text-3xl">
              {player.displayName}
            </h2>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--dim)] sm:text-xs">
              {faction?.allegiance ?? "Comando"}
            </p>
          </div>
        </div>

        <div
          className={`flex w-full min-w-0 items-center justify-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[#0c0a09] px-2 py-1.5 sm:w-auto sm:gap-2 sm:px-3 sm:py-2 ${
            align === "right" ? "sm:flex-row-reverse" : "sm:flex-row"
          }`}
        >
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg)]">
            <FactionIcon svg={faction?.iconSvg} label={factionLabel} size="sm" />
          </span>
          <p className="min-w-0 break-words text-xs font-bold uppercase leading-tight tracking-wide text-[var(--text)] sm:text-sm">
            {factionLabel}
          </p>
        </div>
      </div>
    </article>
  );
}

function ClashAgentCard({
  name,
  portraitUrl,
  roleLabel,
  align,
}: {
  name: string;
  portraitUrl: string;
  roleLabel: "Atacante" | "Defensor";
  align: "left" | "right";
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [portraitUrl]);

  const isAttacker = roleLabel === "Atacante";
  const borderColor = isAttacker ? "border-[var(--accent)]" : "border-[var(--danger)]";
  const badgeBg = isAttacker ? "bg-[var(--accent)]" : "bg-[var(--danger)]";
  const glowColor = isAttacker ? "#c93a08" : "#b92c32";
  const showPortrait = Boolean(portraitUrl) && !imgError;

  return (
    <article
      data-vs-card={align}
      className={`clip-corner relative flex min-w-0 flex-col overflow-hidden border-2 bg-[var(--surface)] ${borderColor}`}
    >
      <div className="relative flex h-44 w-full items-end justify-center overflow-hidden border-b border-[var(--border-subtle)] bg-[#0a0807] sm:h-64">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: `radial-gradient(circle at 50% 65%, ${glowColor} 0%, transparent 70%)`,
          }}
        />
        {showPortrait ? (
          <img
            src={portraitUrl}
            alt=""
            onError={() => setImgError(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setImgError(true);
              }
            }}
            className="relative z-10 h-full w-full object-contain object-bottom p-2"
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center text-[var(--accent-text)]">
            {isAttacker ? (
              <Crosshair className="h-14 w-14 opacity-75" />
            ) : (
              <Shield className="h-14 w-14 opacity-75" />
            )}
          </div>
        )}
      </div>

      <div
        className={`flex flex-1 flex-col justify-between gap-2 p-3 sm:p-4 ${
          align === "right"
            ? "items-center text-center sm:items-end sm:text-right"
            : "items-center text-center sm:items-start sm:text-left"
        }`}
      >
        <span
          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[var(--on-accent)] sm:px-2.5 sm:py-1 sm:text-xs ${badgeBg}`}
        >
          {isAttacker ? (
            <Crosshair className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Shield className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{roleLabel}</span>
        </span>
        <h2 className="font-sheet w-full break-words text-xl font-black uppercase leading-tight tracking-wide text-[var(--text)] sm:text-3xl">
          {name}
        </h2>
      </div>
    </article>
  );
}

function VsEmblem({ className = "" }: { className?: string }) {
  return (
    <div
      data-vs-badge
      className={`z-30 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--amber)] bg-[#070606] shadow-[0_0_28px_rgba(201,58,8,0.9)] sm:h-20 sm:w-20 md:h-24 md:w-24 ${className}`}
    >
      <span
        className="font-sheet text-2xl font-black italic tracking-tighter text-[var(--accent-text)] sm:text-4xl md:text-5xl"
        style={{ textShadow: "0 0 16px #c93a08" }}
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
    [players],
  );

  const teamA = useMemo(
    () =>
      activePlayers.filter(
        (p) =>
          p.teamGroup === "A" || (p.teamGroup === null && p.teamSlot <= 2),
      ),
    [activePlayers],
  );

  const teamB = useMemo(
    () =>
      activePlayers.filter(
        (p) => p.teamGroup === "B" || (p.teamGroup === null && p.teamSlot > 2),
      ),
    [activePlayers],
  );

  const isClash = Boolean(clashAgents);
  const playerCount = activePlayers.length;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>("[data-vs-card]");
      const badge = root.querySelector<HTMLElement>("[data-vs-badge]");
      const slash = root.querySelector<HTMLElement>("[data-vs-slash]");
      const footer = root.querySelector<HTMLElement>("[data-vs-footer]");
      const weaponPill = root.querySelector<HTMLElement>("[data-vs-weapon]");

      if (reducedMotion) {
        gsap.set(
          [...cards, badge, slash, footer, weaponPill].filter(Boolean),
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
          },
        );
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

      if (slash) {
        tl.fromTo(
          slash,
          { scaleY: 0, opacity: 0 },
          { scaleY: 1, opacity: 1, duration: 0.35 },
          0,
        );
      }

      cards.forEach((card, index) => {
        const slot = card.dataset.vsCard ?? "";
        const fromX =
          slot === "left" || slot === "a" || slot === "tl" || slot === "bl"
            ? -64
            : slot === "right" ||
                slot === "b" ||
                slot === "tr" ||
                slot === "br"
              ? 64
              : 0;
        const fromY =
          slot === "top" || slot === "tl" || slot === "tr"
            ? -28
            : slot === "bottom" || slot === "bl" || slot === "br"
              ? 28
              : 0;

        tl.fromTo(
          card,
          { opacity: 0, x: fromX, y: fromY, scale: 0.94 },
          { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.48 },
          0.06 + index * 0.08,
        );
      });

      if (badge) {
        tl.fromTo(
          badge,
          { opacity: 0, scale: 2.2, rotate: -12 },
          {
            opacity: 1,
            scale: 1,
            rotate: 0,
            duration: 0.45,
            ease: "back.out(1.7)",
          },
          0.28,
        );
      }

      if (weaponPill) {
        tl.fromTo(
          weaponPill,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.32 },
          0.44,
        );
      }

      if (footer) {
        tl.fromTo(
          footer,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.32 },
          0.5,
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, [
    isClash,
    playerCount,
    teamFormat,
    clashAgents?.attackerName,
    clashAgents?.defenderName,
  ]);

  const formatLabel = isClash
    ? "CHOQUE DE COMBATE"
    : teamFormat === "2v2"
      ? "OPERACIÓN 2 VS 2"
      : playerCount === 3
        ? "TRIDENTE TÁCTICO"
        : playerCount >= 4
          ? "TODOS CONTRA TODOS (4)"
          : "DUELO DE COMANDOS";

  return (
    <section
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={formatLabel}
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[var(--bg)] px-2.5 py-4 sm:px-8 sm:py-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 25%, rgba(201, 58, 8, 0.28), transparent 46%), radial-gradient(circle at 82% 75%, rgba(185, 44, 50, 0.26), transparent 46%)",
        }}
      />

      <div
        data-vs-slash
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[var(--accent)] to-transparent opacity-50"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[var(--accent)] bg-[var(--surface)] text-[var(--accent-text)]">
            {isClash ? (
              <Swords className="h-5 w-5" />
            ) : (
              <Users className="h-5 w-5" />
            )}
          </span>
          <h1 className="font-sheet break-words text-base font-black uppercase leading-tight tracking-wider text-[var(--text)] sm:text-2xl">
            {formatLabel}
          </h1>
        </div>

        <span className="tabular-nums shrink-0 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
          {isClash ? "Combate" : `${playerCount} Jugadores`}
        </span>
      </header>

      <div className="relative z-10 mx-auto my-auto flex w-full max-w-6xl flex-col items-center justify-center py-4 sm:py-6">
        {clashAgents ? (
          <div className="flex w-full flex-col gap-4">
            <div className="relative grid w-full grid-cols-2 items-stretch gap-2.5 sm:gap-6 md:gap-10">
              <ClashAgentCard
                name={clashAgents.attackerName}
                portraitUrl={clashAgents.attackerPortrait}
                roleLabel="Atacante"
                align="left"
              />

              <VsEmblem className="pointer-events-none absolute left-1/2 top-[88px] -translate-x-1/2 -translate-y-1/2 sm:top-[128px]" />

              <ClashAgentCard
                name={clashAgents.defenderName}
                portraitUrl={clashAgents.defenderPortrait}
                roleLabel="Defensor"
                align="right"
              />
            </div>

            <div data-vs-weapon className="flex justify-center">
              <div className="inline-flex items-center gap-2 rounded border border-[var(--amber)] bg-[var(--surface)] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] sm:text-sm">
                <Swords className="h-4 w-4 shrink-0 text-[var(--amber)]" />
                <span>Arma: {clashAgents.weaponName}</span>
              </div>
            </div>
          </div>
        ) : teamFormat === "2v2" && playerCount >= 3 ? (
          <div className="relative grid w-full grid-cols-2 items-start gap-2.5 sm:gap-6 lg:grid-cols-[1fr_auto_1fr]">
            <div className="flex min-w-0 flex-col gap-2.5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-1">
                <span className="font-sheet text-xs font-black uppercase tracking-widest text-[var(--accent-text)] sm:text-sm">
                  Escuadra A
                </span>
                <span className="tabular-nums text-[11px] text-[var(--dim)]">
                  {teamA.length}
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

            <VsEmblem className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 lg:static lg:my-auto lg:translate-x-0 lg:translate-y-0" />

            <div className="flex min-w-0 flex-col gap-2.5">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-1 sm:flex-row-reverse">
                <span className="font-sheet text-xs font-black uppercase tracking-widest text-[var(--danger-text)] sm:text-sm">
                  Escuadra B
                </span>
                <span className="tabular-nums text-[11px] text-[var(--dim)]">
                  {teamB.length}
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
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              {activePlayers.map((player, index) => (
                <FighterCard
                  key={player.id}
                  player={player}
                  faction={factionsById[player.factionId]}
                  align={
                    index === 0 ? "left" : index === 2 ? "right" : "center"
                  }
                  compact
                  dataSlot={
                    index === 0 ? "left" : index === 2 ? "right" : "top"
                  }
                />
              ))}
            </div>
            <div
              data-vs-badge
              className="flex items-center gap-2 rounded-full border-2 border-[var(--amber)] bg-[#070606] px-5 py-2 shadow-[0_0_24px_rgba(201,58,8,0.65)]"
            >
              <Swords className="h-5 w-5 text-[var(--amber)]" />
              <span className="font-sheet text-lg font-black uppercase tracking-widest text-[var(--accent-text)]">
                TRIDENTE VS
              </span>
            </div>
          </div>
        ) : playerCount >= 4 ? (
          <div className="relative grid w-full grid-cols-2 gap-2.5 sm:gap-5">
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
            <VsEmblem className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
        ) : (
          <div className="relative grid w-full grid-cols-2 items-stretch gap-2.5 sm:gap-6 md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-8">
            {activePlayers[0] ? (
              <FighterCard
                player={activePlayers[0]}
                faction={factionsById[activePlayers[0].factionId]}
                align="left"
                dataSlot="left"
              />
            ) : null}

            <VsEmblem className="pointer-events-none absolute left-1/2 top-[92px] -translate-x-1/2 -translate-y-1/2 sm:top-[132px] md:static md:translate-x-0 md:translate-y-0" />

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
                className="flex min-h-[220px] items-center justify-center rounded border border-dashed border-[var(--border)] bg-[var(--surface)] p-4 text-center text-xs text-[var(--dim)] sm:text-sm"
              >
                Esperando oponente...
              </div>
            )}
          </div>
        )}
      </div>

      <footer
        data-vs-footer
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5 sm:flex-row"
      >
        <p className="text-center text-xs text-[var(--dim)] sm:text-left sm:text-sm">
          {isClash
            ? "Confirma los combatientes para pasar a la tirada de dados."
            : isHost
              ? "Todos los comandos listos. Inicia el despliegue en la mesa."
              : "Esperando a que el anfitrión inicie la partida."}
        </p>

        <button
          type="button"
          onClick={onContinue}
          disabled={!isClash && !isHost}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-6 py-3 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:border disabled:border-[var(--border)] disabled:bg-[var(--surface-2)] disabled:text-[var(--dim)] disabled:opacity-100 sm:w-auto"
        >
          <Play className="h-4 w-4 shrink-0" />
          <span>
            {isClash
              ? "Resolver Combate"
              : isHost
                ? "Comenzar Batalla"
                : "Esperando anfitrión"}
          </span>
        </button>
      </footer>
    </section>
  );
}
