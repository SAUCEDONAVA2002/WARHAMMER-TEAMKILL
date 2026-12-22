const SESSION_KEY = "kt_active_room_session";

export interface StoredSession {
  roomCode: string;
  playerId: string;
}

export function loadStoredSession(): StoredSession | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SESSION_KEY) ?? "null") as
      | Partial<Record<keyof StoredSession, unknown>>
      | null;
    if (typeof parsed?.roomCode !== "string" || parsed.roomCode.length < 4) return null;
    if (typeof parsed.playerId !== "string" || !parsed.playerId) return null;
    return { roomCode: parsed.roomCode.trim().toUpperCase(), playerId: parsed.playerId };
  } catch {
    return null;
  }
}

export function saveStoredSession(session: StoredSession | null): void {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Sin almacenamiento la partida sigue; solo no se podrá retomar al recargar.
  }
}

/** Conserva el estado del historial solo si no cambia de pantalla. */
export function syncRoomParamInUrl(roomCode: string | null): void {
  const url = new URL(window.location.href);
  if (roomCode) url.searchParams.set("room", roomCode);
  else url.searchParams.delete("room");
  window.history.replaceState(null, "", url);
}
