import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import QRCode from "qrcode";
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  Copy,
  Crown,
  Eye,
  History,
  Link2,
  LogOut,
  Play,
  QrCode,
  Shield,
  Upload,
  Users,
  X,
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
}

export interface JoinRoomInput extends PlayerProfileInput {
  code: string;
  isSpectator: boolean;
}

export interface RoomLobbyProps {
  factions: FactionData[];
  room: RoomRecord | null;
  players: PlayerRecord[];
  currentPlayerId: string | null;
  initialRoomCode?: string;
  errorMessage?: string | null;
  busy?: boolean;
  onCreateRoom: (input: CreateRoomInput) => void | Promise<void>;
  onJoinRoom: (input: JoinRoomInput) => void | Promise<void>;
  onToggleReady: (ready: boolean) => void | Promise<void>;
  onChangeTeamGroup: (teamGroup: "A" | "B") => void | Promise<void>;
  onLaunchVs: () => void | Promise<void>;
  onLeaveRoom: () => void | Promise<void>;
  onOpenLibrary?: () => void;
  onOpenHistory?: () => void;
}

const TEAM_COLORS = [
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

export function RoomLobby({
  factions,
  room,
  players,
  currentPlayerId,
  initialRoomCode = "",
  errorMessage = null,
  busy = false,
  onCreateRoom,
  onJoinRoom,
  onToggleReady,
  onChangeTeamGroup,
  onLaunchVs,
  onLeaveRoom,
  onOpenLibrary,
  onOpenHistory,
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
  const [selectedFactionMiniError, setSelectedFactionMiniError] =
    useState(false);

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
  const selectedFactionMiniature = leadCleanMiniature(selectedFaction);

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

  useEffect(() => {
    setSelectedFactionMiniError(false);
  }, [selectedFactionMiniature]);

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
    });
  };

  if (room) {
    const isHost = Boolean(currentPlayer?.isHost);
    const minPlayers = room.teamFormat === "2v2" ? 4 : 2;
    const isFull = activePlayers.length >= 4;
    const canLaunch = isHost && activePlayers.length >= 2 && !busy;

    const factionSeenIndex: Record<string, number> = {};

    return (
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent-text)]">
              Sala de Espera Táctica
            </p>
            <h1 className="font-sheet text-2xl font-black uppercase tracking-wide text-[var(--text)] sm:text-3xl">
              Operación {room.code}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenLibrary ? (
              <button
                type="button"
                onClick={onOpenLibrary}
                className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent-text)]" />
                <span>Facciones</span>
              </button>
            ) : null}
            {onOpenHistory ? (
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
              >
                <History className="h-4 w-4 text-[var(--amber)]" />
                <span>Historial</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--danger)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--danger-text)] hover:bg-[var(--danger)] hover:text-[var(--on-accent)]"
            >
              <LogOut className="h-4 w-4" />
              <span>Salir</span>
            </button>
          </div>
        </header>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded border border-[var(--danger)] bg-[#231012] p-3.5 text-sm text-[var(--text)]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger-text)]" />
            <p>{errorMessage}</p>
          </div>
        ) : null}

        {isFull ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded border border-[var(--amber)] bg-[#221a0f] px-4 py-3 text-sm text-[var(--text)]"
          >
            <Users className="h-5 w-5 shrink-0 text-[var(--amber)]" />
            <p>
              Sala completa (4/4 jugadores). Un quinto jugador será rechazado;
              nuevos accesos solo podrán entrar como espectador.
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_1fr]">
          <aside className="clip-corner flex flex-col items-center gap-4 border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex w-full items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                <QrCode className="h-4 w-4 text-[var(--accent-text)]" />
                Acceso Rápido
              </span>
              <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-semibold uppercase text-[var(--dim)]">
                {room.mode === "complete" ? "Completo" : "Simplificado"}
              </span>
            </div>

            <div className="flex h-[212px] w-[212px] items-center justify-center rounded-md bg-[#fffaf2] p-2.5">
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

            <div className="w-full text-center">
              <p className="text-xs uppercase tracking-widest text-[var(--dim)]">
                Código de sala
              </p>
              <p className="font-sheet tabular-nums mt-1 text-4xl font-black tracking-[0.22em] text-[var(--text)]">
                {room.code}
              </p>
            </div>

            <div className="grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopy("code")}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
              >
                {copiedState === "code" ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--life)]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>Código</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleCopy("link")}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
              >
                {copiedState === "link" ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--life)]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>Enlace</span>
                  </>
                )}
              </button>
            </div>

            <dl className="grid w-full grid-cols-2 gap-2 border-t border-[var(--border)] pt-3 text-xs">
              <div className="rounded bg-[var(--bg)] p-2">
                <dt className="text-[var(--dim)]">Formato</dt>
                <dd className="mt-0.5 font-bold uppercase text-[var(--text)]">
                  {room.teamFormat === "2v2"
                    ? "2 vs 2"
                    : room.teamFormat === "ffa"
                      ? "Todos contra todos"
                      : "1 vs 1"}
                </dd>
              </div>
              <div className="rounded bg-[var(--bg)] p-2">
                <dt className="text-[var(--dim)]">Marcador VP</dt>
                <dd className="mt-0.5 font-bold uppercase text-[var(--text)]">
                  {room.vpMode === "detailed" ? "Crit/Tac/Kill" : "Simple"}
                </dd>
              </div>
            </dl>
          </aside>

          <div className="flex flex-col gap-4">
            <div className="clip-corner border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
                  Comandos Conectados ({activePlayers.length}/4)
                </h2>
                <span className="tabular-nums text-xs text-[var(--dim)]">
                  Mínimo recomendado: {minPlayers}
                </span>
              </div>

              <ul className="flex flex-col gap-3">
                {activePlayers.map((player) => {
                  const faction = factionsById[player.factionId];
                  const isRepeated =
                    (duplicateFactionCounts[player.factionId] ?? 0) > 1;
                  factionSeenIndex[player.factionId] =
                    (factionSeenIndex[player.factionId] ?? 0) + 1;
                  const repeatNum = factionSeenIndex[player.factionId];
                  const isMe = player.id === currentPlayerId;

                  return (
                    <li
                      key={player.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border)] bg-[var(--bg)] p-3"
                      style={{
                        borderLeftWidth: "4px",
                        borderLeftColor: player.colorHex,
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <LobbyPlayerAvatar player={player} faction={faction} />

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-bold text-[var(--text)]">
                              {player.displayName}
                            </span>
                            {player.isHost ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-bold text-[var(--amber)]">
                                <Crown className="h-3.5 w-3.5" />
                                Anfitrión
                              </span>
                            ) : null}
                            {isMe ? (
                              <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[11px] font-bold uppercase text-[var(--on-accent)]">
                                Tú
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--dim)]">
                            <FactionSvgIcon
                              svg={faction?.iconSvg}
                              label={faction?.name ?? player.factionId}
                              className="h-4 w-4"
                            />
                            <span className="truncate">
                              {faction?.name ?? player.factionId}
                            </span>
                            {isRepeated ? (
                              <span className="rounded border border-[var(--amber)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--amber)]">
                                Comando #{repeatNum}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {room.teamFormat === "2v2" ? (
                          isMe ? (
                            <div
                              role="group"
                              aria-label="Seleccionar equipo"
                              className="inline-flex overflow-hidden rounded border border-[var(--border)]"
                            >
                              {(["A", "B"] as const).map((group) => {
                                const selected =
                                  (player.teamGroup ??
                                    (player.teamSlot <= 2 ? "A" : "B")) ===
                                  group;
                                return (
                                  <button
                                    key={group}
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      void onChangeTeamGroup(group)
                                    }
                                    className={`min-h-[44px] px-3 text-xs font-black uppercase ${
                                      selected
                                        ? "bg-[var(--accent)] text-[var(--on-accent)]"
                                        : "bg-[var(--surface)] text-[var(--dim)]"
                                    }`}
                                  >
                                    Eq. {group}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold uppercase text-[var(--text)]">
                              Equipo{" "}
                              {player.teamGroup ??
                                (player.teamSlot <= 2 ? "A" : "B")}
                            </span>
                          )
                        ) : null}

                        <span
                          className={`rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                            player.ready
                              ? "bg-[#19321b] text-[var(--life)]"
                              : "bg-[var(--surface-2)] text-[var(--dim)]"
                          }`}
                        >
                          {player.ready ? "Listo" : "Preparando"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {spectators.length > 0 ? (
                <div className="mt-4 border-t border-[var(--border)] pt-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                    <Eye className="h-4 w-4 text-[var(--accent-text)]" />
                    Espectadores ({spectators.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {spectators.map((spec) => (
                      <span
                        key={spec.id}
                        className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--dim)]"
                      >
                        {spec.displayName}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {currentPlayer && !currentPlayer.isSpectator ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onToggleReady(!currentPlayer.ready)}
                  className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded border px-4 py-3 text-sm font-black uppercase tracking-wider transition-colors ${
                    currentPlayer.ready
                      ? "border-[var(--life)] bg-[#19321b] text-[var(--life)]"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {currentPlayer.ready
                      ? "Listo confirmado"
                      : "Marcar como Listo"}
                  </span>
                </button>
              ) : null}

              {isHost ? (
                <button
                  type="button"
                  disabled={!canLaunch}
                  onClick={() => void onLaunchVs()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 py-3 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  <span>Lanzar Pantalla VS / Empezar</span>
                </button>
              ) : (
                <div className="flex min-h-[48px] flex-1 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] px-4 text-center text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">
                  Esperando a que el anfitrión lance la partida
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const showCustomAvatarPreview =
    isRealPhoto(effectiveAvatar) && !previewImgError;

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent-text)]">
            Warhammer 40,000 Kill Team
          </p>
          <h1 className="font-sheet text-3xl font-black uppercase tracking-wider text-[var(--text)]">
            TEAM KILL · Centro de Mando
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenLibrary ? (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
            >
              <BookOpen className="h-4 w-4 text-[var(--accent-text)]" />
              <span>Biblioteca ({factions.length})</span>
            </button>
          ) : null}
          {onOpenHistory ? (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
            >
              <History className="h-4 w-4 text-[var(--amber)]" />
              <span>Historial</span>
            </button>
          ) : null}
        </div>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded border border-[var(--danger)] bg-[#231012] p-3.5 text-sm text-[var(--text)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger-text)]" />
          <p>{errorMessage}</p>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Crear o unirse a sala"
        className="grid grid-cols-2 gap-2 rounded border border-[var(--border)] bg-[var(--surface)] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={entryTab === "create"}
          onClick={() => setEntryTab("create")}
          className={`min-h-[44px] rounded text-sm font-black uppercase tracking-wider transition-colors ${
            entryTab === "create"
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "text-[var(--dim)] hover:text-[var(--text)]"
          }`}
        >
          Crear Sala
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entryTab === "join"}
          onClick={() => setEntryTab("join")}
          className={`min-h-[44px] rounded text-sm font-black uppercase tracking-wider transition-colors ${
            entryTab === "join"
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "text-[var(--dim)] hover:text-[var(--text)]"
          }`}
        >
          Unirse a Sala
        </button>
      </div>

      <form
        onSubmit={
          entryTab === "create" ? handleCreateSubmit : handleJoinSubmit
        }
        className="grid grid-cols-1 gap-5 lg:grid-cols-2"
      >
        <div className="clip-corner flex flex-col gap-4 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <h2 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
            Perfil del Jugador
          </h2>

          <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
            <span>Nombre de comandante</span>
            <input
              type="text"
              required
              maxLength={28}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej. Sargento Vance"
              className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm font-normal normal-case text-[var(--text)] focus:border-[var(--accent)]"
            />
          </label>

          {!(entryTab === "join" && isSpectator) ? (
            <>
              <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                <span>Comando / Facción</span>
                <select
                  value={factionId}
                  onChange={(e) => setFactionId(e.target.value)}
                  className="min-h-[44px] rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 pr-9 text-sm font-normal normal-case text-[var(--text)] focus:border-[var(--accent)]"
                >
                  {factions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>

              {selectedFaction ? (
                <div className="flex items-center gap-3 rounded border border-[var(--border-subtle)] bg-[#0a0807] p-2.5">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded border bg-[#121519]"
                    style={{ borderColor: colorHex }}
                  >
                    {selectedFactionMiniature && !selectedFactionMiniError ? (
                      <img
                        src={selectedFactionMiniature}
                        alt=""
                        onError={() => setSelectedFactionMiniError(true)}
                        onLoad={(e) => {
                          if (e.currentTarget.naturalWidth === 0) {
                            setSelectedFactionMiniError(true);
                          }
                        }}
                        className="h-full w-full object-contain p-0.5"
                      />
                    ) : (
                      <FactionSvgIcon
                        svg={selectedFaction.iconSvg}
                        label={selectedFaction.name}
                        className="h-9 w-9 p-1"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <FactionSvgIcon
                        svg={selectedFaction.iconSvg}
                        label={selectedFaction.name}
                        className="h-4 w-4"
                      />
                      <p className="break-words text-xs font-black uppercase leading-tight tracking-wide text-[var(--text)]">
                        {selectedFaction.name}
                      </p>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--dim)]">
                      {selectedFaction.allegiance} · {selectedFaction.teamSize}{" "}
                      agentes
                    </p>
                  </div>
                </div>
              ) : null}

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                  Color de escuadra
                </p>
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
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded border px-3 text-xs font-bold ${
                          selected
                            ? "border-[var(--text)] bg-[var(--surface-2)] text-[var(--text)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-white/30"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                Foto de perfil (opcional)
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setAvatarInputMode("upload")}
                  className={`min-h-[44px] rounded border px-3 text-xs font-bold uppercase ${
                    avatarInputMode === "upload"
                      ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                  }`}
                >
                  Archivo
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarInputMode("url")}
                  className={`min-h-[44px] rounded border px-3 text-xs font-bold uppercase ${
                    avatarInputMode === "url"
                      ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                  }`}
                >
                  URL
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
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

              {avatarInputMode === "upload" ? (
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded border border-dashed border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-bold uppercase text-[var(--dim)] hover:border-[var(--accent)] hover:text-[var(--text)]">
                  <Upload className="h-4 w-4 text-[var(--accent-text)]" />
                  <span>Subir foto</span>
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
                  aria-label="URL de foto de perfil"
                  className="min-h-[44px] min-w-[180px] flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)]"
                />
              )}

              {effectiveAvatar ? (
                <button
                  type="button"
                  onClick={handleClearCustomAvatar}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--dim)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                  <span>Usar facción</span>
                </button>
              ) : null}
            </div>

            <p className="mt-1.5 text-xs text-[var(--dim)]">
              {showCustomAvatarPreview
                ? "Foto personalizada activa."
                : "Sin foto propia: se usará el emblema y la figurita de tu facción."}
            </p>

            {uploadError ? (
              <p className="mt-1.5 text-xs text-[var(--danger-text)]">
                {uploadError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="clip-corner flex flex-col justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          {entryTab === "create" ? (
            <div className="flex flex-col gap-4">
              <h2 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
                Configuración de Partida
              </h2>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                  Modo de juego
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: "complete",
                        title: "Completo",
                        desc: "LPA, reacciones y registro",
                      },
                      {
                        id: "simplified",
                        title: "Simplificado",
                        desc: "Ágil, sin registro LPA",
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMode(item.id)}
                      aria-pressed={mode === item.id}
                      className={`flex min-h-[60px] flex-col items-start justify-center rounded border p-3 text-left ${
                        mode === item.id
                          ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                      }`}
                    >
                      <span className="text-sm font-black uppercase">
                        {item.title}
                      </span>
                      <span className="text-xs text-[var(--dim)]">
                        {item.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                  Formato de equipos
                </legend>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "duel", label: "1 vs 1" },
                      { id: "ffa", label: "Todos vs Todos" },
                      { id: "2v2", label: "2 vs 2" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTeamFormat(item.id)}
                      aria-pressed={teamFormat === item.id}
                      className={`min-h-[44px] rounded border px-2 text-xs font-black uppercase ${
                        teamFormat === item.id
                          ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                  Marcador de Puntos de Victoria (VP)
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: "detailed",
                        label: "Desglosado (Crit/Tac/Kill)",
                      },
                      { id: "simple", label: "Simple (+1 / -1)" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setVpMode(item.id)}
                      aria-pressed={vpMode === item.id}
                      className={`min-h-[44px] rounded border px-3 text-xs font-bold uppercase ${
                        vpMode === item.id
                          ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h2 className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
                Acceso a Sala Existente
              </h2>

              <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                <span>Código de sala (4 a 6 caracteres)</span>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(extractRoomCode(e.target.value))
                  }
                  placeholder="EJ. KT40K"
                  className="font-sheet tabular-nums min-h-[48px] rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-3 text-center text-2xl font-black uppercase tracking-[0.25em] text-[var(--text)] focus:border-[var(--accent)]"
                />
              </label>

              <button
                type="button"
                onClick={() => setScannerOpen((prev) => !prev)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
              >
                {scannerOpen ? (
                  <>
                    <X className="h-4 w-4 text-[var(--danger-text)]" />
                    <span>Cerrar Escaneo QR</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>Escanear QR con cámara</span>
                  </>
                )}
              </button>

              {scannerOpen ? (
                <div className="rounded border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div
                    id={scannerRegionId}
                    className="w-full overflow-hidden rounded"
                  />
                  {scannerError ? (
                    <p className="mt-2 text-xs text-[var(--danger-text)]">
                      {scannerError}
                    </p>
                  ) : (
                    <p className="mt-2 text-center text-xs text-[var(--dim)]">
                      Apunta al código QR del anfitrión.
                    </p>
                  )}
                </div>
              ) : null}

              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={isSpectator}
                  onChange={(e) => setIsSpectator(e.target.checked)}
                  className="h-5 w-5 accent-[var(--accent)]"
                />
                <span className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-[var(--dim)]" />
                  Entrar como espectador (solo lectura)
                </span>
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={busy || (entryTab === "join" && joinCode.length < 4)}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-6 py-3 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            <span>
              {busy
                ? "Conectando..."
                : entryTab === "create"
                  ? "Crear Sala y Generar QR"
                  : isSpectator
                    ? "Entrar como Espectador"
                    : "Unirse a la Sala"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
