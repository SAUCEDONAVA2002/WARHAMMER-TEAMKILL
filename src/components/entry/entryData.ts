import type { Squad } from "../../data/rosterLimits";
import type { WeaponChoices } from "../../lib/armament";
import type { FactionData, RoomMode, TeamFormat } from "../../types/game";
import type { GameModeId } from "../../lib/gameModes";

export interface PlayerProfileInput {
  displayName: string;
  avatarUrl: string;
  factionId: string;
  colorHex: string;
}

export interface MatchSettings {
  mode: RoomMode;
  teamFormat: TeamFormat;
  vpMode: "simple" | "detailed";
  physicalDice: boolean;
  gameMode: GameModeId;
}

export interface CreateRoomInput extends PlayerProfileInput, MatchSettings {
  squad: Squad;
  weaponChoices: WeaponChoices;
}

export interface JoinRoomInput extends PlayerProfileInput {
  code: string;
  isSpectator: boolean;
  squad: Squad;
  weaponChoices: WeaponChoices;
}

export interface EntryError {
  message: string;
  field: "code" | null;
}

/** Los fallos de red llegan en inglés y sin contexto: se cambian por la siguiente acción. */
export function describeError(err: unknown, fallback: string): string {
  const reason = err instanceof Error ? err.message.trim() : "";
  if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(reason)) {
    return "No hubo respuesta de la sala. Revisa tu conexión y vuelve a intentar.";
  }
  return reason || fallback;
}

export const TEAM_COLORS = [
  { hex: "#c93a08", label: "Brasa" },
  { hex: "#2f80ed", label: "Cobalto" },
  { hex: "#2e7d32", label: "Víbora" },
  { hex: "#d9822b", label: "Ámbar" },
  { hex: "#9b51e0", label: "Disformidad" },
  { hex: "#b92c32", label: "Carmesí" },
] as const;

export const DEFAULT_COLOR: string = TEAM_COLORS[0].hex;
export const DEFAULT_NAME = "Comandante";
export const NAME_MAX_LENGTH = 28;
export const ROOM_CODE_LENGTH = 6;

export const FORMAT_LABEL: Record<TeamFormat, string> = {
  duel: "1 contra 1",
  ffa: "Todos contra todos",
  "2v2": "2 contra 2",
};

export const MODE_LABEL: Record<RoomMode, string> = {
  complete: "Completo",
  simplified: "Simplificado",
};

export const VP_LABEL: Record<MatchSettings["vpMode"], string> = {
  detailed: "PV por operación",
  simple: "PV simples",
};

export const GAME_MODE_LABEL: Record<GameModeId, string> = {
  deathmatch: "Deathmatch",
  dominio: "Dominio",
  "toma-objetivo": "Toma de objetivo",
};

export const DICE_LABEL = { app: "Dados en la app", physical: "Dados físicos" } as const;

export function colorLabel(hex: string): string {
  return TEAM_COLORS.find((c) => c.hex === hex)?.label ?? "Propio";
}

export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function cleanCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, ROOM_CODE_LENGTH);
}

/** Acepta el código suelto, con guiones o el enlace de invitación completo. */
export function extractRoomCode(raw: string): string {
  const trimmed = raw.trim();
  if (URL.canParse(trimmed)) {
    const param = new URL(trimmed).searchParams.get("room");
    if (param) return cleanCode(param);
  }
  return cleanCode(trimmed);
}

export function buildShareUrl(code: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set("room", code);
  return url.toString();
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Sin permiso de portapapeles se intenta la copia por selección.
    }
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
}

export function isRealPhoto(url: string | undefined | null): url is string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return trimmed.length > 0 && !trimmed.startsWith("data:image/svg+xml");
}

export function isCleanPortraitUrl(url: string | undefined | null): url is string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return (
    trimmed.length > 0 &&
    !trimmed.includes("/factions/") &&
    !trimmed.includes("reglas-breves")
  );
}

export function leadPortrait(faction?: FactionData): string {
  const lead = faction?.operatives[0]?.portraitUrl;
  if (isCleanPortraitUrl(lead)) return lead;
  return faction?.heroImages.find(isCleanPortraitUrl) ?? "";
}

const AVATAR_SIZE_PX = 128;

export async function compressAvatar(file: File, sizePx = AVATAR_SIZE_PX): Promise<string> {
  const source = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = source;
    await img.decode().catch(() => {
      throw new Error("Esa imagen no se puede leer. Prueba con otra foto en JPG o PNG.");
    });
    const scale = Math.min(1, sizePx / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Este navegador no puede preparar la foto. Usa un enlace.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(source);
  }
}

const PROFILE_KEY = "kt_entry_profile";

export function loadProfile(factions: FactionData[]): PlayerProfileInput {
  const fallback: PlayerProfileInput = {
    displayName: DEFAULT_NAME,
    avatarUrl: "",
    factionId: factions[0]?.id ?? "",
    colorHex: DEFAULT_COLOR,
  };
  try {
    const stored = JSON.parse(window.localStorage.getItem(PROFILE_KEY) ?? "null") as
      | Partial<Record<keyof PlayerProfileInput, unknown>>
      | null;
    if (!stored) return fallback;
    return {
      displayName:
        typeof stored.displayName === "string"
          ? stored.displayName.slice(0, NAME_MAX_LENGTH)
          : fallback.displayName,
      avatarUrl: typeof stored.avatarUrl === "string" ? stored.avatarUrl : "",
      factionId: factions.some((f) => f.id === stored.factionId)
        ? String(stored.factionId)
        : fallback.factionId,
      colorHex: TEAM_COLORS.some((c) => c.hex === stored.colorHex)
        ? String(stored.colorHex)
        : fallback.colorHex,
    };
  } catch {
    return fallback;
  }
}

export function saveProfile(profile: PlayerProfileInput): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Sin almacenamiento (modo privado o lleno) solo se pierde el recuerdo del perfil.
  }
}
