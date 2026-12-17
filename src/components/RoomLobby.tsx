import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { OperativeSeedInput } from "../lib/backend";
import { SquadPicker } from "./SquadPicker";
import { Html5Qrcode } from "html5-qrcode";
import QRCode from "qrcode";
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  Copy,
  Crown,
  Dices,
  Eye,
  History,
  Link2,
  LogOut,
  Share2,
  Shield,
  Upload,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type {
  FactionData,
  PlayerRecord,
  RoomMode,
  RoomRecord,
  TeamFormat,
} from "../types/game";

export interface PlayerProfileInput {
  displayName: string;
  avatarUrl: string;
  factionId: string;
  colorHex: string;
}

export interface CreateRoomInput extends PlayerProfileInput {
  mode: RoomMode;
  teamFormat: TeamFormat;
  vpMode: "simple" | "detailed";
  excludedOperatives: number[];
}

export interface JoinRoomInput extends PlayerProfileInput {
  code: string;
  isSpectator: boolean;
  excludedOperatives: number[];
}

export interface RoomLobbyProps {
  factions: FactionData[];
  getRoster: (factionId: string) => OperativeSeedInput[];
  room: RoomRecord | null;
  players: PlayerRecord[];
  currentPlayerId: string | null;
  initialRoomCode?: string;
  errorMessage?: string | null;
  busy?: boolean;
  rulesVersionLabel?: string;
  onCreateRoom: (input: CreateRoomInput) => void | Promise<void>;
  onJoinRoom: (input: JoinRoomInput) => void | Promise<void>;
  onToggleReady: (ready: boolean) => void | Promise<void>;
  onChangeTeamGroup: (teamGroup: "A" | "B") => void | Promise<void>;
  onLaunchVs: () => void | Promise<void>;
  onLeaveRoom: () => void | Promise<void>;
  onOpenLibrary?: () => void;
  onOpenHistory?: () => void;
  onPreviewDice?: () => void;
}

export const TEAM_COLORS = [
  { hex: "#c93a08", label: "Brasa" },
  { hex: "#2f80ed", label: "Cobalto" },
  { hex: "#2e7d32", label: "Víbora" },
  { hex: "#d9822b", label: "Ámbar" },
  { hex: "#9b51e0", label: "Disformidad" },
  { hex: "#b92c32", label: "Carmesí" },
] as const;

function isRealPhoto(url: string | undefined | null): url is string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return trimmed.length > 0 && !trimmed.startsWith("data:image/svg+xml");
}

function leadCleanMiniature(faction?: FactionData): string | null {
  const opPortrait = faction?.operatives[0]?.portraitUrl;
  if (
    opPortrait &&
    !opPortrait.includes("/factions/") &&
    !opPortrait.includes("reglas-breves")
  ) {
    return opPortrait;
  }
  const heroClean = faction?.heroImages.find(
    (s) => !s.includes("/factions/") && !s.includes("reglas-breves"),
  );
  return heroClean ?? null;
}

function FactionSvgIcon({
  svg,
  label,
  className = "h-7 w-7",
}: {
  svg?: string;
  label: string;
  className?: string;
}) {
  if (!svg) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center text-[var(--accent-text)] ${className}`}
      >
        <Shield className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex shrink-0 items-center justify-center text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

function LobbyPlayerAvatar({
  player,
  faction,
}: {
  player: PlayerRecord;
  faction?: FactionData;
}) {
  const hasRealPhoto = isRealPhoto(player.avatarUrl);
  const miniature = leadCleanMiniature(faction);

  const [photoError, setPhotoError] = useState(false);
  const [miniError, setMiniError] = useState(false);

  useEffect(() => {
    setPhotoError(false);
  }, [player.avatarUrl]);

  useEffect(() => {
    setMiniError(false);
  }, [miniature]);

  const factionName = faction?.name ?? player.factionId;

  return (
    <div
      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border-2 bg-[var(--surface)]"
      style={{ borderColor: player.colorHex || "#c93a08" }}
    >
      {hasRealPhoto && !photoError ? (
        <img
          src={player.avatarUrl}
          alt=""
          onError={() => setPhotoError(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth === 0) setPhotoError(true);
          }}
          className="h-full w-full object-cover"
        />
      ) : miniature && !miniError ? (
        <img
          src={miniature}
          alt=""
          onError={() => setMiniError(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth === 0) setMiniError(true);
          }}
          className="h-full w-full bg-[#0a0807] object-contain p-0.5"
        />
      ) : (
        <FactionSvgIcon
          svg={faction?.iconSvg}
          label={factionName}
          className="h-8 w-8 p-1"
        />
      )}
    </div>
  );
}

function compressImageToDataUrl(file: File, maxSize = 128): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no válido."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Lienzo de imagen no disponible."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function extractRoomCode(raw: string): string {
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get("room");
    if (param) {
      return param.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
    }
  } catch {
    return trimmed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
  }
  return trimmed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 6);
}

function HeaderButton({
  icon: Icon,
  onClick,
  children,
}: {
  icon: LucideIcon;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
    >
      <Icon aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
      {children}
    </button>
  );
}

function ChoiceGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
  columns,
}: {
  legend: string;
  value: T;
  options: ReadonlyArray<{ id: T; title: string; desc?: string }>;
  onChange: (id: T) => void;
  columns: 2 | 3;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold text-[var(--text)]">{legend}</legend>
      <div className={`grid gap-1.5 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {options.map((item) => {
          const selected = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-pressed={selected}
              className={`flex min-h-[48px] flex-col items-start justify-center rounded border px-3 py-2 text-left ${
                selected
                  ? "border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]"
                  : "border-[var(--border-subtle)] text-[var(--dim)] hover:border-[var(--border)] hover:text-[var(--text)]"
              }`}
            >
              <span className="text-sm font-semibold leading-tight">{item.title}</span>
              {item.desc ? (
                <span className="mt-0.5 text-xs leading-snug text-[var(--dim)]">{item.desc}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function RoomLobby({
  factions,
  getRoster,
  room,
  players,
  currentPlayerId,
  initialRoomCode = "",
  errorMessage = null,
  busy = false,
  rulesVersionLabel,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onChangeTeamGroup,
  onLaunchVs,
  onLeaveRoom,
  onOpenLibrary,
  onOpenHistory,
  onPreviewDice,
}: RoomLobbyProps) {
  const [entryTab, setEntryTab] = useState<"create" | "join">(
    initialRoomCode ? "join" : "create",
  );
  const [displayName, setDisplayName] = useState("Comandante");
  const [factionId, setFactionId] = useState(factions[0]?.id ?? "");
  const [colorHex, setColorHex] = useState<string>(TEAM_COLORS[0].hex);
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [avatarInputMode, setAvatarInputMode] = useState<"upload" | "url">(
    "upload",
  );
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewImgError, setPreviewImgError] = useState(false);

  const [excluded, setExcluded] = useState<ReadonlySet<number>>(new Set());
  const [mode, setMode] = useState<RoomMode>("complete");
  const [teamFormat, setTeamFormat] = useState<TeamFormat>("duel");
  const [vpMode, setVpMode] = useState<"simple" | "detailed">("detailed");

  const [joinCode, setJoinCode] = useState(extractRoomCode(initialRoomCode));
  const [isSpectator, setIsSpectator] = useState(false);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRegionId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<"code" | "link" | null>(null);

  useEffect(() => {
    if (!factionId && factions.length > 0) {
      setFactionId(factions[0].id);
    }
  }, [factionId, factions]);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(extractRoomCode(initialRoomCode));
      setEntryTab("join");
    }
  }, [initialRoomCode]);

  const shareUrl = useMemo(() => {
    if (!room) return "";
    if (typeof window === "undefined") return `?room=${room.code}`;
    const url = new URL(window.location.href);
    url.searchParams.set("room", room.code);
    return url.toString();
  }, [room]);

  useEffect(() => {
    if (!room || !shareUrl) {
      setQrDataUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#070606", light: "#fffaf2" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [room, shareUrl]);

  useEffect(() => {
    if (!scannerOpen) return;
    let active = true;
    setScannerError(null);

    const html5QrCode = new Html5Qrcode(scannerRegionId);
    scannerRef.current = html5QrCode;

    html5QrCode
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (!active) return;
          const extracted = extractRoomCode(decodedText);
          if (extracted.length >= 4) {
            setJoinCode(extracted);
            setScannerOpen(false);
          }
        },
        () => {},
      )
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Permiso de cámara denegado. Introduce el código de sala manualmente."
            : "No se pudo abrir la cámara en este dispositivo. Usa el código manual.";
        setScannerError(message);
      });

    return () => {
      active = false;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        instance
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              instance.clear();
            } catch (clearErr: unknown) {
              void clearErr;
            }
          });
      }
    };
  }, [scannerOpen, scannerRegionId]);

  const factionsById = useMemo(() => {
    const map: Record<string, FactionData> = {};
    for (const f of factions) {
      map[f.id] = f;
    }
    return map;
  }, [factions]);

  const selectedFaction = factionsById[factionId] ?? factions[0];
  const roster = useMemo(() => getRoster(factionId), [getRoster, factionId]);

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isSpectator)
        .slice()
        .sort((a, b) => a.teamSlot - b.teamSlot),
    [players],
  );

  const spectators = useMemo(
    () => players.filter((p) => p.isSpectator),
    [players],
  );

  const duplicateFactionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of activePlayers) {
      counts[p.factionId] = (counts[p.factionId] ?? 0) + 1;
    }
    return counts;
  }, [activePlayers]);

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === currentPlayerId) ?? null,
    [players, currentPlayerId],
  );

  const effectiveAvatar =
    avatarInputMode === "url" && customAvatarUrl.trim()
      ? customAvatarUrl.trim()
      : avatarUrl;

  useEffect(() => {
    setPreviewImgError(false);
  }, [effectiveAvatar]);

  const handleAvatarUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressImageToDataUrl(file, 128);
      setAvatarUrl(compressed);
      setAvatarInputMode("upload");
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error ? err.message : "Error al procesar la imagen.",
      );
    }
  };

  const handleClearCustomAvatar = () => {
    setAvatarUrl("");
    setCustomAvatarUrl("");
    setPreviewImgError(false);
    setUploadError(null);
  };

  const handleCopy = async (kind: "code" | "link") => {
    if (!room) return;
    const text = kind === "code" ? room.code : shareUrl;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedState(kind);
      window.setTimeout(() => setCopiedState(null), 1800);
    } catch {
      setCopiedState(null);
    }
  };

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const safeName = displayName.trim() || "Comandante";
    void onCreateRoom({
      displayName: safeName,
      avatarUrl: isRealPhoto(effectiveAvatar) ? effectiveAvatar : "",
      factionId: factionId || factions[0]?.id || "",
      colorHex,
      mode,
      teamFormat,
      vpMode,
      excludedOperatives: [...excluded],
    });
  };

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedCode = extractRoomCode(joinCode);
    if (cleanedCode.length < 4) return;
    const safeName =
      displayName.trim() || (isSpectator ? "Espectador" : "Comandante");
    void onJoinRoom({
      code: cleanedCode,
      isSpectator,
      displayName: safeName,
      avatarUrl: isRealPhoto(effectiveAvatar) ? effectiveAvatar : "",
      factionId: factionId || factions[0]?.id || "",
      colorHex,
      excludedOperatives: [...excluded],
    });
  };

  const errorBox = errorMessage ? (
    <div
      role="alert"
      className="flex items-start gap-3 rounded border border-[var(--danger)] bg-[#231012] p-3 text-sm text-[var(--text)]"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger-text)]" />
      <p>{errorMessage}</p>
    </div>
  ) : null;

  if (room) {
    const isHost = Boolean(currentPlayer?.isHost);
    const minPlayers = room.teamFormat === "2v2" ? 4 : 2;
    const isFull = activePlayers.length >= 4;
    const canLaunch = isHost && activePlayers.length >= 2 && !busy;
    const hostName = activePlayers.find((p) => p.isHost)?.displayName ?? "el anfitrión";
    const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
    const formatLabel =
      room.teamFormat === "2v2"
        ? "2 contra 2"
        : room.teamFormat === "ffa"
          ? "Todos contra todos"
          : "1 contra 1";

    const factionSeenIndex: Record<string, number> = {};

    return (
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-32 pt-4 sm:px-6 [@media(max-height:500px)]:pb-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-[var(--dim)]">
              Sala de espera · {formatLabel} ·{" "}
              {room.mode === "complete" ? "Completo" : "Simplificado"} · PV{" "}
              {room.vpMode === "detailed" ? "por operación" : "simples"}
            </p>
            <h1 className="font-sheet text-3xl font-bold leading-tight text-[var(--text)]">
              Sala <span className="tabular-nums tracking-wide">{room.code}</span>
            </h1>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {onOpenLibrary ? (
              <HeaderButton icon={BookOpen} onClick={onOpenLibrary}>
                Biblioteca
              </HeaderButton>
            ) : null}
            {onOpenHistory ? (
              <HeaderButton icon={History} onClick={onOpenHistory}>
                Historial
              </HeaderButton>
            ) : null}
          </div>
        </header>

        {errorBox}

        {isFull ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded border border-[var(--amber)] bg-[#221a0f] px-3 py-2.5 text-sm text-[var(--text)]"
          >
            <Users className="h-5 w-5 shrink-0 text-[var(--amber)]" />
            <p>
              Sala completa (4 de 4). Quien entre ahora solo podrá mirar como espectador.
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
          <aside
            aria-label="Invitar a la sala"
            className={`flex flex-col items-center gap-3 rounded border border-[var(--border-subtle)] bg-[var(--surface)] p-4 ${
              activePlayers.length >= 2 ? "order-last lg:order-none" : ""
            }`}
          >
            <p className="self-start text-sm text-[var(--dim)]">
              Que el resto escanee el QR con la cámara o abra el enlace.
            </p>
            <div className="flex h-[200px] w-[200px] items-center justify-center rounded bg-[#fffaf2] p-2">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Código QR de la sala ${room.code}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs font-semibold text-[#070606]">
                  Generando QR...
                </span>
              )}
            </div>

            <p className="font-sheet text-4xl font-bold tracking-[0.18em] text-[var(--text)] tabular-nums">
              {room.code}
            </p>

            {canShare ? (
              <button
                type="button"
                onClick={() => {
                  navigator
                    .share({
                      title: `Sala ${room.code}`,
                      text: `Únete a mi partida de Kill Team con el código ${room.code}`,
                      url: shareUrl,
                    })
                    .catch((err: unknown) => {
                      // Cerrar la hoja de compartir no es un fallo; cualquier otro error cae a copiar el enlace.
                      if (err instanceof DOMException && err.name === "AbortError") return;
                      void handleCopy("link");
                    });
                }}
                className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded px-3 text-[15px] font-semibold ${
                  activePlayers.length < 2
                    ? "bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-95"
                    : "border border-[var(--border)] text-[var(--text)] hover:border-[var(--text)]"
                }`}
              >
                <Share2 aria-hidden="true" className="h-4 w-4" />
                Enviar invitación
              </button>
            ) : null}

            <div className="grid w-full grid-cols-2 gap-2">
              {(
                [
                  ["code", "Copiar código", Copy],
                  ["link", "Copiar enlace", Link2],
                ] as const
              ).map(([kind, label, Icon]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => void handleCopy(kind)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-[var(--border)] px-3 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
                >
                  {copiedState === kind ? (
                    <>
                      <Check aria-hidden="true" className="h-4 w-4 text-[var(--life)]" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Icon aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
                      {label}
                    </>
                  )}
                </button>
              ))}
            </div>
          </aside>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-sheet text-xl font-bold text-[var(--text)]">
                Jugadores{" "}
                <span className="font-normal text-[var(--dim)] tabular-nums">
                  {activePlayers.length} de 4
                </span>
              </h2>
              {activePlayers.length < minPlayers ? (
                <span className="text-sm text-[var(--dim)]">
                  {activePlayers.length < 2
                    ? "Falta al menos un rival para empezar"
                    : `Para 2 contra 2 se recomiendan ${minPlayers}`}
                </span>
              ) : null}
            </div>

            <ul className="divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-subtle)] bg-[var(--surface)]">
              {activePlayers.map((player) => {
                const faction = factionsById[player.factionId];
                const isRepeated =
                  (duplicateFactionCounts[player.factionId] ?? 0) > 1;
                factionSeenIndex[player.factionId] =
                  (factionSeenIndex[player.factionId] ?? 0) + 1;
                const repeatNum = factionSeenIndex[player.factionId];
                const isMe = player.id === currentPlayerId;
                const group =
                  player.teamGroup ?? (player.teamSlot <= 2 ? "A" : "B");

                return (
                  <li
                    key={player.id}
                    className="flex flex-wrap items-center gap-3 px-3 py-2.5"
                  >
                    <LobbyPlayerAvatar player={player} faction={faction} />

                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="break-words font-semibold text-[var(--text)]">
                          {player.displayName}
                        </span>
                        {isMe ? (
                          <span className="text-sm text-[var(--dim)]">(tú)</span>
                        ) : null}
                        {player.isHost ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--amber)]">
                            <Crown aria-hidden="true" className="h-3.5 w-3.5" />
                            Anfitrión
                          </span>
                        ) : null}
                      </p>
                      <p className="break-words text-sm text-[var(--dim)]">
                        {faction?.name ?? player.factionId}
                        {isRepeated ? ` · comando ${repeatNum}` : ""}
                      </p>
                    </div>

                    {room.teamFormat === "2v2" ? (
                      isMe ? (
                        <div
                          role="group"
                          aria-label="Elegir equipo"
                          className="inline-flex overflow-hidden rounded border border-[var(--border)]"
                        >
                          {(["A", "B"] as const).map((g) => (
                            <button
                              key={g}
                              type="button"
                              disabled={busy}
                              aria-pressed={group === g}
                              onClick={() => void onChangeTeamGroup(g)}
                              className={`min-h-[44px] min-w-[44px] px-3 text-sm font-semibold ${
                                group === g
                                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                                  : "text-[var(--dim)]"
                              }`}
                            >
                              Equipo {g}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-sm text-[var(--dim)]">Equipo {group}</span>
                      )
                    ) : null}

                    <span
                      className={`inline-flex items-center gap-1 text-sm font-semibold ${
                        player.ready ? "text-[var(--life)]" : "text-[var(--dim)]"
                      }`}
                    >
                      {player.ready ? <Check aria-hidden="true" className="h-4 w-4" /> : null}
                      {player.ready ? "Listo" : "Preparando"}
                    </span>
                  </li>
                );
              })}
            </ul>

            {spectators.length > 0 ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-sm text-[var(--dim)]">
                <Eye aria-hidden="true" className="h-4 w-4" />
                Espectadores: {spectators.map((s) => s.displayName).join(", ")}
              </p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void onLeaveRoom()}
          className="inline-flex min-h-[44px] items-center gap-1.5 self-start px-1 text-sm font-semibold text-[var(--danger-text)] hover:underline"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          Salir de la sala
        </button>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border-subtle)] bg-[var(--bg)] [@media(max-height:500px)]:static [@media(max-height:500px)]:border-0">
          <div className="mx-auto flex w-full max-w-5xl gap-2 px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-6">
            {currentPlayer && !currentPlayer.isSpectator ? (
              <button
                type="button"
                disabled={busy}
                aria-pressed={currentPlayer.ready}
                onClick={() => void onToggleReady(!currentPlayer.ready)}
                className={`inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded border px-3 text-[15px] font-semibold ${
                  currentPlayer.ready
                    ? "border-[var(--life)] text-[var(--life)]"
                    : "border-[var(--border)] text-[var(--text)] hover:border-[var(--text)]"
                }`}
              >
                <Check aria-hidden="true" className="h-4 w-4" />
                {currentPlayer.ready ? "Estoy listo" : "Marcar listo"}
              </button>
            ) : null}

            {isHost ? (
              <button
                type="button"
                disabled={!canLaunch}
                onClick={() => void onLaunchVs()}
                className="inline-flex min-h-[52px] flex-[1.5] flex-col items-center justify-center rounded bg-[var(--accent)] px-3 leading-tight text-[var(--on-accent)] hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--surface-2)] disabled:text-[var(--dim)]"
              >
                <span className="font-sheet text-lg font-bold">Empezar partida</span>
                <span className="text-xs">
                  {activePlayers.length < 2
                    ? "Esperando a un rival"
                    : `${activePlayers.length} jugadores · pantalla VS`}
                </span>
              </button>
            ) : (
              <p className="flex min-h-[52px] flex-[1.5] items-center justify-center rounded border border-[var(--border-subtle)] px-3 text-center text-sm text-[var(--dim)]">
                Esperando a que {hostName} empiece la partida
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  const showCustomAvatarPreview =
    isRealPhoto(effectiveAvatar) && !previewImgError;
  const includedCount = roster.length - excluded.size;
  const joinReady = joinCode.length >= 4;

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-32 pt-5 sm:px-6 [@media(max-height:500px)]:pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sheet text-4xl font-bold uppercase leading-none text-[var(--text)]">
            Team Kill
          </h1>
          <p className="mt-1.5 text-sm text-[var(--dim)]">
            Fichas, daño y marcador de Kill Team compartidos en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {onOpenLibrary ? (
            <HeaderButton icon={BookOpen} onClick={onOpenLibrary}>
              Biblioteca
            </HeaderButton>
          ) : null}
          {onOpenHistory ? (
            <HeaderButton icon={History} onClick={onOpenHistory}>
              Historial
            </HeaderButton>
          ) : null}
        </div>
      </header>

      {errorBox}

      <div
        role="tablist"
        aria-label="Crear o unirse a una sala"
        className="grid grid-cols-2 border-b border-[var(--border-subtle)]"
      >
        {(
          [
            ["create", "Crear sala"],
            ["join", "Unirse a una sala"],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={entryTab === tab}
            onClick={() => setEntryTab(tab)}
            className={`-mb-px min-h-[48px] border-b-[3px] text-[15px] font-semibold ${
              entryTab === tab
                ? "border-[var(--accent)] text-[var(--text)]"
                : "border-transparent text-[var(--dim)] hover:text-[var(--text)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form
        onSubmit={
          entryTab === "create" ? handleCreateSubmit : handleJoinSubmit
        }
        className="grid grid-cols-1 gap-7 lg:grid-cols-2 lg:gap-10"
      >
        <div className="flex min-w-0 flex-col gap-5">
          <h2 className="font-sheet text-xl font-bold text-[var(--text)]">Tu comando</h2>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--text)]">
            Tu nombre
            <input
              type="text"
              required
              maxLength={28}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Tu nombre"
              className="min-h-[48px] rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-base font-normal text-[var(--text)] focus:border-[var(--text)]"
            />
          </label>

          {!(entryTab === "join" && isSpectator) ? (
            <>
              <SquadPicker
                factions={factions}
                factionId={factionId}
                onFactionChange={(id) => {
                  setFactionId(id);
                  setExcluded(new Set());
                }}
                roster={roster}
                excluded={excluded}
                onToggleOperative={(index) =>
                  setExcluded((prev) => {
                    const next = new Set(prev);
                    if (!next.delete(index)) next.add(index);
                    return next;
                  })
                }
              />

              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-[var(--text)]">
                  Color de tu escuadra{" "}
                  <span className="font-normal text-[var(--dim)]">
                    · {TEAM_COLORS.find((c) => c.hex === colorHex)?.label}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {TEAM_COLORS.map((c) => {
                    const selected = colorHex === c.hex;
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setColorHex(c.hex)}
                        aria-label={`Color ${c.label}`}
                        aria-pressed={selected}
                        className={`flex h-11 w-11 items-center justify-center rounded border-2 ${
                          selected ? "border-[var(--text)]" : "border-transparent hover:border-[var(--border)]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 items-center justify-center rounded-sm text-white"
                          style={{ backgroundColor: c.hex }}
                        >
                          {selected ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </>
          ) : null}

        </div>

        {/* La foto es opcional: va al final, después de la configuración de la partida */}
        <div className="order-last flex min-w-0 flex-col gap-5 lg:col-span-2">
          <details className="group rounded border border-[var(--border-subtle)]">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-[var(--text)] [&::-webkit-details-marker]:hidden">
              <span>
                Foto de perfil{" "}
                <span className="font-normal text-[var(--dim)]">
                  · {showCustomAvatarPreview ? "foto propia" : "opcional"}
                </span>
              </span>
              <span className="text-[var(--dim)] group-open:hidden">Añadir</span>
              <span className="hidden text-[var(--dim)] group-open:inline">Ocultar</span>
            </summary>

            <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded border-2 bg-[var(--bg)]"
                  style={{ borderColor: colorHex }}
                >
                  {showCustomAvatarPreview ? (
                    <img
                      src={effectiveAvatar}
                      alt=""
                      onError={() => setPreviewImgError(true)}
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth === 0) {
                          setPreviewImgError(true);
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FactionSvgIcon
                      svg={selectedFaction?.iconSvg}
                      label={selectedFaction?.name ?? "Facción"}
                      className="h-9 w-9 p-1"
                    />
                  )}
                </div>

                <div role="group" aria-label="Origen de la foto" className="flex gap-1.5">
                  {(
                    [
                      ["upload", "Archivo"],
                      ["url", "Enlace"],
                    ] as const
                  ).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={avatarInputMode === m}
                      onClick={() => setAvatarInputMode(m)}
                      className={`min-h-[44px] rounded border px-3 text-sm font-semibold ${
                        avatarInputMode === m
                          ? "border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]"
                          : "border-[var(--border-subtle)] text-[var(--dim)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {avatarInputMode === "upload" ? (
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded border border-dashed border-[var(--border)] px-3.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]">
                    <Upload aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
                    Elegir foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleAvatarUpload(e)}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <input
                    type="url"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    aria-label="Enlace de la foto de perfil"
                    className="min-h-[44px] min-w-0 flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
                  />
                )}

                {effectiveAvatar ? (
                  <button
                    type="button"
                    onClick={handleClearCustomAvatar}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border-subtle)] px-3 text-sm font-semibold text-[var(--dim)] hover:text-[var(--text)]"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                    Quitar foto
                  </button>
                ) : null}
              </div>

              <p className="text-xs text-[var(--dim)]">
                {showCustomAvatarPreview
                  ? "Foto propia activa."
                  : "Sin foto propia se usa el emblema y la figura de tu facción."}
              </p>

              {uploadError ? (
                <p className="text-xs text-[var(--danger-text)]">{uploadError}</p>
              ) : null}
            </div>
          </details>
        </div>

        {/* Sin invitación, el código es lo primero; con invitación ya está puesto y lo pendiente es la facción */}
        <div
          className={`flex min-w-0 flex-col gap-5 ${
            entryTab === "join" && !initialRoomCode ? "order-first lg:order-none" : ""
          }`}
        >
          {entryTab === "create" ? (
            <>
              <h2 className="font-sheet text-xl font-bold text-[var(--text)]">Partida</h2>
              <ChoiceGroup
                legend="Modo de juego"
                value={mode}
                onChange={setMode}
                columns={2}
                options={[
                  { id: "complete", title: "Completo", desc: "LPA, reacciones y registro" },
                  { id: "simplified", title: "Simplificado", desc: "Ágil, sin registro de LPA" },
                ]}
              />
              <ChoiceGroup
                legend="Formato"
                value={teamFormat}
                onChange={setTeamFormat}
                columns={3}
                options={[
                  { id: "duel", title: "1 contra 1" },
                  { id: "ffa", title: "Todos contra todos" },
                  { id: "2v2", title: "2 contra 2" },
                ]}
              />
              <ChoiceGroup
                legend="Puntos de victoria"
                value={vpMode}
                onChange={setVpMode}
                columns={2}
                options={[
                  { id: "detailed", title: "Por operación", desc: "Crítica, táctica, bajas y principal" },
                  { id: "simple", title: "Simples", desc: "Un contador de +1 y −1" },
                ]}
              />
            </>
          ) : (
            <>
              {initialRoomCode ? (
                <p className="text-sm text-[var(--dim)]">
                  Te han invitado a la sala{" "}
                  <strong className="text-[var(--text)] tabular-nums">{joinCode}</strong>. Elige tu
                  facción y únete.
                </p>
              ) : null}
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--text)]">
                Código de sala
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(extractRoomCode(e.target.value))}
                  placeholder="KT40K"
                  autoCapitalize="characters"
                  className="font-sheet min-h-[52px] rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-center text-2xl font-bold uppercase tracking-[0.25em] text-[var(--text)] tabular-nums focus:border-[var(--text)]"
                />
              </label>

              <button
                type="button"
                onClick={() => setScannerOpen((prev) => !prev)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] px-4 text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]"
              >
                {scannerOpen ? (
                  <>
                    <X aria-hidden="true" className="h-4 w-4" />
                    Cerrar la cámara
                  </>
                ) : (
                  <>
                    <Camera aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
                    Escanear el QR con la cámara
                  </>
                )}
              </button>

              {scannerOpen ? (
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] p-3">
                  <div
                    id={scannerRegionId}
                    className="w-full overflow-hidden rounded"
                  />
                  {scannerError ? (
                    <p className="mt-2 text-sm text-[var(--danger-text)]">{scannerError}</p>
                  ) : (
                    <p className="mt-2 text-center text-sm text-[var(--dim)]">
                      Apunta al QR del anfitrión.
                    </p>
                  )}
                </div>
              ) : null}

              <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded border border-[var(--border-subtle)] px-3 py-2 text-sm text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={isSpectator}
                  onChange={(e) => setIsSpectator(e.target.checked)}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                <span>
                  Entrar como espectador{" "}
                  <span className="text-[var(--dim)]">(solo mirar)</span>
                </span>
              </label>
            </>
          )}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-20 order-last border-t border-[var(--border-subtle)] bg-[var(--bg)] [@media(max-height:500px)]:static [@media(max-height:500px)]:border-0 lg:col-span-2">
          <div className="mx-auto w-full max-w-4xl px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-6">
            <button
              type="submit"
              disabled={busy || (entryTab === "join" && !joinReady)}
              className="flex min-h-[56px] w-full flex-col items-center justify-center rounded bg-[var(--accent)] px-4 leading-tight text-[var(--on-accent)] hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--surface-2)] disabled:text-[var(--dim)]"
            >
              <span className="font-sheet text-xl font-bold">
                {busy
                  ? "Conectando..."
                  : entryTab === "create"
                    ? "Crear sala"
                    : isSpectator
                      ? "Entrar como espectador"
                      : joinReady
                        ? `Unirse a la sala ${joinCode}`
                        : "Escribe el código de la sala"}
              </span>
              {!busy && !(entryTab === "join" && isSpectator) ? (
                <span className="max-w-full truncate text-xs">
                  {selectedFaction?.name} · {includedCount}{" "}
                  {includedCount === 1 ? "agente" : "agentes"}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </form>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--dim)]">
        {rulesVersionLabel ? <span>Reglas {rulesVersionLabel}</span> : <span />}
        {onPreviewDice ? (
          <button
            type="button"
            onClick={onPreviewDice}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-1 font-semibold text-[var(--text)] hover:underline"
          >
            <Dices aria-hidden="true" className="h-4 w-4 text-[var(--dim)]" />
            Probar los dados 3D
          </button>
        ) : null}
      </footer>
    </section>
  );
}
