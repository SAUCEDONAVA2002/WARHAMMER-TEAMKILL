import { useCallback, useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { FACTIONS, getFactionById } from "./data/factions";
import { FACTION_IMAGES_MANIFEST } from "./data/factionImagesManifest";
import { img } from "./data/images";
import { CORE_ACTIONS, QUICK_RULES_SECTIONS, WEAPON_RULE_GLOSSARY, lookupWeaponRule } from "./data/glossary";
import type { FactionData, FactionPloy, OperativeTemplate, WeaponProfile } from "./types/game";

const FIELDS = actionFields<typeof Actions>();

/* ---------- Estado de partida (se sincroniza entre jugadores) ---------- */

/* Orden del agente (marcador oficial Kill Team): Oculto = ojo cerrado/tachado,
   En guardia = ojo abierto con mira. Se elige al activar y se sincroniza. */
type OpOrder = "conceal" | "engage";
interface OpState {
  uid: string; templateId: string; damage: number; activated: boolean; reacted: boolean;
  order?: OpOrder;
}
interface PlayerState {
  id: string; name: string; factionId: string; color: string; ready: boolean;
  cp: number; crit: number; tac: number; kill: number; ops: OpState[];
}
interface DiceEvent { by: string; label: string; attack: number[]; defense: number[]; text: string; at: number }
/* Iniciativa de cada ronda: todos tiran su dado, el ganador elige quién empieza. */
interface InitiativeState {
  round: number;
  rolls: Record<string, number>;
  winnerId: string | null;
  done: boolean;
}
/* Deshacer sincronizado: foto del estado anterior al último cambio
   (daño/PV/PM/checks/orden/combate), sin anidar fotos dentro de fotos. */
interface UndoState { label: string; byName: string; at: number; snapshot: string }
interface RoomState {
  status: "lobby" | "vs" | "playing" | "finished";
  hostId: string; players: PlayerState[]; round: number;
  phase: "Estrategia" | "Tiroteo"; turnPlayerId: string;
  log: string[]; lastDice: DiceEvent | null; createdAt: number;
  initiative?: InitiativeState | null;
  undo?: UndoState | null;
}

const SQUAD_COLORS = [
  { name: "Brasa", hex: "#e63e00" }, { name: "Cobalto", hex: "#2f7fe0" },
  { name: "Vípera", hex: "#1faa59" }, { name: "Ámbar", hex: "#e89b1c" },
  { name: "Disformidad", hex: "#9b4de0" }, { name: "Carmesí", hex: "#d92b3a" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const uid = () => Math.random().toString(36).slice(2, 10);
const d6 = () => 1 + Math.floor(Math.random() * 6);
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const orderOf = (op: OpState): OpOrder => op.order ?? "conceal";
const orderLabel = (order: OpOrder) => (order === "engage" ? "En guardia" : "Oculto");
/* Log automático de partida: todo cambio relevante deja su línea solo. */
function pushLog(d: RoomState, line: string) {
  d.log = [line, ...d.log].slice(0, 60);
}

function templateOf(player: PlayerState, op: OpState): OperativeTemplate | undefined {
  return getFactionById(player.factionId)?.operatives.find((t) => t.id === op.templateId);
}
function factionImage(faction: FactionData): string | undefined {
  const first = (FACTION_IMAGES_MANIFEST[faction.id] ?? [])[0] ?? faction.operatives[0]?.portraitUrl;
  return img(first);
}
function defaultCounts(faction: FactionData): Record<string, number> {
  const counts: Record<string, number> = {};
  let total = 0;
  for (const t of faction.operatives) {
    if (total >= faction.teamSize) break;
    counts[t.id] = 1; total += 1;
  }
  const filler = faction.operatives[faction.operatives.length - 1];
  while (total < faction.teamSize && filler) {
    counts[filler.id] = (counts[filler.id] ?? 0) + 1; total += 1;
  }
  return counts;
}
function buildPlayer(name: string, factionId: string, color: string, counts: Record<string, number>): PlayerState {
  const ops: OpState[] = [];
  for (const [templateId, n] of Object.entries(counts)) {
    for (let i = 0; i < n; i++) ops.push({ uid: uid(), templateId, damage: 0, activated: false, reacted: false, order: "conceal" });
  }
  return { id: uid(), name: name.trim() || "Comandante", factionId, color, ready: false, cp: 2, crit: 0, tac: 0, kill: 0, ops };
}

// Nombres únicos por sala: si ya hay un «Comandante», el siguiente entra como
// «Comandante 2» (luego 3, 4…), sin bloquear la entrada ni pedir otro nombre.
function uniqueName(desired: string, players: PlayerState[]): string {
  const base = desired.trim() || "Comandante";
  const taken = new Set(players.map((p) => norm(p.name)));
  if (!taken.has(norm(base))) return base;
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const candidate = `${base.slice(0, 40 - suffix.length).trimEnd()}${suffix}`;
    if (!taken.has(norm(candidate))) return candidate;
  }
}
// Salas creadas antes de esta regla pueden traer nombres repetidos: se
// desambiguan en orden de entrada (el primero conserva su nombre) y el cambio
// se persiste en el siguiente guardado de cualquiera de los jugadores.
function dedupeNames(state: RoomState): RoomState {
  const seen: PlayerState[] = [];
  for (const p of state.players) { p.name = uniqueName(p.name, seen); seen.push(p); }
  return state;
}

// Nombre corto REAL para el scorebug (sin puntos suspensivos): máximo 12
// caracteres; si el nombre es más largo se abrevia a la primera palabra
// (conservando el sufijo numérico de desambiguación, p. ej. «Comandante 2»
// cabe entero y «Alejandro Magno 2» queda «Alejandro 2»). El nombre completo
// sigue en el aria-label y en el bottom sheet del marcador.
function shortName(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length <= 12) return clean;
  const words = clean.split(" ");
  const first = words[0] ?? clean;
  const last = words[words.length - 1] ?? "";
  const suffix = words.length > 1 && /^\d+$/.test(last) ? ` ${last}` : "";
  return `${first.slice(0, 12 - suffix.length)}${suffix}`;
}
// Tamaño del nombre en el scorebug según su longitud, para que quepa entero
// en el ancho útil del lado (~67px a 320px de pantalla) sin truncar:
// «Comandante» (10) va a 14px; uno de 12 caracteres baja a 11px.
function scoreNameFontSize(name: string): number {
  return clamp(Math.floor(132 / Math.max(1, shortName(name).length)), 11, 14);
}

/* ---------- Piezas visuales ---------- */

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`hud-panel min-w-0 w-full border border-[var(--border)] p-4 ${className}`}>{children}</section>;
}
function BigButton({ children, onClick, disabled, tone = "accent", ariaLabel }: {
  children: ReactNode; onClick: () => void; disabled?: boolean; tone?: "accent" | "ghost" | "danger"; ariaLabel?: string;
}) {
  const cls = tone === "accent"
    ? "bg-[var(--accent)] text-black border-[var(--accent)]"
    : tone === "danger"
      ? "bg-transparent text-[var(--danger)] border-[var(--danger)]"
      : "bg-[var(--surface2)] text-[var(--text)] border-[var(--border)]";
  return (
    <button type="button" aria-label={ariaLabel} disabled={disabled} onClick={onClick}
      className={`hud-cut-sm border px-4 py-3 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-wide disabled:opacity-40 ${cls}`}>
      {children}
    </button>
  );
}
function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.14em] text-[var(--dim)]">{children}</span>;
}

/* Glifos oficiales de orden Kill Team, dibujados en SVG (sin asset):
   En guardia = ojo abierto con mira; Oculto = ojo cerrado/tachado.
   Los mismos en tarjeta, ficha y selector. */
function OrderIcon({ order, className = "h-5 w-5" }: { order: OpOrder; className?: string }) {
  if (order === "engage") {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
        <path d="M2.5 12 Q12 4.5 21.5 12 Q12 19.5 2.5 12 Z" />
        <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
        <path d="M12 1.8 V4.6 M12 19.4 V22.2 M1.8 12 H4.2 M19.8 12 H22.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <path d="M2.5 12 Q12 4.5 21.5 12 Q12 19.5 2.5 12 Z" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M4 20.5 L20 3.5" strokeWidth="2.4" />
    </svg>
  );
}

/* Chip de orden sobre el retrato de la tarjeta (como el marcador junto a la
   mini en mesa). Si es editable, tocarlo abre el selector de orden. */
function OrderChip({ order, role, onPick }: { order: OpOrder; role: string; onPick?: () => void }) {
  const cls = `absolute right-1.5 top-1.5 z-10 flex items-center gap-1 px-1.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] ring-1 ${
    order === "engage"
      ? "bg-[var(--accent)] text-black ring-[var(--accent)]"
      : "bg-black/80 text-[#9fc3e8] ring-[#9fc3e8]/70"
  }`;
  const content = (
    <>
      <OrderIcon order={order} className="h-4 w-4" />
      {order === "engage" ? "Guardia" : "Oculto"}
    </>
  );
  if (!onPick) {
    return <span key={order} className={`${cls} order-pop`} aria-label={`Orden de ${role}: ${orderLabel(order)}`}>{content}</span>;
  }
  return (
    <button key={order} type="button" onClick={onPick}
      aria-label={`Orden de ${role}: ${orderLabel(order)}. Toca para cambiarla`}
      className={`${cls} order-pop min-h-9`}>
      {content}
    </button>
  );
}

/* Selector de orden al activar (y al tocar el chip): dos opciones grandes
   con el mismo glifo de la tarjeta y la ficha. */
function OrderPicker({ role, current, activating, onChoose, onCancel }: {
  role: string; current: OpOrder; activating: boolean;
  onChoose: (order: OpOrder) => void; onCancel: () => void;
}) {
  const option = (order: OpOrder, hint: string) => (
    <button key={order} type="button" onClick={() => onChoose(order)}
      aria-label={`Orden ${orderLabel(order)} para ${role}`}
      aria-pressed={current === order}
      className={`hud-cut flex min-h-16 flex-col items-center justify-center gap-0.5 border-2 px-2 py-2 text-center ${
        order === "engage"
          ? "border-[var(--accent)] bg-[#2a1608] text-[var(--accent)]"
          : "border-[#9fc3e8]/70 bg-[#0d1622] text-[#9fc3e8]"
      } ${current === order ? "ring-2 ring-[var(--text)]" : ""}`}>
      <OrderIcon order={order} className="h-7 w-7" />
      <span className="font-[family-name:var(--font-condensed)] text-lg font-bold uppercase leading-none text-[var(--text)]">
        {orderLabel(order)}
      </span>
      <span className="text-[11px] leading-tight text-[var(--dim)]">{hint}</span>
    </button>
  );
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end bg-black/75 sm:items-center sm:justify-center" role="dialog"
      aria-label={`Elegir orden de ${role}`}>
      <button type="button" aria-label="Cancelar elección de orden" onClick={onCancel} className="absolute inset-0 h-full w-full cursor-default" />
      <div className="sheet-enter relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--bg)] p-3 pb-safe-offset-4 sm:rounded-3xl">
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-[var(--border)]" aria-hidden />
        <h3 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none break-words">
          {activating ? `Activar · ${role}` : `Orden · ${role}`}
        </h3>
        <p className="mt-0.5 text-sm text-[var(--dim)] break-words">
          {activating ? "Elige la orden con la que se activa este agente:" : "Elige la orden de este agente:"}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {option("engage", "Puede disparar y cargar; queda expuesto.")}
          {option("conceal", "No puede ser objetivo de disparo a distancia.")}
        </div>
        <div className="mt-2">
          <BigButton tone="ghost" onClick={onCancel}>Cancelar</BigButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Caras del cubo (opuestas suman 7) y rotación final para mostrar cada valor.
const DIE_FACES: { value: number; transform: string }[] = [
  { value: 1, transform: "rotateY(0deg) translateZ(24px)" },
  { value: 6, transform: "rotateY(180deg) translateZ(24px)" },
  { value: 3, transform: "rotateY(90deg) translateZ(24px)" },
  { value: 4, transform: "rotateY(-90deg) translateZ(24px)" },
  { value: 2, transform: "rotateX(90deg) translateZ(24px)" },
  { value: 5, transform: "rotateX(-90deg) translateZ(24px)" },
];
const DIE_ROTATION: Record<number, [number, number]> = {
  1: [-18, -24], 2: [-108, -24], 3: [-18, -114], 4: [-18, 66], 5: [72, -24], 6: [-18, 156],
};
function Die({ value, color, delay = 0, dimmed = false, size = 56, highlight }: {
  value: number; color: string; delay?: number; dimmed?: boolean; size?: number;
  highlight?: "success" | "crit" | "fail";
}) {
  const [rx, ry] = DIE_ROTATION[value] ?? [-18, -24];
  const scale = size / 56;
  return (
    <div role="img" aria-label={`Dado ${value}${highlight === "crit" ? " crítico" : highlight === "success" ? " éxito" : ""}`}
      className={`shrink-0 ${highlight === "crit" ? "die-crit" : highlight === "success" ? "die-success" : ""}`}
      style={{ width: size, height: size, perspective: 420 * scale, opacity: dimmed || highlight === "fail" ? 0.45 : 1 }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: 56, height: 56 }}>
      <div className="dice-tumble relative" style={{
        width: 48, height: 48, margin: 4, transformStyle: "preserve-3d",
        ["--rx" as string]: `${rx}deg`, ["--ry" as string]: `${ry}deg`,
        transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, animationDelay: `${delay}ms`,
      }}>
        {DIE_FACES.map((face) => (
          <div key={face.value} aria-hidden className="absolute inset-0 grid grid-cols-3 grid-rows-3 rounded-[9px] p-1.5 ring-1 ring-black/60"
            style={{ background: color, transform: face.transform, backfaceVisibility: "hidden", boxShadow: "inset 0 0 12px rgba(0,0,0,0.45)" }}>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="flex items-center justify-center">
                {(PIPS[face.value] ?? []).includes(i) && <span className="h-2 w-2 rounded-full bg-white shadow" />}
              </span>
            ))}
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}

/* Arma como tarjeta de habilidad (ref. 8): icono en marco octogonal,
   cifras HUD y reglas tocables que se despliegan. */
function WeaponLine({ weapon }: { weapon: WeaponProfile }) {
  const [openRule, setOpenRule] = useState<string | null>(null);
  return (
    <div className="hud-panel hud-cut-sm border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="hud-octagon grid h-11 w-11 shrink-0 place-items-center bg-[#2a1608] text-xl text-[var(--accent)] ring-1 ring-[var(--accent)]/60">
          {weapon.kind === "ranged" ? "⌖" : "⚔"}
        </span>
        <p className="min-w-0 flex-1 text-sm font-semibold break-words">
          {weapon.name}
          <span className="block font-mono text-xs text-[var(--accent)]">
            ATK {weapon.atk} · Imp {weapon.hit}+ · Daño {weapon.dmgNormal}/{weapon.dmgCrit}
          </span>
        </p>
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--dim)]">
          {weapon.kind === "ranged" ? "Distancia" : "Cuerpo a cuerpo"}
        </span>
      </div>
      {weapon.rules.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {weapon.rules.map((rule) => {
            return (
              <button key={rule} type="button" aria-expanded={openRule === rule}
                onClick={() => setOpenRule(openRule === rule ? null : rule)}
                className="min-h-11 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--dim)]">
                {rule}
              </button>
            );
          })}
        </div>
      )}
      {openRule && lookupWeaponRule(openRule) && (
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)] break-words">
          <strong className="text-[var(--text)]">{lookupWeaponRule(openRule)?.entry.patternHint}:</strong>{" "}
          {lookupWeaponRule(openRule)?.entry.officialRule}
        </p>
      )}
    </div>
  );
}

/* ---------- App ---------- */

type Screen = "home" | "library" | "rules" | "room";
const LS_KEY = "kt-room-v1";
const LS_IDS_KEY = "kt-room-ids-v1";
function storedPlayerId(code: string): string {
  try {
    const map = JSON.parse(localStorage.getItem(LS_IDS_KEY) ?? "{}") as Record<string, string>;
    return map[code] ?? "";
  } catch { return ""; }
}
function rememberPlayerId(code: string, pid: string) {
  try {
    const map = JSON.parse(localStorage.getItem(LS_IDS_KEY) ?? "{}") as Record<string, string>;
    map[code] = pid;
    localStorage.setItem(LS_IDS_KEY, JSON.stringify(map));
  } catch { /* noop */ }
}

export function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [roomCode, setRoomCode] = useState<string>("");
  const [playerId, setPlayerId] = useState<string>("");
  const [room, setRoom] = useState<RoomState | null>(null);
  const versionRef = useRef(0);
  const roomRef = useRef<RoomState | null>(null);
  const [notice, setNotice] = useState("");

  const applyRoom = useCallback((state: RoomState, version: number) => {
    const clean = dedupeNames(state);
    roomRef.current = clean; versionRef.current = version; setRoom(clean);
  }, []);

  // Reanudar sala guardada
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_KEY) ?? "null") as { code: string; playerId: string } | null;
      if (!saved) return;
      void api.getRoom({ code: saved.code }).then((res) => {
        if (res.ok && res.state) {
          const state = JSON.parse(res.state) as RoomState;
          if (state.players.some((p) => p.id === saved.playerId)) {
            setRoomCode(saved.code); setPlayerId(saved.playerId); applyRoom(state, res.version); setScreen("room");
          }
        }
      }).catch(() => {});
    } catch { /* sin sala previa */ }
  }, [applyRoom]);

  // Sincronización por sondeo
  useEffect(() => {
    if (!roomCode || screen === "home") return;
    const timer = setInterval(() => {
      void api.getRoom({ code: roomCode }).then((res) => {
        if (res.ok && res.state && res.version > versionRef.current) {
          applyRoom(JSON.parse(res.state) as RoomState, res.version);
        }
      }).catch(() => {});
    }, 2500);
    return () => clearInterval(timer);
  }, [roomCode, screen, applyRoom]);

  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const save = useCallback((
    mutate: (draft: RoomState) => void,
    opts?: { undoLabel?: string },
  ): Promise<void> => {
    // Cola de guardados: toques rápidos (daño, checks, marcador) se aplican
    // en orden sobre el estado más reciente, sin pisarse entre sí.
    const run = async () => {
      if (!roomRef.current || !roomCode) return;
      for (let attempt = 0; attempt < 4; attempt++) {
        const current = roomRef.current;
        if (!current) return;
        const draft = JSON.parse(JSON.stringify(current)) as RoomState;
        mutate(draft);
        if (opts?.undoLabel) {
          // Foto anterior al cambio (sin su propio undo, para no anidar):
          // deshacer restaura exactamente este estado en toda la sala.
          const before = JSON.parse(JSON.stringify(current)) as RoomState;
          delete before.undo;
          draft.undo = {
            label: opts.undoLabel,
            byName: current.players.find((p) => p.id === playerId)?.name ?? "—",
            at: Date.now(),
            snapshot: JSON.stringify(before),
          };
        }
        applyRoom(draft, versionRef.current);
        try {
          const res = await api.saveRoom({
            code: roomCode, state: JSON.stringify(draft),
            baseVersion: versionRef.current, status: draft.status,
          });
          if (res.ok) { versionRef.current = res.version; return; }
          if (res.state) {
            // El rival guardó primero: se toma su estado y se reaplica este
            // mismo cambio encima, sin perderlo ni pisar el suyo.
            applyRoom(JSON.parse(res.state) as RoomState, res.version);
            continue;
          }
          setNotice(res.error ?? "No se pudo guardar.");
          return;
        } catch (e) {
          setNotice(`No se pudo guardar: ${e instanceof Error ? e.message : "sin conexión"}. Reintenta.`);
          return;
        }
      }
      setNotice("La sala está muy activa; repite tu último cambio si no se ve.");
    };
    saveQueueRef.current = saveQueueRef.current.then(run, run);
    return saveQueueRef.current;
  }, [roomCode, applyRoom, playerId]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 7000);
    return () => clearTimeout(t);
  }, [notice]);

  const enterRoom = (code: string, pid: string, state: RoomState, version: number) => {
    setNotice("");
    setRoomCode(code); setPlayerId(pid); applyRoom(state, version); setScreen("room");
    rememberPlayerId(code, pid);
    try { localStorage.setItem(LS_KEY, JSON.stringify({ code, playerId: pid })); } catch { /* noop */ }
  };
  const leaveRoom = () => {
    setScreen("home"); setRoom(null); roomRef.current = null; setRoomCode(""); setPlayerId("");
    try { localStorage.removeItem(LS_KEY); } catch { /* noop */ }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full min-w-0 max-w-3xl overflow-x-clip px-4 pb-safe-offset-6 pt-4">
        {notice && (
          <div role="alert" className="fixed inset-x-3 bottom-safe-offset-24 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-lg border-2 border-[var(--accent)] bg-[#2a1608] px-4 py-3 shadow-2xl">
            <p className="min-w-0 flex-1 text-sm font-semibold break-words">{notice}</p>
            <button type="button" onClick={() => setNotice("")} aria-label="Cerrar aviso"
              className="shrink-0 rounded-md border border-[var(--accent)] px-3 py-1.5 font-bold text-[var(--accent)]">Cerrar</button>
          </div>
        )}
        {screen === "home" && (
          <HomeScreen
            onEnter={enterRoom}
            onLibrary={() => setScreen("library")}
            onRules={() => setScreen("rules")}
            setNotice={setNotice}
          />
        )}
        {screen === "library" && <LibraryScreen onBack={() => setScreen(room ? "room" : "home")} />}
        {screen === "rules" && <RulesScreen onBack={() => setScreen(room ? "room" : "home")} />}
        {screen === "room" && room && (
          <RoomScreen
            code={roomCode} room={room} playerId={playerId} save={save}
            onLeave={leaveRoom}
            setNotice={setNotice}
          />
        )}
        {screen === "room" && !room && <p className="py-16 text-center text-[var(--dim)]">Cargando sala…</p>}
      </main>
    </div>
  );
}

/* ---------- Principal ---------- */

function HomeScreen({ onEnter, onLibrary, onRules, setNotice }: {
  onEnter: (code: string, pid: string, state: RoomState, version: number) => void;
  onLibrary: () => void; onRules: () => void; setNotice: (s: string) => void;
}) {
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState(() => { try { return localStorage.getItem("kt-name") || "Comandante"; } catch { return "Comandante"; } });
  const [factionId, setFactionId] = useState("deathwatch");
  const [color, setColor] = useState(SQUAD_COLORS[0]?.hex ?? "#e63e00");
  const [counts, setCounts] = useState<Record<string, number>>(() => defaultCounts(getFactionById("deathwatch") ?? (FACTIONS[0] as FactionData)));
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [pickingFaction, setPickingFaction] = useState(false);
  const [step, setStep] = useState(1);
  const faction = getFactionById(factionId) ?? (FACTIONS[0] as FactionData);
  const totalAgents = Object.values(counts).reduce((a, b) => a + b, 0);
  const history = useQuery({ queryKey: ["rooms"], queryFn: () => api.listRooms({ limit: 8 }) });

  const pickFaction = (f: FactionData) => { setFactionId(f.id); setCounts(defaultCounts(f)); setPickingFaction(false); };

  const fail = (msg: string, focus?: "name" | "code") => {
    setFormError(msg); setNotice(msg);
    const el = focus === "name" ? nameRef.current : focus === "code" ? codeRef.current : null;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  };

  const submit = async () => {
    setFormError("");
    const cleanCode = joinCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (mode === "join" && cleanCode.length < 4) { fail("Escribe el código de la sala (6 caracteres).", "code"); return; }
    const commanderName = name.trim() || "Comandante";
    // El roster nunca bloquea: si faltan agentes se completa con el último
    // tipo y si sobran se recorta, para que el botón siempre funcione.
    const roster: Record<string, number> = { ...counts };
    let rosterTotal = Object.values(roster).reduce((a, b) => a + b, 0);
    const filler = faction.operatives[faction.operatives.length - 1];
    while (rosterTotal < faction.teamSize && filler) { roster[filler.id] = (roster[filler.id] ?? 0) + 1; rosterTotal += 1; }
    for (const t of [...faction.operatives].reverse()) {
      while (rosterTotal > faction.teamSize && (roster[t.id] ?? 0) > 0) { roster[t.id] = (roster[t.id] ?? 0) - 1; rosterTotal -= 1; }
    }
    try { localStorage.setItem("kt-name", commanderName); } catch { /* noop */ }
    setBusy(true);
    try {
      const me = buildPlayer(commanderName, factionId, color, roster);
      if (mode === "create") {
        const state: RoomState = {
          status: "lobby", hostId: me.id, players: [me], round: 1, phase: "Estrategia",
          turnPlayerId: me.id, log: [`${me.name} creó la sala con ${faction.name}.`],
          lastDice: null, createdAt: Date.now(),
        };
        const res = await api.createRoom({ state: JSON.stringify(state) });
        if (!res.ok) { fail(res.error ?? "No se pudo crear la sala. Reintenta."); return; }
        onEnter(res.code, me.id, state, res.version);
      } else {
        const code = cleanCode;
        for (let attempt = 0; attempt < 4; attempt++) {
          const res = await api.getRoom({ code });
          if (!res.ok || !res.state) { fail(res.error ?? "Sala no encontrada. Revisa el código.", "code"); return; }
          const state = dedupeNames(JSON.parse(res.state) as RoomState);
          // Si ya eras jugador de esta sala en este dispositivo con ese
          // nombre, reanudas tu lugar en vez de entrar duplicado. También
          // cuenta tu variante numerada: quien entró como «Comandante 2»
          // reanuda ese lugar aunque el formulario siga diciendo
          // «Comandante». Con un nombre distinto sí entras como otro
          // jugador (rival en el mismo teléfono).
          const mine = state.players.find((pl) => pl.id === storedPlayerId(code));
          const numberedVariant = mine
            ? norm(mine.name).startsWith(`${norm(commanderName)} `)
              && /^\d+$/.test(norm(mine.name).slice(norm(commanderName).length + 1))
            : false;
          if (mine && (norm(mine.name) === norm(commanderName) || numberedVariant)) {
            onEnter(code, mine.id, state, res.version);
            setNotice(numberedVariant
              ? `Reanudaste tu lugar como ${mine.name}.`
              : `Reanudaste tu lugar como ${mine.name}. Si eres otro jugador en este teléfono, sal y entra con otro nombre.`);
            return;
          }
          // Mismo teléfono, otro jugador de la sala: si este dispositivo ya
          // tiene un lugar en la sala y entras con el nombre exacto de otro
          // jugador, cambias a su lugar (para jugar ambos lados en un móvil).
          const switchTo = mine
            ? state.players.find((pl) => pl.id !== mine.id && norm(pl.name) === norm(commanderName))
            : undefined;
          if (switchTo) {
            onEnter(code, switchTo.id, state, res.version);
            setNotice(`Ahora juegas como ${switchTo.name}.`);
            return;
          }
          if (state.status === "finished") { fail("Esa partida ya terminó. Crea una sala nueva."); return; }
          if (state.players.length >= 4) { fail("La sala ya tiene 4 jugadores."); return; }
          if (state.players.some((pl) => pl.color === me.color)) {
            me.color = SQUAD_COLORS.find((c) => !state.players.some((pl) => pl.color === c.hex))?.hex ?? me.color;
          }
          // Nombre repetido (p. ej. dos «Comandante» por defecto): el nuevo
          // entra numerado en vez de quedar indistinguible del primero.
          me.name = uniqueName(commanderName, state.players);
          state.players.push(me);
          state.log = [`${me.name} se unió con ${faction.name}.`, ...state.log].slice(0, 40);
          const saved = await api.saveRoom({ code, state: JSON.stringify(state), baseVersion: res.version, status: state.status });
          if (saved.ok) {
            onEnter(code, me.id, state, saved.version);
            if (me.name !== commanderName) setNotice(`Ya había un ${commanderName} en la sala; entras como ${me.name}.`);
            return;
          }
          if (saved.state) continue;
          fail(saved.error ?? "No se pudo unir a la sala. Reintenta.");
          return;
        }
        fail("La sala cambió mientras te unías; toca Unirme otra vez.");
      }
    } catch (e) {
      fail(`No se pudo ${mode === "create" ? "crear" : "unir a"} la sala: ${e instanceof Error ? e.message : "sin conexión"}. Reintenta.`);
    } finally { setBusy(false); }
  };

  const steps = mode === "create" ? ["Tú", "Comando", "Agentes"] : ["Código", "Tú y comando", "Agentes"];
  const goNext = () => {
    setFormError("");
    if (mode === "join" && step === 1 && joinCode.replace(/[^A-Z0-9]/g, "").length !== 6) {
      fail("Escribe el código de la sala (6 caracteres).", "code");
      return;
    }
    setStep((v) => Math.min(3, v + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goBack = () => { setFormError(""); setStep((v) => Math.max(1, v - 1)); };

  const colorSwatches = (
    <div>
      <Label>Color de escuadra (tus dados)</Label>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Color de escuadra">
        {SQUAD_COLORS.map((c) => {
          const selected = color === c.hex;
          return (
            <button key={c.hex} type="button" aria-pressed={selected} aria-label={`Color de escuadra ${c.name}`}
              onClick={() => setColor(c.hex)}
              className={`hud-cut-sm relative flex min-h-[60px] flex-col items-center justify-center gap-1 border-2 px-1 py-1.5 ${selected ? "border-[var(--text)]" : "border-[var(--border)] opacity-75"}`}
              style={{ background: `linear-gradient(160deg, ${c.hex}, ${c.hex}99 55%, #00000088)` }}>
              <span aria-hidden className="grid h-7 w-7 grid-cols-3 grid-rows-3 rounded-md bg-black/25 p-1 ring-1 ring-white/40">
                {[0, 2, 4, 6, 8].map((i) => (
                  <span key={i} className="flex items-center justify-center">
                    <span className="h-1 w-1 rounded-full bg-white" />
                  </span>
                ))}
              </span>
              <span className="text-xs font-bold uppercase leading-none tracking-wide text-white" style={{ textShadow: "0 1px 3px rgba(0,0,0,0.8)" }}>{c.name}</span>
              {selected && (
                <span aria-hidden className="check-pop absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-[var(--text)] text-[11px] font-bold text-black">✓</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const factionCard = (compact: boolean) => (
    <div>
      <Label>Comando / facción</Label>
      <button type="button" onClick={() => setPickingFaction(true)} aria-label="Elegir facción"
        className="hud-cut relative flex w-full items-stretch gap-3 overflow-hidden border border-[var(--accent)]/70 bg-[var(--bg)] text-left">
        {factionImage(faction) && (
          <img src={factionImage(faction)} alt="" className={`${compact ? "h-24 w-[72px]" : "h-28 w-20"} shrink-0 object-cover object-top`} />
        )}
        <span className="min-w-0 flex-1 py-2.5 pr-2">
          <span className="block font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-[0.95] break-words">
            {faction.name}
          </span>
          <span className="mt-0.5 block text-xs font-bold uppercase tracking-widest text-[var(--dim)]">{faction.allegiance} · {faction.englishName}</span>
          <span className="mt-2 flex flex-wrap gap-1.5 [&>span]:whitespace-nowrap">
            <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-black">{faction.teamSize} agentes</span>
            <span className="rounded bg-[var(--surface2)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--dim)] ring-1 ring-[var(--border)]">
              {faction.hasFullDatasheets ? "Fichas completas" : "Plantilla base"}
            </span>
          </span>
        </span>
        <span aria-hidden className="flex shrink-0 flex-col items-center justify-center gap-1 border-l border-[var(--border)] bg-[var(--surface2)] px-2.5 font-[family-name:var(--font-condensed)] text-sm font-bold uppercase text-[var(--accent)]">
          Cambiar<span className="text-base leading-none">▾</span>
        </span>
      </button>
      <p className="mt-1.5 text-xs text-[var(--dim)]">Toca la tarjeta para buscar entre las {FACTIONS.length} facciones.</p>
    </div>
  );

  const nameField = (
    <label className="block">
      <Label>Nombre de comandante</Label>
      <input ref={nameRef} aria-label="Nombre de comandante" value={name} maxLength={40} autoComplete="nickname"
        onChange={(e) => { setName(e.target.value); setFormError(""); }} placeholder="Escribe tu nombre de comandante"
        className={`w-full rounded-md border bg-[var(--bg)] px-3 py-3 text-lg font-semibold ${formError && !name.trim() ? "border-[var(--danger)]" : "border-[var(--border)]"}`} />
      <span className="mt-1 block text-xs text-[var(--dim)]">Si lo dejas vacío entras como «Comandante».</span>
    </label>
  );

  return (
    <div>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-[var(--accent)]">Warhammer 40,000 · Kill Team</p>
      <h1 className="mt-1 font-[family-name:var(--font-condensed)] text-[32px] font-bold uppercase leading-[0.95] tracking-wide sm:text-5xl">
        Team Kill // Centro de mando
      </h1>
      <div className="mt-2.5 grid grid-cols-2 gap-2 [&>button]:py-2">
        <BigButton tone="ghost" onClick={onLibrary}><span className="whitespace-nowrap text-base">📖 Biblioteca ({FACTIONS.length})</span></BigButton>
        <BigButton tone="ghost" onClick={onRules}>⚖ Reglas</BigButton>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1" role="tablist" aria-label="Crear o unirse">
        {(["create", "join"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m}
            onClick={() => { setMode(m); setStep(1); setFormError(""); }}
            className={`rounded-md py-2.5 font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide ${mode === m ? "bg-[var(--accent)] text-black" : "text-[var(--dim)]"}`}>
            {m === "create" ? "Crear sala" : "Unirse a sala"}
          </button>
        ))}
      </div>

      {/* Pasos del flujo: segmentos tocables para volver a un paso anterior */}
      <ol className="mt-3 flex items-center gap-1.5" aria-label={`Paso ${step} de 3: ${steps[step - 1]}`}>
        {steps.map((label, i) => {
          const n = i + 1;
          const state = n === step ? "current" : n < step ? "done" : "todo";
          return (
            <li key={label} className="min-w-0 flex-1">
              <button type="button" disabled={n > step} onClick={() => { setFormError(""); setStep(n); }}
                aria-current={n === step ? "step" : undefined}
                aria-label={`Paso ${n}: ${label}${state === "done" ? " (completado, toca para volver)" : ""}`}
                className="w-full text-left disabled:cursor-default">
                <span aria-hidden className={`block h-1.5 ${state === "todo" ? "bg-[var(--border)]" : "bg-[var(--accent)]"}`} />
                <span className={`mt-1 flex items-center gap-1 whitespace-nowrap font-[family-name:var(--font-condensed)] text-sm font-bold uppercase leading-none tracking-wide ${state === "current" ? "text-[var(--accent)]" : state === "done" ? "text-[var(--text)]" : "text-[var(--dim)]"}`}>
                  <span aria-hidden className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] ${state === "todo" ? "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" : "bg-[var(--accent)] text-black"}`}>
                    {state === "done" ? "✓" : n}
                  </span>
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Panel className="mt-3">
        <div key={`${mode}-${step}`} className="tab-enter grid min-w-0 gap-4 [&>*]:min-w-0">
          {mode === "join" && step === 1 && (
            <>
              <div>
                <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Código de la sala</h2>
                <p className="mt-1 text-sm text-[var(--dim)] break-words">Pídele el código de 6 caracteres a quien creó la sala.</p>
              </div>
              <label className="block">
                <Label>Código de sala</Label>
                <input {...FIELDS.getRoom.code} ref={codeRef} aria-label="Código de sala" value={joinCode} autoComplete="off"
                  onChange={(e) => { setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)); setFormError(""); }} placeholder="ABC123"
                  className="hud-cut-sm w-full border-2 border-[var(--accent)]/70 bg-[var(--bg)] px-3 py-3 text-center font-mono text-3xl font-bold uppercase tracking-[0.35em]" />
                <span className="mt-1 block text-center text-xs text-[var(--dim)]">Mayúsculas y guiones dan igual: se normaliza solo.</span>
              </label>
            </>
          )}

          {mode === "create" && step === 1 && (
            <>
              <div>
                <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Tu perfil</h2>
                <p className="mt-1 text-sm text-[var(--dim)] break-words">Así te verá tu rival en la sala y en el marcador.</p>
              </div>
              {nameField}
              {colorSwatches}
            </>
          )}

          {mode === "create" && step === 2 && (
            <>
              <div>
                <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Tu comando</h2>
                <p className="mt-1 text-sm text-[var(--dim)] break-words">Elige facción; en el siguiente paso armas tu colección de minis.</p>
              </div>
              {factionCard(false)}
            </>
          )}

          {mode === "join" && step === 2 && (
            <>
              <div>
                <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Tú y tu comando</h2>
                <p className="mt-1 text-sm text-[var(--dim)] break-words">
                  Sala <strong className="font-mono text-[var(--accent)]">{joinCode}</strong> · si ya tenías lugar en ella, reanudas sin duplicarte.
                </p>
              </div>
              {nameField}
              {factionCard(true)}
              {colorSwatches}
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Tus agentes</h2>
                  <p className="font-mono text-sm font-bold" aria-label={`${totalAgents} de ${faction.teamSize} agentes en tu comando`}>
                    <span className={totalAgents === faction.teamSize ? "text-[var(--ok)]" : "text-[var(--accent)]"}>{totalAgents}</span>
                    <span className="text-[var(--dim)]">/{faction.teamSize}</span>
                  </p>
                </div>
                <p className="mt-1 text-sm text-[var(--dim)] break-words">
                  {faction.name} · colección de minis 2 por fila. Toca <strong className="text-[var(--accent)]">+</strong> y <strong>−</strong> para armar tu comando.
                  {totalAgents < faction.teamSize
                    ? ` Te faltan ${faction.teamSize - totalAgents}: si entras así, se completa solo.`
                    : totalAgents > faction.teamSize
                      ? " Sobran agentes: al entrar se recorta al tamaño del comando."
                      : " Comando completo. ✓"}
                </p>
                <span className="mt-2 flex gap-1" aria-hidden>
                  {Array.from({ length: faction.teamSize }, (_, i) => (
                    <span key={i} className={`h-2 flex-1 ${i < totalAgents ? "bg-[var(--ok)]" : "bg-[var(--border)]"}`} />
                  ))}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de minis para tu comando">
                {faction.operatives.map((t, i) => {
                  const n = counts[t.id] ?? 0;
                  return (
                    <CollectionCard key={t.id} index={i}
                      image={img(t.portraitUrl)}
                      name={t.role}
                      sub={`“${t.codename}”`}
                      subColor={color}
                      stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: t.wounds, heridasMax: t.wounds }}
                      badge={n > 0
                        ? { text: `En comando ×${n}`, className: "bg-[var(--accent)] text-black" }
                        : { text: "Disponible", className: "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" }}
                      cornerIcon={t.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
                      chip={String(t.wounds)}
                      progress={{ value: t.wounds, max: t.wounds, color: "var(--ok)" }}
                      selected={n > 0}
                      borderColor={n > 0 ? "var(--accent)" : undefined}
                      dimmed={n === 0}
                      footer={(
                        <div className="grid grid-cols-3 items-stretch border-t border-[var(--border)] bg-black/35">
                          <button type="button" aria-label={`Quitar ${t.role}`} disabled={n === 0}
                            onClick={() => setCounts((c) => ({ ...c, [t.id]: Math.max(0, n - 1) }))}
                            className="min-h-11 py-2 text-lg font-bold disabled:opacity-30">−</button>
                          <span className="grid place-items-center border-x border-[var(--border)] font-mono text-base font-bold text-[var(--accent)]"
                            aria-label={`Cantidad de ${t.role}`}>{n}</span>
                          <button type="button" aria-label={`Añadir ${t.role}`} disabled={totalAgents >= faction.teamSize}
                            onClick={() => setCounts((c) => ({ ...c, [t.id]: n + 1 }))}
                            className="min-h-11 py-2 text-lg font-bold text-[var(--accent)] disabled:opacity-30">+</button>
                        </div>
                      )}
                    />
                  );
                })}
              </div>
            </>
          )}

          {formError && (
            <p role="alert" className="rounded-md border-2 border-[var(--danger)] bg-[#2a0d0e] px-3 py-2.5 font-semibold break-words">
              ⚠ {formError}
            </p>
          )}
        </div>
      </Panel>

      {/* CTA único del flujo, siempre a la vista en zona de pulgar */}
      <div className="sticky bottom-safe-offset-3 z-20 mt-3 flex gap-2 border border-[var(--border)] bg-[var(--bg)]/95 p-2 shadow-[0_12px_28px_rgba(0,0,0,0.6)] backdrop-blur">
        {step > 1 && (
          <button type="button" onClick={goBack} aria-label={`Volver al paso ${step - 1}: ${steps[step - 2]}`}
            className="hud-cut-sm shrink-0 border border-[var(--border)] bg-[var(--surface2)] px-4 py-3 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-wide">
            ← Atrás
          </button>
        )}
        <div className="min-w-0 flex-1 [&>button]:w-full">
          {step < 3 ? (
            <BigButton onClick={goNext}>
              Siguiente: {steps[step]} →
            </BigButton>
          ) : (
            <BigButton disabled={busy} onClick={() => void submit()}>
              {busy ? "Un momento…" : mode === "create" ? "Crear sala y esperar rival" : `Unirme a la sala ${joinCode}`}
            </BigButton>
          )}
        </div>
      </div>
      {step === 3 && (
        <p className="mt-2 text-center text-xs text-[var(--dim)] break-words">
          {name.trim() || "Comandante"} · {faction.name} · {totalAgents}/{faction.teamSize} agentes
          {mode === "join" ? ` · sala ${joinCode}` : " · se genera un código para tu rival"}
        </p>
      )}

      {step === 1 && (history.data?.rooms.length ?? 0) > 0 && (
        <Panel className="mt-4">
          <h2 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">Salas recientes</h2>
          <p className="mt-0.5 text-xs text-[var(--dim)]">Toca una para reanudarla o unirte con su código.</p>
          <ul className="mt-2 grid gap-2">
            {history.data?.rooms.map((r) => {
              let label = r.code;
              try {
                const s = dedupeNames(JSON.parse(r.state) as RoomState);
                label = s.players.map((p) => `${p.name} (${getFactionById(p.factionId)?.name ?? p.factionId})`).join(" vs ");
              } catch { /* estado ilegible */ }
              return (
                <li key={r.code}>
                  <button type="button" onClick={() => { setMode("join"); setJoinCode(r.code); setFormError(""); setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    aria-label={`Usar sala ${r.code}: ${label}`}
                    className="flex w-full items-center justify-between gap-3 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-left">
                    <span className="min-w-0">
                      <span className="block break-words text-sm font-semibold">{label}</span>
                      <span className="block text-xs text-[var(--dim)]">
                        {new Date(r.updatedAt).toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} · {r.status === "finished" ? "Terminada" : r.status === "lobby" ? "En sala" : "En partida"}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono font-bold text-[var(--accent)]">{r.code}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      {pickingFaction && (
        <FactionPicker onPick={pickFaction} onClose={() => setPickingFaction(false)} currentId={factionId} />
      )}
    </div>
  );
}

function FactionPicker({ onPick, onClose, currentId }: {
  onPick: (f: FactionData) => void; onClose: () => void; currentId: string;
}) {
  const [q, setQ] = useState("");
  const [allegiance, setAllegiance] = useState("Todas");
  const [onlyFull, setOnlyFull] = useState(false);
  const list = useMemo(() => FACTIONS.filter((f) =>
    (allegiance === "Todas" || f.allegiance === allegiance) &&
    (!onlyFull || f.hasFullDatasheets) &&
    (!q.trim() || norm(`${f.name} ${f.englishName} ${f.allegiance}`).includes(norm(q.trim()))),
  ), [q, allegiance, onlyFull]);
  const countOf = (a: string) => a === "Todas" ? FACTIONS.length : FACTIONS.filter((f) => f.allegiance === a).length;
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/70 sm:items-center sm:justify-center" role="dialog" aria-label="Elegir facción">
      <button type="button" aria-label="Cerrar selector de facción" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <div className="sheet-enter relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border)] bg-[var(--bg)] sm:rounded-2xl">
        <div className="border-b border-[var(--border)] bg-[var(--surface)] p-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none">Elige tu facción</h2>
              <p className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[var(--accent)]">
                {list.length} de {FACTIONS.length} · toca una tarjeta
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar selector de facción"
              className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] text-lg font-bold text-[var(--dim)]">✕</button>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <span aria-hidden className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" />
              </svg>
            </span>
            <input aria-label="Buscar facción" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar: kasrkin, vigías, necrones…"
              className="min-h-11 min-w-0 flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5" />
            {q && (
              <button type="button" aria-label="Limpiar búsqueda de facción" onClick={() => setQ("")}
                className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] font-bold text-[var(--dim)]">✕</button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar facciones">
            {["Todas", "Imperium", "Caos", "Xenos"].map((a) => (
              <button key={a} type="button" aria-pressed={allegiance === a} onClick={() => setAllegiance(a)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-sm font-bold ${allegiance === a ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"}`}>
                {a} <span className="font-mono text-xs opacity-75">{countOf(a)}</span>
              </button>
            ))}
            <button type="button" aria-pressed={onlyFull} onClick={() => setOnlyFull((v) => !v)}
              className={`min-h-9 rounded-full border px-3 py-1.5 text-sm font-bold ${onlyFull ? "border-[var(--ok)] bg-[var(--ok)] text-black" : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"}`}>
              ★ Fichas completas
            </button>
          </div>
        </div>
        <div className="overflow-y-auto p-4 pb-safe-offset-4">
          {list.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-[var(--dim)] break-words">Sin facciones con ese filtro{q.trim() ? ` para “${q.trim()}”` : ""}.</p>
              <button type="button" onClick={() => { setQ(""); setAllegiance("Todas"); setOnlyFull(false); }}
                className="mt-3 rounded-md border border-[var(--accent)] px-4 py-2.5 font-bold text-[var(--accent)]">
                Quitar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de facciones">
              {list.map((f, i) => (
                <CollectionCard key={f.id} index={i}
                  image={factionImage(f)}
                  name={f.name}
                  sub={`${f.englishName} · ${f.hasFullDatasheets ? "Fichas completas" : "Plantilla base"}`}
                  badge={{ text: f.id === currentId ? "Elegida ✓" : f.allegiance, className: f.id === currentId || f.hasFullDatasheets ? "bg-[var(--accent)] text-black" : "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" }}
                  cornerIcon="⌖"
                  chip={String(f.teamSize)}
                  chipText="agentes"
                  selected={f.id === currentId}
                  borderColor={f.id === currentId ? "var(--accent)" : undefined}
                  ariaLabel={`Elegir facción ${f.name}`}
                  onOpen={() => onPick(f)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Sala: lobby, VS y tablero ---------- */

type SaveFn = (mutate: (draft: RoomState) => void, opts?: { undoLabel?: string }) => Promise<void>;

function RoomScreen({ code, room, playerId, save, onLeave, setNotice }: {
  code: string; room: RoomState; playerId: string; save: SaveFn;
  onLeave: () => void; setNotice: (s: string) => void;
}) {
  const me = room.players.find((p) => p.id === playerId);
  const rivals = room.players.filter((p) => p.id !== playerId);
  const [showVs, setShowVs] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<PlayTab>("comando");
  const [masView, setMasView] = useState<"menu" | "biblioteca">("menu");
  const [confirm, setConfirm] = useState<"endRound" | "finish" | null>(null);
  const [teamSearch, setTeamSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [scoreEditOpen, setScoreEditOpen] = useState(false);
  const [teamFilter, setTeamFilter] = useState<"all" | "pending" | "hurt">("all");
  const [showHints, setShowHints] = useState(() => {
    try { return !localStorage.getItem("kt-play-hints-v1"); } catch { return false; }
  });
  const dismissHints = () => {
    setShowHints(false);
    try { localStorage.setItem("kt-play-hints-v1", "1"); } catch { /* noop */ }
  };
  if (!me) {
    return (
      <Panel>
        <p>Ya no estás en esta sala.</p>
        <div className="mt-3"><BigButton onClick={onLeave}>Volver al centro de mando</BigButton></div>
      </Panel>
    );
  }
  const myFaction = getFactionById(me.factionId);
  const copyCode = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setNotice(`Código de sala: ${code}`); }
  };
  const shareCode = async () => {
    const text = `Únete a mi partida de Kill Team en Muse con el código ${code}`;
    try {
      if (navigator.share) { await navigator.share({ title: "Kill Team", text }); return; }
      throw new Error("sin compartir");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      await copyCode();
      setNotice(`Código ${code} copiado: pégaselo a tu rival.`);
    }
  };

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-label="Copiar código de sala"
        onClick={() => void copyCode()}
        className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-mono text-lg font-bold tracking-[0.2em]">
        {code} <span className="text-xs text-[var(--dim)]">{copied ? "copiado ✓" : "copiar"}</span>
      </button>
      <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ok)]">
        ● En línea · {room.players.length} jugador{room.players.length === 1 ? "" : "es"}
      </span>
      <button type="button" onClick={onLeave} aria-label="Salir de la sala"
        className="ml-auto rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--danger)]">
        Salir
      </button>
    </div>
  );

  if (room.status === "lobby") {
    const allReady = room.players.every((p) => p.ready);
    const readyCount = room.players.filter((p) => p.ready).length;
    const toggleReady = () => void save((d) => { const p = d.players.find((x) => x.id === playerId); if (p) p.ready = !p.ready; });
    const startGame = () => void save((d) => {
      d.status = "vs";
      d.log = ["¡Comienza la batalla!", ...d.log].slice(0, 40);
    });
    return (
      <div className="grid gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--ok)]">
            ● En línea · {room.players.length}/4 jugador{room.players.length === 1 ? "" : "es"}
          </span>
          <button type="button" onClick={onLeave} aria-label="Salir de la sala"
            className="ml-auto rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-semibold text-[var(--danger)]">
            Salir
          </button>
        </div>

        {/* Código héroe: lo primero que necesita el rival */}
        <Panel className="relative overflow-hidden text-center">
          <span aria-hidden className="hud-stripes absolute inset-x-0 top-0 h-1.5 opacity-70" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">Sala de espera · código para tu rival</p>
          <p className="mt-2 flex justify-center gap-1.5" aria-label={`Código de sala ${code.split("").join(" ")}`}>
            {code.split("").map((ch, i) => (
              <span key={i} aria-hidden className="hud-cut-sm grid h-14 w-11 place-items-center border-2 border-[var(--accent)] bg-black/60 font-mono text-3xl font-bold text-[var(--accent)] min-[380px]:h-16 min-[380px]:w-12 min-[380px]:text-4xl">
                {ch}
              </span>
            ))}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--dim)] break-words">
            Tu rival entra desde su Muse con «Unirse a sala» y este código.
          </p>
          <div className="mx-auto mt-3 grid max-w-md grid-cols-2 gap-2">
            <BigButton tone="ghost" onClick={() => void copyCode()} ariaLabel="Copiar código de sala">
              {copied ? "Copiado ✓" : "⧉ Copiar"}
            </BigButton>
            <BigButton onClick={() => void shareCode()} ariaLabel="Compartir código de sala">
              ↗ Compartir
            </BigButton>
          </div>
        </Panel>

        <Panel>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none">Jugadores</h2>
            <p className="font-mono text-xs font-bold uppercase tracking-widest" aria-label={`${readyCount} de ${room.players.length} listos`}>
              <span className={allReady ? "text-[var(--ok)]" : "text-[var(--accent)]"}>{readyCount}/{room.players.length} listos</span>
            </p>
          </div>
          <span className="mt-2 flex gap-1" aria-hidden>
            {room.players.map((p) => (
              <span key={p.id} className={`h-2 flex-1 transition-colors ${p.ready ? "bg-[var(--ok)]" : "bg-[var(--border)]"}`} />
            ))}
          </span>
          <ul className="mt-3 grid gap-2">
            {room.players.map((p) => {
              const f = getFactionById(p.factionId);
              const isMe = p.id === playerId;
              return (
                <li key={p.id}
                  className={`hud-cut relative flex items-center gap-3 border-2 px-3 py-2.5 ${p.ready ? "border-[var(--ok)] bg-[#12240c]" : "border-[var(--border)] bg-[var(--bg)]"}`}
                  aria-label={`${p.name}${isMe ? " (tú)" : ""}, ${f?.name ?? ""}, ${p.ops.length} agentes, ${p.ready ? "listo" : "esperando"}`}>
                  {f && factionImage(f) && <img src={factionImage(f)} alt="" className="hud-cut-sm h-16 w-14 shrink-0 object-cover object-top" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase leading-none break-words">{p.name}</span>
                      {isMe && <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-black">TÚ</span>}
                      {p.id === room.hostId && <span className="rounded bg-[var(--surface2)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--dim)] ring-1 ring-[var(--border)]">Anfitrión</span>}
                    </span>
                    <span className="mt-0.5 block text-sm text-[var(--dim)] break-words">{f?.name} · {p.ops.length} agentes</span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--dim)]">
                      <span aria-hidden className="h-3.5 w-3.5 rounded-full ring-1 ring-black/50" style={{ background: p.color }} />
                      Dados {SQUAD_COLORS.find((c) => c.hex === p.color)?.name ?? ""}
                    </span>
                  </span>
                  {p.ready ? (
                    <span className="check-pop flex shrink-0 flex-col items-center gap-0.5 rounded-lg bg-[var(--ok)] px-2.5 py-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase leading-none text-black">
                      <span aria-hidden className="text-lg leading-none">✓</span>Listo
                    </span>
                  ) : (
                    <span className="flex shrink-0 flex-col items-center gap-1 rounded-lg border border-dashed border-[var(--border)] px-2.5 py-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase leading-none text-[var(--dim)]">
                      <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)]" />
                      Esperando
                    </span>
                  )}
                </li>
              );
            })}
            {room.players.length < 2 && (
              <li className="hud-cut grid place-items-center border-2 border-dashed border-[var(--border)] px-3 py-5 text-center">
                <span aria-hidden className="font-[family-name:var(--font-condensed)] text-3xl font-bold text-[var(--dim)]">VS</span>
                <span className="mt-1 text-sm text-[var(--dim)] break-words">
                  Esperando rival… comparte el código <strong className="font-mono text-[var(--accent)]">{code}</strong>.
                  También puedes iniciar en solitario para practicar.
                </span>
              </li>
            )}
          </ul>

          {/* CTA único según tu estado: listo → iniciar */}
          <div className="mt-4 grid gap-2">
            {!me.ready ? (
              <>
                <BigButton onClick={toggleReady}>✓ Estoy listo</BigButton>
                <p className="text-center text-sm text-[var(--dim)] break-words">
                  {room.players.length < 2
                    ? "Marca listo y podrás iniciar en solitario o esperar a tu rival."
                    : "Cuando todos marquen listo, cualquiera puede iniciar."}
                </p>
              </>
            ) : allReady ? (
              <>
                <BigButton onClick={startGame}>⚔ Iniciar · Pantalla VS</BigButton>
                <button type="button" onClick={toggleReady}
                  className="min-h-11 font-semibold text-[var(--dim)] underline underline-offset-4">
                  Ya no estoy listo
                </button>
              </>
            ) : (
              <>
                <p className="hud-cut-sm border border-[var(--ok)]/60 bg-[#12240c] px-3 py-3 text-center font-semibold break-words" role="status">
                  ✓ Estás listo. Esperando a: {room.players.filter((p) => !p.ready).map((p) => p.name).join(", ")}…
                </p>
                <button type="button" onClick={toggleReady}
                  className="min-h-11 font-semibold text-[var(--dim)] underline underline-offset-4">
                  Ya no estoy listo
                </button>
              </>
            )}
          </div>
        </Panel>
        <LogPanel room={room} limit={4} />
      </div>
    );
  }

  if (room.status === "vs" || showVs) {
    const rival = rivals[0];
    const rivalFaction = rival ? getFactionById(rival.factionId) : undefined;
    return (
      <div className="grid gap-4">
        {header}
        <Panel className="overflow-hidden !p-0">
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
            <div className="vs-left relative min-h-64">
              {myFaction && factionImage(myFaction) && (
                <img src={factionImage(myFaction)} alt={`Figurita de ${myFaction.name}`} className="absolute inset-0 h-full w-full object-cover object-top" />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3 pt-10">
                <p className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none break-words">{me.name}</p>
                <p className="text-sm break-words" style={{ color: me.color }}>{myFaction?.name}</p>
              </div>
            </div>
            <div className="vs-clash z-10 flex items-center justify-center px-0.5">
              <span className="whitespace-nowrap rounded-full border-2 border-[var(--accent)] bg-black px-2.5 py-2 font-[family-name:var(--font-condensed)] text-2xl font-bold italic text-[var(--accent)] shadow-lg">VS</span>
            </div>
            <div className="vs-right relative min-h-64">
              {rivalFaction && factionImage(rivalFaction) ? (
                <img src={factionImage(rivalFaction)} alt={`Figurita de ${rivalFaction.name}`} className="absolute inset-0 h-full w-full -scale-x-100 object-cover object-top" />
              ) : (
                <div className="absolute inset-0 grid place-items-center bg-[var(--surface2)] p-3 text-center text-[var(--dim)]">Sin rival todavía</div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3 pt-10 text-right">
                <p className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none break-words">{rival?.name ?? "—"}</p>
                <p className="text-sm break-words" style={{ color: rival?.color }}>{rivalFaction?.name ?? "Esperando oponente"}</p>
              </div>
            </div>
          </div>
        </Panel>
        {rivals.length > 1 && (
          <p className="text-center text-sm text-[var(--dim)]">También en la partida: {rivals.slice(1).map((r) => `${r.name} (${getFactionById(r.factionId)?.name})`).join(" · ")}</p>
        )}
        <BigButton onClick={() => {
          setShowVs(false);
          if (room.status === "vs") void save((d) => {
            d.status = "playing";
            d.initiative = { round: d.round, rolls: {}, winnerId: null, done: false };
            pushLog(d, `Iniciativa de la ronda ${d.round}: a tirar dados.`);
          });
        }}>
          🎲 Iniciativa →
        </BigButton>
      </div>
    );
  }

  /* Iniciativa al empezar cada ronda: pantalla propia hasta que el ganador
     elige quién empieza; luego, al tablero. Sincronizada para toda la sala. */
  if (room.status === "playing" && room.initiative && !room.initiative.done) {
    return (
      <div className="grid gap-4">
        {header}
        <InitiativeScreen room={room} me={me} save={save} />
      </div>
    );
  }

  /* Tablero: marcador persistente arriba, pestañas abajo (Combate central),
     FAB de turno en zona de pulgar. */
  const turnPlayer = room.players.find((p) => p.id === room.turnPlayerId);
  const myTurn = room.turnPlayerId === playerId;
  const finished = room.status === "finished";
  const vp = (p: PlayerState) => clamp(p.crit + p.tac + p.kill, 0, 21);

  const passTurn = () => void save((d) => {
    const idx = d.players.findIndex((p) => p.id === d.turnPlayerId);
    const next = d.players[(idx + 1) % d.players.length];
    if (next) d.turnPlayerId = next.id;
    pushLog(d, `Turno de ${next?.name ?? "—"}.`);
  });
  const endRound = () => void save((d) => {
    if (d.round >= 4) {
      d.status = "finished";
      d.initiative = null;
      pushLog(d, "Fin de la batalla (Punto de Inflexión 4).");
      return;
    }
    d.round += 1; d.phase = "Estrategia";
    for (const p of d.players) {
      p.cp = clamp(p.cp + 1, 0, 6);
      for (const op of p.ops) { op.activated = false; op.reacted = false; }
    }
    d.initiative = { round: d.round, rolls: {}, winnerId: null, done: false };
    pushLog(d, `Punto de Inflexión ${d.round}: todos preparados, +1 PM. Iniciativa: a tirar dados.`);
  });
  const finishGame = () => void save((d) => {
    d.status = "finished";
    d.initiative = null;
    pushLog(d, `${me.name} finalizó la partida.`);
  });
  /* Revancha de un toque: mismos comandos, todo a cero y a la iniciativa. */
  const rematch = () => void save((d) => {
    d.status = "playing";
    d.round = 1; d.phase = "Estrategia";
    d.lastDice = null;
    d.undo = null;
    for (const p of d.players) {
      p.ready = true; p.cp = 2; p.crit = 0; p.tac = 0; p.kill = 0;
      for (const op of p.ops) {
        op.damage = 0; op.activated = false; op.reacted = false; op.order = "conceal";
      }
    }
    d.initiative = { round: 1, rolls: {}, winnerId: null, done: false };
    pushLog(d, `🔁 ¡Revancha! ${me.name} reinicia la batalla: iniciativa de la ronda 1.`);
  });
  /* Deshacer el último cambio de la sala (sincronizado): restaura la foto. */
  const undoLast = () => {
    const undo = room.undo;
    if (!undo) return;
    void save((d) => {
      const before = JSON.parse(undo.snapshot) as RoomState;
      // Se restaura todo menos la identidad de la sala (jugadores incluidos
      // en la foto: si alguien se unió después, no se le expulsa).
      const joinedLater = d.players.filter((p) => !before.players.some((b) => b.id === p.id));
      Object.assign(d, before);
      d.players = [...before.players, ...joinedLater];
      d.undo = null;
      pushLog(d, `↩ ${me.name} deshizo: ${undo.label}.`);
    });
  };
  const bumpPm = (delta: number) => void save((d) => {
    const p = d.players.find((x) => x.id === playerId);
    if (!p) return;
    const next = clamp(p.cp + delta, 0, 6);
    if (next === p.cp) return;
    p.cp = next;
    pushLog(d, `${p.name}: PM ${delta > 0 ? "+" : "−"}1 → ${next} PM.`);
  }, { undoLabel: `${me.name} cambió sus PM` });
  const bumpScore = (field: "crit" | "tac" | "kill", delta: number) => void save((d) => {
    const p = d.players.find((x) => x.id === playerId);
    if (!p) return;
    const next = clamp(p[field] + delta, 0, 6);
    if (next === p[field]) return;
    p[field] = next;
    const label = field === "crit" ? "Crit Op" : field === "tac" ? "Tac Op" : "Kill Op";
    pushLog(d, `${p.name}: ${delta > 0 ? "+" : "−"}1 PV (${label}) → ${clamp(p.crit + p.tac + p.kill, 0, 21)} PV.`);
  }, { undoLabel: `${me.name} cambió sus PV` });
  const healthOf = (pl: PlayerState) => pl.ops.reduce((acc, op) => {
    const t = templateOf(pl, op);
    if (!t) return acc;
    return { left: acc.left + Math.max(0, t.wounds - op.damage), max: acc.max + t.wounds };
  }, { left: 0, max: 0 });
  const aliveOf = (pl: PlayerState) => pl.ops.filter((op) => {
    const t = templateOf(pl, op);
    return t && op.damage < t.wounds;
  }).length;

  const myAliveCount = me.ops.filter((op) => { const t = templateOf(me, op); return t && op.damage < t.wounds; }).length;
  const pendingOps = me.ops.filter((op) => {
    const t = templateOf(me, op);
    return t && op.damage < t.wounds && !op.activated;
  });
  const hurtOps = me.ops.filter((op) => {
    const t = templateOf(me, op);
    return t && statusOf(t, op).hurt;
  });
  /* Contraacciones: cuando todos tus agentes en pie ya jugaron y al rival
     aún le quedan listos, el botón «Ya jugué» de cada tarjeta se vuelve
     «Reacción» (una por agente por ronda). Si te quedan por jugar, no hay. */
  const rivalPending = rivals.some((r) => r.ops.some((op) => {
    const t = templateOf(r, op);
    return t && op.damage < t.wounds && !op.activated;
  }));
  const reactionMode = !finished && myAliveCount > 0 && pendingOps.length === 0 && rivalPending;
  const visibleOps = me.ops.filter((op) => {
    const t = templateOf(me, op);
    if (!t) return false;
    if (teamFilter === "pending" && !pendingOps.includes(op)) return false;
    if (teamFilter === "hurt" && !hurtOps.includes(op)) return false;
    if (teamSearch.trim() && !norm(`${t.role} ${t.codename}`).includes(norm(teamSearch.trim()))) return false;
    return true;
  });

  const navItems: { tab: PlayTab; icon: string; label: string }[] = [
    { tab: "comando", icon: "👥", label: "Mi comando" },
    { tab: "rival", icon: "🛡", label: "Rival" },
    { tab: "combate", icon: "🎲", label: "Combate" },
    { tab: "reglas", icon: "⚖", label: "Reglas" },
    { tab: "mas", icon: "☰", label: "Más" },
  ];
  const goTab = (next: PlayTab) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const primaryRival = rivals[0];
  const extraRivals = rivals.slice(1);

  /* Lado del scorebug: jugador + icono de facción, barra de salud del comando
     y desglose Crit/Tac/Kill en módulos compactos (refs. Euro/Mundial). */
  const renderScoreSide = (pl: PlayerState, align: "left" | "right", ariaLabel: string) => {
    const faction = getFactionById(pl.factionId);
    const image = faction ? factionImage(faction) : undefined;
    const totals = healthOf(pl);
    const pct = totals.max > 0 ? (totals.left / totals.max) * 100 : 0;
    const isTurn = !finished && room.turnPlayerId === pl.id;
    const right = align === "right";
    return (
      <button type="button" onClick={() => setScoreEditOpen(true)} aria-label={ariaLabel}
        className={`relative flex min-w-0 items-center gap-1 px-0.5 py-1.5 min-[380px]:gap-1.5 min-[380px]:px-1 ${right ? "flex-row-reverse text-right" : "text-left"}`}
        style={{
          borderLeft: right ? undefined : `3px solid ${pl.color}`,
          borderRight: right ? `3px solid ${pl.color}` : undefined,
          background: isTurn
            ? `linear-gradient(${right ? "270deg" : "90deg"}, ${pl.color}38, transparent 78%)`
            : `linear-gradient(${right ? "270deg" : "90deg"}, ${pl.color}14, transparent 70%)`,
        }}>
        {image ? (
          <img src={image} alt="" className="hud-cut-sm h-9 w-[22px] shrink-0 object-cover object-top min-[380px]:h-10 min-[380px]:w-8"
            style={{ boxShadow: `inset 0 0 0 2px ${pl.color}` }} />
        ) : (
          <span aria-hidden className="hud-cut-sm grid h-9 w-[22px] shrink-0 place-items-center bg-[var(--surface2)] font-[family-name:var(--font-condensed)] text-lg font-bold min-[380px]:h-10 min-[380px]:w-8"
            style={{ color: pl.color }}>{(faction?.name ?? pl.name).slice(0, 1).toUpperCase()}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block whitespace-nowrap font-[family-name:var(--font-condensed)] font-bold uppercase leading-none tracking-tight"
            style={{ fontSize: scoreNameFontSize(pl.name) }}>
            {shortName(pl.name)}
          </span>
          <span className="mt-1 block h-1 overflow-hidden bg-black/70" aria-hidden>
            <span className="hud-segments block h-full transition-[width] duration-300"
              style={{
                width: `${pct}%`,
                marginLeft: right ? "auto" : undefined,
                backgroundColor: pct < 50 ? "var(--danger)" : "var(--ok)",
              }} />
          </span>
          <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-bold uppercase leading-none text-[var(--dim)]">
            {pl.id === playerId && <span className="text-[var(--accent)]">TÚ </span>}♥{totals.left}/{totals.max}
          </span>
        </span>
      </button>
    );
  };

  return (
    <div>
      {/* Marcador scorebug compacto: una fila (icono+nombre, PV grandes,
          VS/ronda al centro, rival) y una línea mínima de turno/terminar/PM.
          Crit/Tac/Kill y la edición de PV viven en el bottom sheet al tocarlo. */}
      <div className="sticky top-0 z-30 -mx-4 bg-[var(--bg)]/95 px-3 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.55)] backdrop-blur">
        <section aria-label="Marcador de la partida"
          className="scorebug hud-cut overflow-hidden border border-[var(--accent)]/70 bg-[var(--surface)]">
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
            {renderScoreSide(me, "left",
              `Tu marcador: ${vp(me)} puntos de victoria. Crit ${me.crit}, Tac ${me.tac}, Kill ${me.kill}. Toca para abrir el marcador y editar tus PV`)}
            <button type="button" onClick={() => setScoreEditOpen(true)}
              aria-label={`Marcador: tú ${vp(me)} PV${primaryRival ? `, ${primaryRival.name} ${vp(primaryRival)} PV` : ", sin rival"}. Ronda ${room.round} de 4, fase de ${room.phase}. Abrir marcador`}
              className="flex w-[80px] flex-col items-center justify-center px-0 py-1 text-center min-[380px]:w-[96px]">
              <span className="flex items-center gap-0.5">
                <span key={`me-${vp(me)}`} className="score-pop inline-block font-[family-name:var(--font-condensed)] text-[26px] font-bold leading-none text-[var(--accent)] min-[380px]:text-[34px]">{vp(me)}</span>
                <span aria-hidden className="hud-octagon bg-[var(--accent)] px-0.5 py-0.5 font-[family-name:var(--font-condensed)] text-[10px] font-bold italic leading-none text-black min-[380px]:px-1 min-[380px]:text-xs">VS</span>
                <span key={`rival-${primaryRival ? vp(primaryRival) : "none"}`} className="score-pop inline-block font-[family-name:var(--font-condensed)] text-[26px] font-bold leading-none min-[380px]:text-[34px]">
                  {primaryRival ? vp(primaryRival) : "—"}
                </span>
              </span>
              <span className="mt-0.5 whitespace-nowrap font-[family-name:var(--font-condensed)] text-[10px] font-bold uppercase leading-none tracking-wide text-[var(--accent)] min-[380px]:text-[11px]">
                R{room.round}/4 {finished ? "Terminada" : room.phase}
              </span>
            </button>
            {primaryRival ? renderScoreSide(primaryRival, "right",
              `Marcador de ${primaryRival.name}: ${vp(primaryRival)} puntos de victoria. Crit ${primaryRival.crit}, Tac ${primaryRival.tac}, Kill ${primaryRival.kill}. Toca para abrir el marcador`)
            : (
              <button type="button" onClick={() => setScoreEditOpen(true)}
                aria-label="Sin rival todavía. Abrir marcador"
                className="grid min-w-0 place-items-center border-r-[3px] border-dashed border-[var(--border)] px-1 py-1.5 text-center">
                <span className="whitespace-nowrap font-[family-name:var(--font-condensed)] text-sm font-bold uppercase leading-none text-[var(--dim)] min-[380px]:text-base">Sin rival</span>
              </button>
            )}
          </div>

          {/* Turno abreviado de verdad (sin truncar): «TE TOCA» a secas cuando
              te toca —los que quedan por jugar ya se ven en el filtro— y
              «Turno: <nombre corto>» cuando le toca al rival. Así cabe entero
              junto a Terminar y el stepper de PM incluso a 320px. */}
          <div key={`turn-${room.turnPlayerId}-${finished ? "fin" : room.round}`}
            className={`flex h-11 items-center gap-1 border-t border-[var(--border)] bg-black/50 px-1.5 min-[380px]:gap-2 min-[380px]:px-2 ${myTurn && !finished ? "turn-flash" : ""}`}>
            <p className="min-w-0 flex-1 whitespace-nowrap font-[family-name:var(--font-condensed)] text-[15px] font-bold uppercase leading-none tracking-wide min-[380px]:text-base"
              aria-live="polite"
              aria-label={finished ? "Batalla terminada" : myTurn ? `Te toca. Quedan ${pendingOps.length} agentes por jugar` : `Turno de ${turnPlayer?.name ?? "—"}`}>
              {finished ? "Batalla terminada" : myTurn ? "TE TOCA" : `Turno: ${shortName(turnPlayer?.name ?? "—")}`}
            </p>
            {myTurn && !finished && (
              <button type="button" onClick={passTurn}
                aria-label="Terminar activación y pasar turno"
                className="hud-cut-sm flex min-h-9 shrink-0 items-center whitespace-nowrap bg-[var(--ok)] px-2 py-1.5 font-[family-name:var(--font-condensed)] text-sm font-bold uppercase tracking-wide text-black min-[380px]:px-2.5">
                Terminar ▶
              </button>
            )}
            {room.undo && (
              <button type="button" onClick={undoLast}
                aria-label={`Deshacer último cambio: ${room.undo.label} (de ${room.undo.byName})`}
                title={`Deshacer: ${room.undo.label}`}
                className="hud-cut-sm grid h-9 w-8 shrink-0 place-items-center border border-[var(--border)] bg-[var(--surface)] text-base font-bold text-[var(--accent)]">
                ↩
              </button>
            )}
            <span className="flex shrink-0 items-center gap-0.5 min-[380px]:gap-1" role="group" aria-label="Tus puntos de mando">
              <button type="button" aria-label="Quitar PM" onClick={() => bumpPm(-1)}
                className="grid h-9 w-7 place-items-center border border-[var(--border)] bg-[var(--surface)] text-base font-bold min-[380px]:w-8">−</button>
              <span className="w-6 text-center min-[380px]:w-7" aria-label={`Tienes ${me.cp} PM`}>
                <span className="block text-[8px] font-bold uppercase leading-none tracking-wider text-[var(--dim)]">PM</span>
                <span key={me.cp} className="score-pop block font-mono text-lg font-bold leading-none" style={{ color: me.color }}>{me.cp}</span>
              </span>
              <button type="button" aria-label="Sumar PM" onClick={() => bumpPm(1)}
                className="grid h-9 w-7 place-items-center border border-[var(--border)] bg-[var(--surface)] text-base font-bold text-[var(--accent)] min-[380px]:w-8">+</button>
            </span>
          </div>
        </section>
      </div>

      {/* Bottom sheet del marcador: desglose Crit/Tac/Kill, edición de PV,
          salud y PM de todos sin ocupar pantalla permanente. */}
      {scoreEditOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 sm:items-center sm:justify-center" role="dialog" aria-label="Marcador completo">
          <button type="button" aria-label="Cerrar marcador" onClick={() => setScoreEditOpen(false)} className="absolute inset-0 h-full w-full cursor-default" />
          <div className="sheet-enter relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--bg)] p-4 pb-safe-offset-5 sm:rounded-3xl">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--border)]" aria-hidden />
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Marcador</h3>
                <p className="mt-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[var(--accent)]">
                  Ronda {room.round}/4 · {finished ? "Batalla terminada" : `Fase de ${room.phase}`}
                  {!finished && <span className="text-[var(--dim)]"> · Turno de {turnPlayer?.name ?? "—"}{myTurn ? " (te toca)" : ""}</span>}
                </p>
              </div>
              <button type="button" aria-label="Cerrar marcador" onClick={() => setScoreEditOpen(false)}
                className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--dim)]">✕</button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {[me, ...(primaryRival ? [primaryRival] : [])].map((pl) => {
                const faction = getFactionById(pl.factionId);
                const image = faction ? factionImage(faction) : undefined;
                const totals = healthOf(pl);
                const pct = totals.max > 0 ? (totals.left / totals.max) * 100 : 0;
                return (
                  <div key={pl.id} className="border bg-[var(--surface)] p-2.5" style={{ borderColor: pl.color }}>
                    <div className="flex items-center gap-2">
                      {image && <img src={image} alt="" className="hud-cut-sm h-11 w-10 shrink-0 object-cover object-top" />}
                      <span className="min-w-0 flex-1">
                        <span className="block whitespace-nowrap font-[family-name:var(--font-condensed)] font-bold uppercase leading-none"
                          style={{ fontSize: Math.min(12, scoreNameFontSize(pl.name) + 2) }}>
                          {shortName(pl.name)}
                          {pl.id === playerId && <span className="ml-1 rounded bg-[var(--accent)] px-1 align-middle text-[9px] font-bold text-black">TÚ</span>}
                        </span>
                        <span className="mt-0.5 block text-[10px] font-semibold uppercase leading-tight tracking-wide text-[var(--dim)] break-words">{faction?.name}</span>
                      </span>
                      <span className="shrink-0 text-center">
                        <span className="block font-[family-name:var(--font-condensed)] text-3xl font-bold leading-none" style={{ color: pl.id === playerId ? "var(--accent)" : undefined }}>{vp(pl)}</span>
                        <span className="block text-[8px] font-bold uppercase tracking-widest text-[var(--dim)]">PV</span>
                      </span>
                    </div>
                    <span className="mt-2 block h-1.5 overflow-hidden bg-black/70" aria-hidden>
                      <span className="hud-segments block h-full" style={{ width: `${pct}%`, backgroundColor: pct < 50 ? "var(--danger)" : "var(--ok)" }} />
                    </span>
                    <p className="mt-1 font-mono text-[10px] font-bold uppercase tracking-wide text-[var(--dim)]">
                      ♥ {totals.left}/{totals.max} · {aliveOf(pl)}/{pl.ops.length} en pie · {pl.cp} PM
                    </p>
                    <span className="mt-2 grid grid-cols-3 gap-1" aria-label={`Desglose de ${pl.name}: Crit ${pl.crit}, Tac ${pl.tac}, Kill ${pl.kill}`}>
                      {([["CRIT", pl.crit], ["TAC", pl.tac], ["KILL", pl.kill]] as const).map(([label, value]) => (
                        <span key={label} className="flex items-center justify-center gap-1 border border-[var(--border)] bg-black/45 px-0.5 py-1">
                          <span className="text-[8px] font-bold uppercase leading-none tracking-wide text-[var(--dim)]">{label}</span>
                          <span className="font-mono text-sm font-bold leading-none">{value}</span>
                        </span>
                      ))}
                    </span>
                  </div>
                );
              })}
              {!primaryRival && (
                <div className="grid place-items-center border border-dashed border-[var(--border)] p-3 text-center">
                  <p className="text-sm text-[var(--dim)]">Sin rival todavía.<br />Comparte el código <strong className="font-mono text-[var(--accent)]">{code}</strong> desde Más.</p>
                </div>
              )}
            </div>

            {extraRivals.length > 0 && (
              <div className="mt-2 grid gap-1.5" aria-label="Otros jugadores">
                {extraRivals.map((r) => {
                  const totals = healthOf(r);
                  return (
                    <p key={r.id} className="flex min-w-0 items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-sm font-bold">
                      <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                      <span className="min-w-0 flex-1 whitespace-nowrap uppercase">{shortName(r.name)}</span>
                      <span className="shrink-0 font-mono text-xs">{vp(r)} PV · C{r.crit} T{r.tac} K{r.kill} · {r.cp} PM · ♥ {totals.left}/{totals.max}</span>
                    </p>
                  );
                })}
              </div>
            )}

            <section className="mt-4" aria-label="Editar tus puntos de victoria">
              <h4 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase leading-none">Editar tus PV</h4>
              <p className="mt-1 text-[11px] leading-snug text-[var(--dim)]">
                Por operación (máx 6 c/u · 21 total). Se sincroniza con toda la sala al instante.
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {([["Crit Op", "crit", me.crit], ["Tac Op", "tac", me.tac], ["Kill Op", "kill", me.kill]] as const).map(([label, field, value]) => (
                  <div key={field} className="border border-[var(--border)] bg-[var(--surface)] px-1 py-1.5 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">{label}</p>
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <button type="button" aria-label={`Quitar punto ${label} del marcador`} onClick={() => bumpScore(field, -1)}
                        className="grid h-11 w-8 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] text-lg font-bold min-[380px]:w-10">−</button>
                      <span className="w-9 shrink-0 font-mono text-xl font-bold leading-none">{value}<span className="text-xs text-[var(--dim)]">/6</span></span>
                      <button type="button" aria-label={`Sumar punto ${label} del marcador`} onClick={() => bumpScore(field, 1)}
                        className="grid h-11 w-8 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] text-lg font-bold text-[var(--accent)] min-[380px]:w-10">+</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {primaryRival ? (
                <BigButton tone="ghost" onClick={() => { setScoreEditOpen(false); goTab("rival"); }}>🛡 Ver rival</BigButton>
              ) : (
                <BigButton tone="ghost" onClick={() => { setScoreEditOpen(false); goTab("mas"); }}>Compartir código</BigButton>
              )}
              <BigButton onClick={() => setScoreEditOpen(false)}>Cerrar</BigButton>
            </div>
          </div>
        </div>
      )}
      <div className="grid gap-4 pt-3">
        {finished && (
          <section className="tab-enter rounded-2xl border border-[var(--accent)] bg-[#2a1608] p-4" aria-label="Resultado final">
            <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">🏆 Resultado final</h2>
            <p className="mt-2 text-lg font-semibold break-words">
              {[...room.players].sort((a, b) => vp(b) - vp(a)).map((p) => `${p.name}: ${vp(p)} PV`).join(" · ")}
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">Puedes seguir consultando comandos, rival y reglas, o pedir la revancha con los mismos comandos.</p>
            <div className="mt-3">
              <BigButton onClick={rematch}>🔁 Revancha · mismos comandos</BigButton>
            </div>
          </section>
        )}

        {tab === "comando" && (
          <div className="tab-enter grid gap-2.5">
            {showHints && !finished && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--accent)]/70 bg-[#2a1608] px-2.5 py-1.5" role="note">
                <p className="min-w-0 flex-1 text-xs leading-snug break-words">
                  <strong>Atajos:</strong> toca una mini para su ficha · <strong>−</strong> daño · <strong>✓</strong> ya jugué (eliges orden Oculto/En guardia) · <strong>+</strong> curar · desliza ←/→ · <strong>↩</strong> en el marcador deshace el último cambio.
                </p>
                <button type="button" onClick={dismissHints} aria-label="Entendido, cerrar atajos"
                  className="min-h-9 shrink-0 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-sm font-bold text-black">Entendido</button>
              </div>
            )}
            {searchOpen && (
              <div className="tab-enter flex items-center gap-1.5">
                <input aria-label="Buscar agente de mi comando" value={teamSearch} autoFocus
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Buscar agente: sargento, tirador…"
                  className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--accent)]/70 bg-[var(--surface)] px-3 py-2.5" />
                <button type="button" aria-label="Cerrar buscador"
                  onClick={() => { setTeamSearch(""); setSearchOpen(false); }}
                  className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--dim)]">
                  ✕
                </button>
              </div>
            )}
            <div className="flex items-center gap-1.5" role="group" aria-label="Filtrar agentes">
              {([
                ["all", `Todos ${me.ops.length}`],
                ["pending", `Por jugar ${pendingOps.length}`],
                ["hurt", `Heridos ${hurtOps.length}`],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={teamFilter === value} onClick={() => setTeamFilter(value)}
                  className={`min-h-9 min-w-0 flex-1 whitespace-nowrap rounded-full border px-0.5 py-1.5 text-xs font-bold min-[380px]:px-1.5 min-[380px]:text-[13px] ${teamFilter === value ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
                  {label}
                </button>
              ))}
              <button type="button" aria-label="Buscar agente" aria-expanded={searchOpen}
                onClick={() => { if (searchOpen) { setTeamSearch(""); setSearchOpen(false); } else setSearchOpen(true); }}
                className={`hud-cut-sm grid h-9 w-9 shrink-0 place-items-center border ${searchOpen ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]"}`}>
                <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <line x1="15.5" y1="15.5" x2="21" y2="21" />
                </svg>
              </button>
            </div>
            {reactionMode && (
              <p className="rounded-xl border border-[#b388ff]/70 bg-[#1d1230] px-2.5 py-1.5 text-xs font-semibold leading-snug text-[#d7c2ff] break-words" role="note">
                ⚡ <strong>Contraacciones:</strong> todos tus agentes ya jugaron y al rival le quedan listos. El botón de cada tarjeta ahora es <strong>Reacción</strong> (una por agente esta ronda).
              </p>
            )}
            {visibleOps.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-8 text-center text-[var(--dim)] break-words">
                {teamSearch.trim()
                  ? `Ningún agente coincide con “${teamSearch.trim()}”.`
                  : teamFilter === "pending" ? "Todos tus agentes en pie ya jugaron esta ronda. 🎉"
                  : teamFilter === "hurt" ? "Ningún agente herido. 💪"
                  : "Sin agentes."}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de mis minis">
                {visibleOps.map((op, i) => (
                  <OperativeCard key={op.uid} player={me} op={op} save={save} playerId={playerId} index={i} reactionMode={reactionMode} />
                ))}
              </div>
            )}
            {!finished && (
              <BigButton tone="ghost" onClick={() => setConfirm("endRound")}>
                {room.round >= 4 ? "Terminar batalla…" : `Terminar ronda ${room.round} → ${room.round + 1}…`}
              </BigButton>
            )}
          </div>
        )}

        {tab === "rival" && (
          <div className="tab-enter grid gap-3">
            {rivals.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[var(--border)] px-3 py-8 text-center text-[var(--dim)] break-words">
                Sin rival todavía. Comparte el código <strong className="font-mono text-[var(--accent)]">{code}</strong> desde Más para que se una.
              </p>
            ) : rivals.map((r) => {
              const rFaction = getFactionById(r.factionId);
              const rAlive = r.ops.filter((op) => { const t = templateOf(r, op); return t && op.damage < t.wounds; }).length;
              return (
                <section key={r.id} aria-label={`Comando rival de ${r.name}`}>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none break-words">
                      {r.name}
                    </h2>
                    <span className="text-sm text-[var(--dim)] break-words">
                      {rFaction?.name} · {rAlive}/{r.ops.length} en pie · {vp(r)} PV · {r.cp} PM · solo lectura
                    </span>
                  </div>
                  <ul className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label={`Colección de minis de ${r.name}`}>
                    {r.ops.map((op, i) => <RivalOpRow key={op.uid} player={r} op={op} save={save} index={i} />)}
                  </ul>
                </section>
              );
            })}
          </div>
        )}

        {tab === "combate" && (
          <CombatPanel room={room} me={me} save={save} setNotice={setNotice} goTab={goTab} finished={finished} />
        )}

        {tab === "reglas" && (
          <div className="tab-enter">
            <RulesScreen embedded onBack={() => goTab("comando")} />
          </div>
        )}

        {tab === "mas" && (
          masView === "biblioteca" ? (
            <div className="tab-enter">
              <button type="button" onClick={() => setMasView("menu")} aria-label="Volver a Más"
                className="mb-4 min-h-11 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-bold">← Volver a Más</button>
              <LibraryScreen embedded onBack={() => setMasView("menu")} />
            </div>
          ) : (
            <div className="tab-enter grid gap-4">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">⌖ KT//05 · Sistema</p>
                <h2 className="mt-0.5 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Más</h2>
              </div>

              {(room.undo || finished) && (
                <div className="grid gap-2">
                  {room.undo && (
                    <BigButton tone="ghost" onClick={undoLast}>
                      ↩ Deshacer: {room.undo.label}
                    </BigButton>
                  )}
                  {finished && <BigButton onClick={rematch}>🔁 Revancha · mismos comandos</BigButton>}
                </div>
              )}

              {/* Marcador en una línea: el detalle y la edición de PV viven en
                  el sheet del scorebug, sin duplicar el marcador aquí. */}
              <section aria-label="Marcador">
                <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">Marcador</h3>
                <button type="button" onClick={() => setScoreEditOpen(true)}
                  aria-label={`Abrir marcador completo. Tú ${vp(me)} PV y ${me.cp} PM${primaryRival ? `, ${primaryRival.name} ${vp(primaryRival)} PV y ${primaryRival.cp} PM` : ", sin rival"}. Editar tus PV`}
                  className="scorebug hud-cut flex w-full items-center gap-2 border border-[var(--accent)]/70 px-3 py-2.5 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap font-[family-name:var(--font-condensed)] font-bold uppercase leading-none" style={{ fontSize: scoreNameFontSize(me.name) }}>
                      {shortName(me.name)} <span className="rounded bg-[var(--accent)] px-1 align-middle text-[9px] font-bold text-black">TÚ</span>
                    </span>
                    <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-wide text-[var(--dim)]">
                      C{me.crit} T{me.tac} K{me.kill} · {me.cp} PM
                    </span>
                  </span>
                  <span className="shrink-0 text-center">
                    <span className="font-[family-name:var(--font-condensed)] text-3xl font-bold leading-none text-[var(--accent)]">{vp(me)}</span>
                    <span aria-hidden className="hud-octagon mx-1 inline-block bg-[var(--accent)] px-1 py-0.5 align-middle font-[family-name:var(--font-condensed)] text-[10px] font-bold italic leading-none text-black">VS</span>
                    <span className="font-[family-name:var(--font-condensed)] text-3xl font-bold leading-none">{primaryRival ? vp(primaryRival) : "—"}</span>
                    <span className="block text-[8px] font-bold uppercase tracking-widest text-[var(--dim)]">PV · tocar para editar</span>
                  </span>
                  <span className="min-w-0 flex-1 text-right">
                    <span className="block whitespace-nowrap font-[family-name:var(--font-condensed)] font-bold uppercase leading-none" style={{ fontSize: scoreNameFontSize(primaryRival?.name ?? "Sin rival") }}>
                      {primaryRival ? shortName(primaryRival.name) : "Sin rival"}
                    </span>
                    <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-wide text-[var(--dim)]">
                      {primaryRival ? `C${primaryRival.crit} T${primaryRival.tac} K${primaryRival.kill} · ${primaryRival.cp} PM` : `Código ${code}`}
                    </span>
                  </span>
                </button>
                {extraRivals.length > 0 && (
                  <p className="mt-1.5 px-1 font-mono text-xs font-bold text-[var(--dim)] break-words">
                    {extraRivals.map((r) => `${shortName(r.name)} ${vp(r)} PV · ${r.cp} PM`).join("  ·  ")}
                  </p>
                )}
              </section>

              {!finished && (
                <section aria-label="Turno y fase">
                  <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">Turno y fase</h3>
                  <Panel className="!p-3">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm break-words" aria-live="polite">
                      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${myTurn ? "bg-[var(--ok)]" : "bg-[var(--accent)]"}`} />
                      <strong>{finished ? "Batalla terminada" : myTurn ? "Te toca a ti" : `Turno de ${turnPlayer?.name ?? "—"}`}</strong>
                      <span className="text-[var(--dim)]">· Ronda {room.round}/4 · Fase de {room.phase}</span>
                    </p>
                    <div className="mt-3 grid gap-2">
                      <BigButton onClick={passTurn}>
                        ▶ Pasar turno a {room.players[(room.players.findIndex((p) => p.id === room.turnPlayerId) + 1) % room.players.length]?.name ?? "—"}
                      </BigButton>
                      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1" role="group" aria-label="Fase de la ronda">
                        {(["Estrategia", "Tiroteo"] as const).map((phase) => (
                          <button key={phase} type="button" aria-pressed={room.phase === phase}
                            aria-label={`Fase de ${phase}`}
                            onClick={() => { if (room.phase !== phase) void save((d) => { d.phase = phase; pushLog(d, `Fase de ${phase} (ronda ${d.round}).`); }); }}
                            className={`min-h-11 rounded-md py-2.5 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-wide ${room.phase === phase ? "bg-[var(--accent)] text-black" : "text-[var(--dim)]"}`}>
                            {phase === "Estrategia" ? "♟ Estrategia" : "⚡ Tiroteo"}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <BigButton tone="ghost" onClick={() => setConfirm("endRound")}>
                          {room.round >= 4 ? "Terminar batalla…" : `Ronda ${room.round} → ${room.round + 1}…`}
                        </BigButton>
                        <BigButton tone="danger" onClick={() => setConfirm("finish")}>🏆 Finalizar…</BigButton>
                      </div>
                    </div>
                  </Panel>
                </section>
              )}

              <section aria-label="Sala y consulta">
                <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">Sala y consulta</h3>
                <div className="grid gap-2">
                  <div className="hud-cut flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-[var(--dim)]">Código de sala</span>
                      <span className="block whitespace-nowrap font-mono text-xl font-bold tracking-[0.16em] text-[var(--accent)] min-[380px]:text-2xl">{code}</span>
                    </span>
                    <button type="button" aria-label="Copiar código de sala" onClick={() => void copyCode()}
                      className="hud-cut-sm min-h-11 shrink-0 whitespace-nowrap border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-sm font-bold">
                      {copied ? "Copiado ✓" : "⧉ Copiar"}
                    </button>
                    <button type="button" aria-label="Compartir código de sala" onClick={() => void shareCode()}
                      className="hud-cut-sm min-h-11 shrink-0 whitespace-nowrap bg-[var(--accent)] px-2.5 py-2 text-sm font-bold text-black">
                      ↗ Compartir
                    </button>
                  </div>
                  <ul className="flex flex-wrap gap-1.5" aria-label="Jugadores en la sala">
                    {room.players.map((p) => (
                      <li key={p.id} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1.5 pr-2.5 text-sm font-semibold">
                        <span aria-hidden className="h-3 w-3 rounded-full ring-1 ring-black/50" style={{ background: p.color }} />
                        <span className="break-words">{p.name}{p.id === playerId ? " (tú)" : ""}</span>
                        <span className="font-mono text-xs text-[var(--dim)]">{vp(p)} PV</span>
                      </li>
                    ))}
                  </ul>
                  <p className="flex items-center gap-2 px-1 text-sm text-[var(--dim)]">
                    <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[var(--ok)]" />
                    En línea · se sincroniza solo cada pocos segundos.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <BigButton tone="ghost" onClick={() => setShowVs(true)}>⚔ Pantalla VS</BigButton>
                    <BigButton tone="ghost" onClick={() => setMasView("biblioteca")}>📖 Biblioteca</BigButton>
                  </div>
                </div>
              </section>

              <LogPanel room={room} limit={10} />

              <section aria-label="Salir" className="grid">
                <BigButton tone="danger" onClick={onLeave}>Salir de la sala</BigButton>
                <p className="mt-1.5 px-1 text-xs text-[var(--dim)] break-words">Salir no borra la partida: puedes reanudarla con el código {code}.</p>
              </section>
            </div>
          )
        )}
      </div>

      {/* Barra de pestañas inferior con Combate central destacado */}
      <nav aria-label="Secciones de la partida"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--accent)]/70 bg-[var(--surface)]/97 pb-safe backdrop-blur">
        <div className="mx-auto grid w-full max-w-3xl grid-cols-5 px-1.5 py-1.5">
          {navItems.map((item) => {
            const active = tab === item.tab;
            if (item.tab === "combate") {
              return (
                <button key={item.tab} type="button" onClick={() => goTab(item.tab)}
                  aria-current={active ? "page" : undefined} aria-label="Combate y dados"
                  className="relative flex min-h-14 flex-col items-center justify-end gap-0.5 rounded-xl px-1 pb-1 pt-4">
                  <span aria-hidden className={`hud-octagon absolute -top-4 grid h-14 w-14 place-items-center text-2xl shadow-xl transition-transform ${active ? "bg-[var(--accent)]" : "bg-[var(--accent2)]"}`}>
                    {item.icon}
                  </span>
                  <span className={`text-[11px] font-bold uppercase leading-none tracking-wide ${active ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
                    {item.label}
                  </span>
                </button>
              );
            }
            return (
              <button key={item.tab} type="button" onClick={() => goTab(item.tab)}
                aria-current={active ? "page" : undefined} aria-label={item.label}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 ${active ? "bg-[var(--accent)] text-black" : "text-[var(--dim)]"}`}>
                <span aria-hidden className={`grid h-8 w-8 place-items-center border text-lg leading-none ${active ? "hud-cut-sm border-black/50 bg-black/15" : "hud-cut-sm border-[var(--border)] bg-[var(--bg)]"}`}>{item.icon}</span>
                <span className="text-center text-[11px] font-bold uppercase leading-tight tracking-wide">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <div className="h-28" aria-hidden />

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 sm:items-center sm:justify-center" role="dialog"
          aria-label={confirm === "endRound" ? "Confirmar fin de ronda" : "Confirmar fin de partida"}>
          <button type="button" aria-label="Cancelar" onClick={() => setConfirm(null)} className="absolute inset-0 h-full w-full cursor-default" />
          <div className="sheet-enter relative w-full max-w-lg rounded-t-3xl border border-[var(--border)] bg-[var(--bg)] p-5 pb-safe-offset-5 sm:rounded-3xl">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--border)]" aria-hidden />
            <h3 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">
              {confirm === "endRound"
                ? (room.round >= 4 ? "¿Terminar la batalla?" : `¿Terminar la ronda ${room.round}?`)
                : "¿Finalizar la partida?"}
            </h3>
            <p className="mt-2 leading-relaxed text-[var(--dim)] break-words">
              {confirm === "endRound"
                ? (room.round >= 4
                  ? "Es el Punto de Inflexión 4: la partida quedará terminada con el marcador actual para todos los jugadores."
                  : `Pasarán a la ronda ${room.round + 1}: todos los agentes quedan preparados (sin Ya jugué ni Reacción), cada jugador gana +1 PM y se tira iniciativa para ver quién empieza. Se aplica a toda la sala.`)
                : "La partida quedará terminada con el marcador actual para todos los jugadores. Podrán seguir consultándola, pero ya no jugar."}
            </p>
            <div className="mt-4 grid gap-2">
              <BigButton tone={confirm === "finish" ? "danger" : "accent"} onClick={() => {
                const action = confirm;
                setConfirm(null);
                if (action === "endRound") endRound(); else finishGame();
              }}>
                {confirm === "endRound"
                  ? (room.round >= 4 ? "Sí, terminar batalla" : `Sí, empezar ronda ${room.round + 1}`)
                  : "Sí, finalizar partida"}
              </BigButton>
              <BigButton tone="ghost" onClick={() => setConfirm(null)}>Cancelar</BigButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* Iniciativa de ronda: cada jugador tira su dado 3D de su color, el
   resultado se sincroniza, y el ganador elige quién empieza. Empate en lo
   más alto = todos vuelven a tirar. */
function InitiativeScreen({ room, me, save }: { room: RoomState; me: PlayerState; save: SaveFn }) {
  const init = room.initiative;
  if (!init) return null;
  const myRoll = init.rolls[me.id];
  const allRolled = room.players.every((p) => init.rolls[p.id] !== undefined);
  const winner = init.winnerId ? room.players.find((p) => p.id === init.winnerId) : undefined;
  const iAmWinner = winner?.id === me.id;

  const roll = () => {
    const value = d6();
    void save((d) => {
      if (!d.initiative || d.initiative.done) return;
      d.initiative.rolls[me.id] = value;
      pushLog(d, `🎲 Iniciativa R${d.initiative.round}: ${me.name} saca un ${value}.`);
      const rolls = d.players.map((p) => d.initiative?.rolls[p.id]);
      if (rolls.every((r) => r !== undefined)) {
        const max = Math.max(...rolls.map((r) => r ?? 0));
        const top = d.players.filter((p) => d.initiative?.rolls[p.id] === max);
        if (top.length === 1 && top[0]) {
          d.initiative.winnerId = top[0].id;
          pushLog(d, `🎲 Iniciativa R${d.initiative.round}: gana ${top[0].name} con un ${max} y elige quién empieza.`);
        } else {
          d.initiative.rolls = {};
          d.initiative.winnerId = null;
          pushLog(d, `🎲 Iniciativa R${d.initiative.round}: empate a ${max}. ¡Todos vuelven a tirar!`);
        }
      }
    });
  };

  const chooseFirst = (firstId: string) => void save((d) => {
    if (!d.initiative) return;
    const first = d.players.find((p) => p.id === firstId);
    d.turnPlayerId = firstId;
    d.phase = "Estrategia";
    d.initiative.done = true;
    pushLog(d, `Ronda ${d.round}: empieza ${first?.name ?? "—"} (elegido por ${me.name}). Fase de Estrategia.`);
  });

  const skip = () => void save((d) => {
    if (!d.initiative) return;
    d.initiative.done = true;
    d.phase = "Estrategia";
    pushLog(d, `Ronda ${d.round}: iniciativa saltada por ${me.name}; empieza ${d.players.find((p) => p.id === d.turnPlayerId)?.name ?? "—"}.`);
  });

  const playerPanel = (p: PlayerState, big: boolean) => {
    const value = init.rolls[p.id];
    const faction = getFactionById(p.factionId);
    const isWinner = winner?.id === p.id;
    const dieSize = big ? 104 : 84;
    return (
      <div key={p.id}
        className={`hud-cut relative flex min-w-0 flex-col items-center gap-1 overflow-hidden border-2 px-2 pb-3 pt-2 text-center ${isWinner ? "winner-glow bg-[#2a1608]" : "bg-[var(--bg)]"}`}
        style={{ borderColor: isWinner ? "var(--accent)" : p.color }}
        aria-label={`Iniciativa de ${p.name}: ${value !== undefined ? `sacó un ${value}` : "sin tirar todavía"}${isWinner ? ". Ganó la iniciativa" : ""}`}>
        <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: p.color }} />
        {faction && factionImage(faction) && (
          <img src={factionImage(faction)} alt="" className={`${big ? "h-24 w-20" : "h-16 w-14"} hud-cut-sm mt-1 object-cover object-top`} />
        )}
        <p className="max-w-full font-[family-name:var(--font-condensed)] text-xl font-bold uppercase leading-none break-words">
          {shortName(p.name)}
          {p.id === me.id && <span className="ml-1 rounded bg-[var(--accent)] px-1 align-middle text-[9px] font-bold text-black">TÚ</span>}
        </p>
        <p className="max-w-full text-[11px] font-semibold uppercase tracking-wide text-[var(--dim)] break-words">{faction?.name}</p>
        <div className="my-1 grid place-items-center" style={{ height: dieSize + 8 }}>
          {value !== undefined ? (
            <Die key={`${p.id}-${value}-${init.round}`} value={value} color={p.color} size={dieSize} />
          ) : (
            <span aria-hidden className="hud-cut grid place-items-center border-2 border-dashed font-[family-name:var(--font-condensed)] text-5xl font-bold"
              style={{ borderColor: p.color, color: p.color, width: dieSize - 12, height: dieSize - 12 }}>?</span>
          )}
        </div>
        {isWinner ? (
          <span className="check-pop rounded bg-[var(--accent)] px-2 py-1 font-[family-name:var(--font-condensed)] text-base font-bold uppercase leading-none text-black">
            🏆 Gana con {value}
          </span>
        ) : (
          <p className="font-mono text-sm font-bold" style={{ color: p.color }}>
            {value !== undefined ? `Sacó un ${value}` : "Sin tirar"}
          </p>
        )}
      </div>
    );
  };

  const meFirst = [me, ...room.players.filter((p) => p.id !== me.id)];
  const twoPlayers = room.players.length === 2;

  return (
    <Panel className="relative overflow-hidden">
      {/* Barrido de ronda al entrar a la iniciativa */}
      <span key={`sweep-${init.round}`} aria-hidden
        className="round-sweep pointer-events-none absolute inset-y-0 left-0 z-20 w-1/4 bg-gradient-to-r from-transparent via-[var(--accent)]/45 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
            ⌖ Punto de Inflexión {init.round}/4 · Fase de Estrategia
          </p>
          <h2 className="mt-0.5 whitespace-nowrap font-[family-name:var(--font-condensed)] text-[32px] font-bold uppercase leading-none min-[380px]:text-4xl">
            🎲 Iniciativa
          </h2>
        </div>
        <span className="hud-octagon grid h-12 w-12 shrink-0 place-items-center bg-[var(--accent)] text-center font-[family-name:var(--font-condensed)] text-sm font-bold uppercase leading-none text-black"
          aria-label={`Ronda ${init.round} de 4`}>
          R{init.round}/4
        </span>
      </div>
      <p className="mt-1.5 text-sm text-[var(--dim)] break-words" aria-live="polite">
        {winner
          ? iAmWinner
            ? `¡Ganaste la iniciativa! Elige quién empieza la ronda ${init.round}.`
            : `${winner.name} ganó la iniciativa y elige quién empieza…`
          : myRoll !== undefined
            ? "Ya tiraste. Esperando a que tire el resto de la sala…"
            : "Tira tu dado de tu color: el resultado más alto elige quién empieza. Empate en lo más alto = todos repiten."}
      </p>

      {twoPlayers ? (
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-1.5">
          <div className="vs-left min-w-0">{playerPanel(meFirst[0] as PlayerState, true)}</div>
          <div className="vs-clash z-10 flex items-center justify-center">
            <span aria-hidden className="hud-octagon grid h-12 w-12 place-items-center bg-[var(--accent)] font-[family-name:var(--font-condensed)] text-xl font-bold italic text-black shadow-lg">VS</span>
          </div>
          <div className="vs-right min-w-0">{playerPanel(meFirst[1] as PlayerState, true)}</div>
        </div>
      ) : (
        <div className={`mt-4 grid gap-2.5 ${room.players.length === 1 ? "mx-auto max-w-[240px] grid-cols-1" : "grid-cols-2"}`}>
          {meFirst.map((p) => playerPanel(p, room.players.length === 1))}
        </div>
      )}

      <div className="mt-4 grid gap-2">
        {!winner && myRoll === undefined && (
          <BigButton onClick={roll}>🎲 Tirar mi dado de iniciativa</BigButton>
        )}
        {!winner && myRoll !== undefined && !allRolled && (
          <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-3 text-center font-semibold text-[var(--dim)] break-words" role="status">
            <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)] align-middle" />
            Esperando tiradas: {room.players.filter((p) => init.rolls[p.id] === undefined).map((p) => p.name).join(", ")}…
          </p>
        )}
        {winner && iAmWinner && (
          <>
            <p className="text-center font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">
              ¿Quién empieza la ronda {init.round}?
            </p>
            <div className={`grid gap-2 ${room.players.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
              {meFirst.map((p) => {
                const faction = getFactionById(p.factionId);
                return (
                  <button key={p.id} type="button" onClick={() => chooseFirst(p.id)}
                    aria-label={p.id === me.id ? "Empiezo yo" : `Empieza ${p.name}`}
                    className={`hud-cut flex min-h-16 items-center gap-2 border-2 px-2.5 py-2 text-left ${
                      p.id === me.id ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--surface)]"
                    }`}>
                    {faction && factionImage(faction) && (
                      <img src={factionImage(faction)} alt="" className="hud-cut-sm h-11 w-9 shrink-0 object-cover object-top" />
                    )}
                    <span className="min-w-0">
                      <span className="block font-[family-name:var(--font-condensed)] text-lg font-bold uppercase leading-none break-words">
                        {p.id === me.id ? "Empiezo yo" : `Empieza ${shortName(p.name)}`}
                      </span>
                      <span className={`mt-0.5 block text-[11px] font-semibold break-words ${p.id === me.id ? "text-black/70" : "text-[var(--dim)]"}`}>
                        {faction?.name}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        {winner && !iAmWinner && (
          <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-3 text-center font-semibold text-[var(--dim)] break-words" role="status">
            <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)] align-middle" />
            {winner.name} está eligiendo quién empieza…
          </p>
        )}
        {me.id === room.hostId && (
          <button type="button" onClick={skip}
            className="min-h-11 font-semibold text-[var(--dim)] underline underline-offset-4">
            Saltar iniciativa (anfitrión)
          </button>
        )}
      </div>
      <div className="mt-3">
        <LogPanel room={room} plain limit={3} />
      </div>
    </Panel>
  );
}

function LogPanel({ room, plain = false, limit = 20 }: { room: RoomState; plain?: boolean; limit?: number }) {
  if (room.log.length === 0) return null;
  const content = (
    <>
      <h2 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase tracking-wide">Registro de batalla</h2>
      <ul className="mt-2 grid gap-1 font-mono text-[13px] leading-relaxed text-[var(--dim)]">
        {room.log.slice(0, limit).map((line, i) => <li key={i} className="break-words"><span className="font-bold text-[var(--accent)]">▸</span> {line}</li>)}
      </ul>
    </>
  );
  return plain ? <div className="border-t border-[var(--border)] pt-3">{content}</div> : <Panel>{content}</Panel>;
}

function statusOf(t: OperativeTemplate, op: OpState) {
  const remaining = t.wounds - op.damage;
  const dead = remaining <= 0;
  const hurt = !dead && remaining < t.wounds / 2;
  return { remaining, dead, hurt };
}

function ToggleChip({ checked, label, ariaLabel, onToggle }: {
  checked: boolean; label: string; ariaLabel: string; onToggle: () => void;
}) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={ariaLabel} onClick={onToggle}
      className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border px-2 py-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase tracking-wide transition-colors ${checked ? "border-[var(--accent)] bg-[#2a1608] text-[var(--text)]" : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"}`}>
      <span aria-hidden className={`grid h-5 w-5 shrink-0 place-items-center rounded border text-sm ${checked ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--dim)]"}`}>
        {checked && <span key="on" className="check-pop inline-block">✓</span>}
      </span>
      {label}
    </button>
  );
}

/* ---------- Colección de minis (ref. 4) y character sheet (refs. 5-8, 10) ---------- */

function SegmentedBar({ value, max, color }: { value: number; max: number; color: string }) {
  const segments = clamp(max, 1, 20);
  const filled = Math.round((clamp(value, 0, max) / Math.max(1, max)) * segments);
  return (
    <span className="flex min-w-0 flex-1 gap-[2px]" aria-hidden>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className="h-2 min-w-0 flex-1 -skew-x-12 ring-1 ring-black/60"
          style={{ backgroundColor: i < filled ? color : "rgba(0,0,0,0.55)" }} />
      ))}
    </span>
  );
}

/* Iconos de la hoja del space Vigías, adaptados al HUD: triángulo LPA,
   flecha MOV, escudo SALV, gota HERIDAS. */
function StatIcon({ kind, className = "h-3 w-3" }: { kind: "lpa" | "mov" | "salv" | "heridas"; className?: string }) {
  const paths: Record<typeof kind, string> = {
    lpa: "M12 3 L22 20 L2 20 Z",
    mov: "M3 9 L13 9 L13 4 L22 12 L13 20 L13 15 L3 15 Z",
    salv: "M12 2 L21 5 V12 C21 17 17 20.5 12 22 C7 20.5 3 17 3 12 V5 Z",
    heridas: "M12 2 C12 2 5 10.5 5 15 A7 7 0 0 0 19 15 C19 10.5 12 2 12 2 Z",
  };
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 text-[var(--accent)]`} aria-hidden="true">
      <path d={paths[kind]} fill="currentColor" />
    </svg>
  );
}

interface AgentStats { lpa: number; mov: number; salv: number; heridas: number; heridasMax: number; hurt?: boolean }

/* Bloque 2x2 de stats del space Vigías (LPA/MOV/SALV/HERIDAS con icono,
   etiqueta clara y número grande condensado), en piel HUD negro/naranja.
   Herido: MOV efectivo en rojo con el base tachado. */
function StatBlock({ stats, large = false }: { stats: AgentStats; large?: boolean }) {
  const movEffective = stats.hurt ? Math.max(1, stats.mov - 2) : stats.mov;
  const cells = [
    { icon: "lpa" as const, label: "LPA", value: String(stats.lpa), reduced: false, small: false },
    { icon: "mov" as const, label: "MOV", value: `${movEffective}"`, reduced: !!stats.hurt, small: false },
    { icon: "salv" as const, label: "SALV", value: `${stats.salv}+`, reduced: false, small: false },
    { icon: "heridas" as const, label: "HERIDAS", value: `${Math.max(0, stats.heridas)}/${stats.heridasMax}`, reduced: false, small: true },
  ];
  return (
    <dl aria-label={`LPA ${stats.lpa}, movimiento ${movEffective} pulgadas${stats.hurt ? ` (herido, base ${stats.mov})` : ""}, salvación ${stats.salv}+, heridas ${Math.max(0, stats.heridas)} de ${stats.heridasMax}`}
      className={`grid grid-cols-2 text-center ${large ? "gap-1.5" : "gap-1"}`}>
      {cells.map((cell) => (
        <div key={cell.label}
          className={`hud-cut-sm border px-1 ${large ? "py-2.5" : "py-1.5"} ${cell.reduced ? "border-[var(--danger)] bg-[#2a0d0e]" : "border-[var(--border)]/70 bg-black/40"}`}>
          <dt className={`flex items-center justify-center gap-1 font-mono font-bold uppercase tracking-wider text-[var(--dim)] ${large ? "text-[11px]" : "text-[10px]"}`}>
            <StatIcon kind={cell.icon} className={large ? "h-4 w-4" : "h-3.5 w-3.5"} />
            <span>{cell.label}</span>
          </dt>
          <dd className={`font-[family-name:var(--font-condensed)] font-bold leading-tight tabular-nums ${large ? (cell.small ? "text-2xl" : "text-3xl") : (cell.small ? "text-lg" : "text-2xl")} ${cell.reduced ? "text-[var(--danger)]" : ""}`}>
            {cell.value}
            {cell.reduced && (
              <span className={`ml-1 align-middle font-bold text-[var(--dim)] line-through ${large ? "text-base" : "text-[11px]"}`}>
                {stats.mov}"
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface CardBadge { text: string; className: string }

/* Tarjeta de colección: franja de estado arriba, retrato, nombre, chip de
   nivel (HER) y progreso segmentado, como la colección de la ref. 4. */
function CollectionCard({ image, name, sub, subColor, stats, badge, cornerIcon, chip, chipText,
  progress, borderColor, dimmed = false, selected = false, index = 0, ariaLabel, onOpen, openButtonProps, footer, orderChip,
  hurt = false, dead = false }: {
  image?: string; name: string; sub?: string; subColor?: string; stats?: AgentStats;
  badge?: CardBadge; cornerIcon?: string; chip?: string; chipText?: string;
  progress?: { value: number; max: number; color: string } | null;
  borderColor?: string; dimmed?: boolean; selected?: boolean; index?: number;
  hurt?: boolean; dead?: boolean;
  ariaLabel?: string; onOpen?: () => void;
  openButtonProps?: ButtonHTMLAttributes<HTMLButtonElement>; footer?: ReactNode;
  orderChip?: ReactNode;
}) {
  const content = (
    <>
      {image ? (
        <img src={image} alt="" loading="lazy" className="h-36 w-full shrink-0 object-cover object-top sm:h-40" />
      ) : (
        <span aria-hidden className="grid h-36 w-full shrink-0 place-items-center bg-[var(--surface2)] text-4xl text-[var(--dim)] sm:h-40">⌖</span>
      )}
      <span className="flex min-w-0 flex-1 flex-col p-2">
        <span className="line-clamp-2 min-h-[2.1em] font-[family-name:var(--font-condensed)] text-lg font-bold uppercase leading-[1.05] break-words">
          {name}
        </span>
        {sub && (
          <span className="mt-0.5 block break-words text-[13px] font-semibold leading-tight" style={{ color: subColor ?? "var(--dim)" }}>{sub}</span>
        )}
        {progress && (
          <span className="mt-2 flex items-center gap-1.5" aria-label={`Heridas ${progress.value} de ${progress.max}`}>
            <StatIcon kind="heridas" className="h-4 w-4" />
            <SegmentedBar value={progress.value} max={progress.max} color={progress.color} />
            <span className="shrink-0 font-[family-name:var(--font-condensed)] text-lg font-bold leading-none tabular-nums">
              {progress.value}<span className="text-[var(--dim)]">/{progress.max}</span>
            </span>
          </span>
        )}
        {stats && <span className="mt-2 block"><StatBlock stats={stats} /></span>}
        {stats?.hurt && (
          <span className="mt-1.5 block border border-[var(--danger)] bg-[#2a0d0e] px-1 py-1 text-center text-[11px] font-bold leading-tight text-[var(--danger)]">
            Herido: MOV −2", Impacto +1
          </span>
        )}
        {!progress && chip && (
          <span className="mt-auto flex items-center gap-1.5 pt-2">
            <span className="grid h-7 min-w-7 shrink-0 place-items-center border border-[var(--border)] bg-[var(--bg)] px-1 font-mono text-sm font-bold text-[var(--accent)]">
              {chip}
            </span>
            {chipText && (
              <span className="min-w-0 truncate text-[11px] font-semibold text-[var(--dim)]">{chipText}</span>
            )}
          </span>
        )}
      </span>
    </>
  );
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms`, borderColor: borderColor ?? "var(--border)" } as CSSProperties}
      className={`collection-card card-pop hud-cut flex h-full min-w-0 flex-col overflow-hidden border-2 ${hurt && !dead ? "hurt-frame" : ""} ${selected ? "ring-2 ring-[var(--accent)]" : ""}`}>
      {badge && (
        <span className={`absolute left-1/2 top-0 z-10 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] ${badge.className}`}>
          {badge.text}
        </span>
      )}
      {cornerIcon && (
        <span aria-hidden className="hud-octagon absolute left-1.5 top-1.5 z-10 grid h-7 w-7 place-items-center bg-black/75 text-sm text-[var(--accent)] ring-1 ring-[var(--accent)]/70">
          {cornerIcon}
        </span>
      )}
      {orderChip}
      {dead && (
        <span aria-hidden className="stamp-in pointer-events-none absolute left-1/2 top-[22%] z-20 whitespace-nowrap border-[3px] border-[var(--danger)] bg-black/55 px-2 py-0.5 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-[0.18em] text-[var(--danger)]">
          Incapacitado
        </span>
      )}
      {/* Ya jugó (o incapacitado): la tarjeta se oscurece y desatura como en
          el space Vigías, pero el retrato sigue legible y los botones del
          pie, el badge y el chip de orden quedan a plena luz. Al preparar
          la nueva ronda (activated=false) vuelve a su brillo normal. */}
      {onOpen ? (
        <button type="button" aria-label={ariaLabel} aria-haspopup="dialog" onClick={onOpen} {...openButtonProps}
          className={`flex min-w-0 flex-1 flex-col text-left transition-[filter] duration-300 ${dimmed ? "[filter:saturate(0.4)_brightness(0.68)]" : ""}`}>
          {content}
        </button>
      ) : (
        <div className={`flex min-w-0 flex-1 flex-col transition-[filter] duration-300 ${dimmed ? "[filter:saturate(0.4)_brightness(0.68)]" : ""}`}>{content}</div>
      )}
      {footer}
    </article>
  );
}

interface StripItem {
  key: string; label: string; image?: string; selected: boolean; dead?: boolean;
  dimmed?: boolean; onSelect: () => void;
}

/* Character sheet individual (refs. 5, 6, 7, 8, 10 con piel HUD negro/naranja):
   figura protagonista con retícula, nombre enorme, stats segmentados, filas
   inclinadas, armas como habilidades y tira de agentes para cambiar sin cerrar. */
function CharacterSheet({ t, color, ownerLabel, indexLabel, badges, remaining, hurt, dead,
  metaRows, controls, strip, stripLabel, onClose, onPrev, onNext, faction, cpAvailable, onUsePloy }: {
  t: OperativeTemplate; color: string; ownerLabel: string; indexLabel: string;
  badges: CardBadge[]; remaining: number; hurt: boolean; dead: boolean;
  metaRows: { label: string; value: string }[]; controls?: ReactNode;
  strip: StripItem[]; stripLabel: string;
  onClose: () => void; onPrev?: () => void; onNext?: () => void;
  faction?: FactionData; cpAvailable?: number; onUsePloy?: (ploy: FactionPloy) => void;
}) {
  const movEffective = hurt ? Math.max(1, t.mov - 2) : t.mov;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end bg-black/75 sm:items-center sm:justify-center" role="dialog" aria-label={`Ficha de ${t.role}`}>
      <button type="button" aria-label="Cerrar ficha (fondo)" onClick={onClose} className="absolute inset-0 h-full w-full cursor-default" />
      <div className="sheet-enter relative max-h-[94dvh] w-full max-w-3xl overflow-y-auto border border-[var(--border)] bg-[var(--bg)] px-4 shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-30 -mx-4 flex items-center gap-2 border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 py-2 backdrop-blur">
          <button type="button" onClick={onClose} aria-label="Cerrar ficha"
            className="hud-cut-sm flex min-h-11 items-center gap-1.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase tracking-wide">
            ← Colección
          </button>
          <p className="min-w-0 flex-1 truncate text-center font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
            Agent profile
          </p>
          <span aria-hidden className="hud-octagon grid h-9 w-9 shrink-0 place-items-center text-sm font-bold text-black" style={{ background: color }}>
            {indexLabel.replace(/\D/g, "") || "KT"}
          </span>
        </div>

        <div className="grid gap-4 pt-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* Figura protagonista con retícula (refs. 1/5/7) */}
          <div className="hud-panel hud-cut hero-in relative min-h-60 overflow-hidden border-2 sm:min-h-full" style={{ borderColor: color }}>
            <div className="hud-reticle absolute inset-0" aria-hidden />
            {img(t.portraitUrl) && (
              <img src={img(t.portraitUrl)} alt={`Figurita de ${t.role}`}
                className={`absolute inset-0 h-full w-full object-cover object-top ${dead ? "grayscale" : ""}`} />
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/92 via-black/45 to-transparent p-3 pt-14" aria-hidden>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">{indexLabel} · {ownerLabel}</p>
            </div>
            <div className="absolute left-2 top-2 flex max-w-[75%] flex-wrap gap-1.5">
              {badges.map((b) => (
                <span key={b.text} className={`px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] ${b.className}`}>{b.text}</span>
              ))}
            </div>
            {onPrev && (
              <button type="button" onClick={onPrev} aria-label="Agente anterior"
                className="hud-octagon absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center bg-black/70 text-xl font-bold text-[var(--accent)] ring-1 ring-[var(--accent)]/70">‹</button>
            )}
            {onNext && (
              <button type="button" onClick={onNext} aria-label="Agente siguiente"
                className="hud-octagon absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center bg-black/70 text-xl font-bold text-[var(--accent)] ring-1 ring-[var(--accent)]/70">›</button>
            )}
            <div className="hud-stripes absolute inset-x-0 bottom-0 h-1.5 opacity-80" aria-hidden />
          </div>

          {/* Nombre, stats segmentados y filas inclinadas (refs. 6/8/10) */}
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
              ⌖ {t.keywords.includes("Líder") ? "Líder" : "Agente"} · peana {t.baseMm}mm
            </p>
            <h3 className="mt-1 font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase leading-[0.92] break-words sm:text-5xl">
              {t.role}
            </h3>
            <p className="mt-1 text-lg font-semibold break-words" style={{ color }}>“{t.codename}” · {ownerLabel}</p>
            {dead && <p className="mt-1 font-bold text-[var(--danger)]">INCAPACITADO</p>}
            {hurt && <p className="mt-1 text-sm font-bold text-[var(--danger)] break-words">HERIDO · MOV −2" · Impacto empeora 1</p>}
            <div className="mt-3 flex items-center gap-2" aria-label={`Heridas ${Math.max(0, remaining)} de ${t.wounds}`}>
              <StatIcon kind="heridas" className="h-5 w-5" />
              <SegmentedBar value={Math.max(0, remaining)} max={t.wounds} color={dead || hurt ? "var(--danger)" : "var(--ok)"} />
              <span className="shrink-0 font-[family-name:var(--font-condensed)] text-2xl font-bold leading-none tabular-nums">
                {Math.max(0, remaining)}<span className="text-[var(--dim)]">/{t.wounds}</span>
              </span>
            </div>
            {t.keywords.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {t.keywords.map((k) => (
                  <span key={k} className="hud-cut-sm border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">{k}</span>
                ))}
              </div>
            )}
            <div className="mt-4" aria-label={`Estadísticas de ${t.role}`}>
              <StatBlock large stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: remaining, heridasMax: t.wounds, hurt }} />
              {hurt && (
                <p role="status" className="mt-1.5 border border-[var(--danger)] bg-[#2a0d0e] px-2.5 py-2 text-sm font-bold leading-snug text-[var(--danger)] break-words">
                  Herido: MOV {t.mov}" → {movEffective}" (−2") y el Impacto de sus armas empeora en 1.
                </p>
              )}
            </div>
            {metaRows.length > 0 && (
              <div className="mt-4 grid gap-1.5 px-1" aria-label="Estado del agente">
                {metaRows.map((row) => (
                  <div key={row.label} className="-skew-x-6 border-l-4 border-[var(--accent)] bg-[var(--surface2)] px-3 py-1.5">
                    <div className="flex skew-x-6 items-baseline justify-between gap-3">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dim)]">{row.label}</span>
                      <span className="text-right font-[family-name:var(--font-condensed)] text-lg font-bold uppercase leading-none break-words">{row.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {controls}
          </div>
        </div>

        <h4 className="mb-2 mt-6 flex items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-wide">
          Armas <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">KT//ARM</span>
        </h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {t.weapons.map((w) => <WeaponLine key={w.id} weapon={w} />)}
        </div>
        {t.rules.length > 0 && (
          <>
            <h4 className="mb-2 mt-5 flex items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-wide">
              Habilidades <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">KT//SKL</span>
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {t.rules.map((r) => (
                <div key={r.name} className="hud-cut-sm flex gap-2.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                  <span aria-hidden className="hud-octagon grid h-10 w-10 shrink-0 place-items-center bg-[#2a1608] text-lg text-[var(--accent)] ring-1 ring-[var(--accent)]/60">✦</span>
                  <p className="min-w-0 text-sm leading-relaxed break-words">
                    <strong>{r.name}</strong>
                    {r.apCost !== undefined && <span className="ml-1.5 font-mono text-xs text-[var(--accent)]">{r.apCost} PA</span>}
                    <span className="block text-[var(--dim)]">{r.description}</span>
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {faction && (faction.ploys.length > 0 || faction.factionRules.length > 0) && (
          <>
            <h4 className="mb-2 mt-5 flex flex-wrap items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-wide">
              Estratagemas · {faction.name}
              <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">KT//STR</span>
              {cpAvailable !== undefined && (
                <span className="font-mono text-sm font-bold normal-case tracking-normal text-[var(--dim)]">tienes {cpAvailable} PM</span>
              )}
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {faction.ploys.map((ploy) => {
                const affordable = cpAvailable !== undefined && cpAvailable >= ploy.cpCost;
                return (
                  <div key={ploy.id} className="hud-cut-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <span aria-hidden className="hud-octagon grid h-10 w-10 shrink-0 place-items-center bg-[#2a1608] text-lg text-[var(--accent)] ring-1 ring-[var(--accent)]/60">
                        {ploy.kind === "strategy" ? "♟" : "⚡"}
                      </span>
                      <p className="min-w-0 flex-1 text-sm leading-relaxed break-words">
                        <strong>{ploy.name}</strong>
                        <span className="ml-1.5 whitespace-nowrap font-mono text-xs font-bold text-[var(--accent)]">
                          {ploy.kind === "strategy" ? "Estrategia" : "Tiroteo"} · {ploy.cpCost} PM
                        </span>
                        <span className="block text-[var(--dim)]">{ploy.description}</span>
                      </p>
                    </div>
                    {onUsePloy && (
                      <button type="button" disabled={!affordable} onClick={() => onUsePloy(ploy)}
                        aria-label={`Usar estratagema ${ploy.name} por ${ploy.cpCost} PM`}
                        className="hud-cut-sm mt-2 min-h-11 w-full border border-[var(--accent)] px-3 py-2 font-[family-name:var(--font-condensed)] text-base font-bold uppercase tracking-wide text-[var(--accent)] disabled:opacity-40">
                        {affordable ? `Usar · −${ploy.cpCost} PM` : `Sin PM suficientes (${cpAvailable ?? 0}/${ploy.cpCost})`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {faction.factionRules.length > 0 && (
              <>
                <h4 className="mb-2 mt-5 flex flex-wrap items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-wide">
                  Reglas de facción y equipo
                  <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">KT//FAC</span>
                </h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {faction.factionRules.map((r) => (
                    <div key={r.name} className="hud-cut-sm flex gap-2.5 border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
                      <span aria-hidden className="hud-octagon grid h-10 w-10 shrink-0 place-items-center bg-[#2a1608] text-lg text-[var(--accent)] ring-1 ring-[var(--accent)]/60">⬡</span>
                      <p className="min-w-0 text-sm leading-relaxed break-words">
                        <strong>{r.name}</strong>
                        {r.apCost !== undefined && <span className="ml-1.5 font-mono text-xs text-[var(--accent)]">{r.apCost} PA</span>}
                        <span className="block text-[var(--dim)]">{r.description}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* Tira de agentes (ref. 7): cambia de ficha sin cerrar */}
        {strip.length > 1 && (
          <div className="sticky bottom-0 z-30 -mx-4 mt-6 border-t-2 border-[var(--accent)]/70 bg-[var(--bg)]/96 px-4 pb-safe-offset-3 pt-2 backdrop-blur">
            <p className="mb-1.5 flex items-baseline justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--dim)]">
              <span>{stripLabel}</span>
              <span className="text-[var(--accent)]">{strip.findIndex((s) => s.selected) + 1}/{strip.length}</span>
            </p>
            <div className="agent-strip flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={stripLabel}>
              {strip.map((item) => (
                <button key={item.key} type="button" role="tab" aria-selected={item.selected}
                  aria-label={`Ver ficha de ${item.label}`} onClick={item.onSelect}
                  className="w-16 shrink-0 text-left">
                  {item.image ? (
                    <img src={item.image} alt="" loading="lazy"
                      className={`h-14 w-16 object-cover object-top ${item.dead ? "grayscale" : item.dimmed ? "[filter:saturate(0.4)_brightness(0.68)]" : ""} ${item.selected ? "border-2 border-[var(--accent)]" : "border border-[var(--border)] opacity-70"}`} />
                  ) : (
                    <span aria-hidden className="grid h-14 w-16 place-items-center border border-[var(--border)] bg-[var(--surface2)] text-xl">⌖</span>
                  )}
                  <span className={`mt-1 line-clamp-2 block min-h-[2.2em] break-words text-[9.5px] font-bold uppercase leading-tight ${item.selected ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {strip.length <= 1 && <div className="pb-safe-offset-5" aria-hidden />}
      </div>
    </div>,
    document.body,
  );
}

function statusBadge(t: OperativeTemplate, op: OpState): CardBadge {
  const { dead, hurt } = statusOf(t, op);
  if (dead) return { text: "Incapacitado", className: "bg-[var(--danger)] text-black" };
  if (hurt) return { text: "Herido", className: "bg-[var(--danger)] text-black" };
  if (op.reacted) return { text: "Reacción ✓", className: "bg-[var(--accent)] text-black" };
  if (op.activated) return { text: "Ya jugó ✓", className: "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" };
  return { text: "Por jugar", className: "bg-[var(--accent)] text-black" };
}

/* Ficha de un agente en partida, con tira para saltar a cualquier compañero. */
function AgentSheet({ player, initialUid, editable, save, playerId, onClose }: {
  player: PlayerState; initialUid: string; editable: boolean; save: SaveFn; playerId: string; onClose: () => void;
}) {
  const [currentUid, setCurrentUid] = useState(initialUid);
  const op = player.ops.find((o) => o.uid === currentUid) ?? player.ops[0];
  const t = op ? templateOf(player, op) : undefined;
  if (!op || !t) return null;
  const { remaining, dead, hurt } = statusOf(t, op);
  const idx = player.ops.findIndex((o) => o.uid === op.uid);
  const step = (delta: number) => {
    const next = player.ops[(idx + delta + player.ops.length) % player.ops.length];
    if (next) setCurrentUid(next.uid);
  };
  const update = (fn: (o: OpState) => void, undoLabel: string, logLine?: string) => void save((d) => {
    const p = d.players.find((x) => x.id === playerId);
    const target = p?.ops.find((x) => x.uid === op.uid);
    if (target) {
      fn(target);
      if (logLine) pushLog(d, logLine);
    }
  }, { undoLabel });
  const setDamage = (next: number) => {
    const clamped = clamp(next, 0, t.wounds);
    if (clamped === op.damage) return;
    const diff = clamped - op.damage;
    const left = t.wounds - clamped;
    update(
      (o) => { o.damage = clamped; },
      diff > 0 ? `Daño a ${t.role}` : `Curación a ${t.role}`,
      diff > 0
        ? `${t.role} (${player.name}) recibe ${diff} de daño → ${left}/${t.wounds}${left <= 0 ? " · ¡INCAPACITADO!" : ""}.`
        : `${t.role} (${player.name}) se cura ${-diff} → ${left}/${t.wounds}.`,
    );
  };
  const order = orderOf(op);
  const controls = (
    <>
      <div className="mt-4" role="group" aria-label={`Heridas de ${t.role}`}>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dim)]">Casillas de heridas</span>
          <span className="font-mono text-sm font-bold">{Math.max(0, remaining)}/{t.wounds} en pie</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: t.wounds }, (_, i) => editable ? (
            <button key={i} type="button" aria-label={`Marcar ${i + 1} de daño en ${t.role}`}
              onClick={() => setDamage(op.damage === i + 1 ? i : i + 1)}
              className={`h-11 min-w-8 flex-1 -skew-x-6 ${i < remaining ? "bg-[var(--ok)]" : "bg-[var(--danger)]/80"}`} />
          ) : (
            <span key={i} aria-hidden className={`h-8 min-w-8 flex-1 -skew-x-6 ${i < remaining ? "bg-[var(--ok)]" : "bg-[var(--danger)]/80"}`} />
          ))}
        </div>
        {editable && <p className="mt-1 text-xs text-[var(--dim)]">Toca una casilla para fijar el daño exacto.</p>}
        {!editable && <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">Solo lectura · agente rival</p>}
      </div>
      {/* Orden del agente: mismo glifo que la tarjeta y el selector al activar */}
      <div className="mt-4" role="group" aria-label={`Orden de ${t.role}: ${orderLabel(order)}`}>
        <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--dim)]">
          Orden {editable ? "· se elige al activar" : ""}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["engage", "conceal"] as OpOrder[]).map((o) => {
            const selected = order === o;
            const cls = `hud-cut-sm flex min-h-12 items-center justify-center gap-2 border-2 px-2 py-2.5 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-wide ${
              o === "engage"
                ? selected ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--accent)]/60 bg-[#2a1608] text-[var(--accent)]"
                : selected ? "border-[#9fc3e8] bg-[#9fc3e8] text-black" : "border-[#9fc3e8]/60 bg-[#0d1622] text-[#9fc3e8]"
            } ${editable ? "" : "opacity-80"}`;
            const content = (
              <>
                <OrderIcon order={o} className="h-6 w-6" />
                {orderLabel(o)}
                {selected && <span aria-hidden>✓</span>}
              </>
            );
            return editable ? (
              <button key={o} type="button" aria-pressed={selected}
                aria-label={`Orden ${orderLabel(o)} para ${t.role}`}
                onClick={() => {
                  if (selected) return;
                  update((target) => { target.order = o; },
                    `Orden ${orderLabel(o)} de ${t.role}`,
                    `${t.role} (${player.name}) pasa a orden ${orderLabel(o)}.`);
                }}
                className={cls}>{content}</button>
            ) : (
              <span key={o} aria-hidden className={cls}>{content}</span>
            );
          })}
        </div>
      </div>
      {editable && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" aria-label={`Daño · Recibe 1: ${t.role}`} onClick={() => setDamage(op.damage + 1)}
            className="hud-cut-sm min-h-12 border border-[var(--danger)] px-2 py-3 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase text-[var(--danger)]">
            − Daño 1
          </button>
          <button type="button" aria-label={`Curar · Quita 1: ${t.role}`} onClick={() => setDamage(op.damage - 1)}
            className="hud-cut-sm min-h-12 border border-[var(--ok)] px-2 py-3 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase text-[var(--ok)]">
            + Curar 1
          </button>
          <ToggleChip checked={op.activated} label="Ya jugué" ariaLabel={`Ya jugué: ${t.role}`}
            onToggle={() => update(
              (o) => { o.activated = !o.activated; },
              op.activated ? `Desmarcar Ya jugué de ${t.role}` : `Activación de ${t.role}`,
              op.activated ? undefined : `${t.role} (${player.name}) se activa en orden ${orderLabel(order)}.`,
            )} />
          <ToggleChip checked={op.reacted} label="Reacción" ariaLabel={`Reacción: ${t.role}`}
            onToggle={() => update(
              (o) => { o.reacted = !o.reacted; },
              `Reacción de ${t.role}`,
              op.reacted ? undefined : `${t.role} (${player.name}) usa su reacción.`,
            )} />
        </div>
      )}
    </>
  );
  return (
    <CharacterSheet
      t={t} color={player.color} ownerLabel={player.name}
      indexLabel={`KT-${String(idx + 1).padStart(2, "0")}`}
      badges={[
        statusBadge(t, op),
        order === "engage"
          ? { text: "En guardia", className: "bg-[var(--accent)] text-black" }
          : { text: "Oculto", className: "bg-black/80 text-[#9fc3e8] ring-1 ring-[#9fc3e8]/70" },
      ]}
      remaining={remaining} hurt={hurt} dead={dead}
      metaRows={[
        { label: "Estado", value: dead ? "Incapacitado" : hurt ? "Herido" : "En pie" },
        { label: "Orden", value: orderLabel(order) },
        { label: "Activación", value: op.activated ? "Ya jugó ✓" : "Por jugar" },
        { label: "Reacción", value: op.reacted ? "Usada ✓" : "Disponible" },
        { label: "Daño recibido", value: `${op.damage} / ${t.wounds}` },
      ]}
      faction={getFactionById(player.factionId)}
      cpAvailable={editable ? player.cp : undefined}
      onUsePloy={editable ? (ploy) => void save((d) => {
        const p = d.players.find((x) => x.id === playerId);
        if (!p || p.cp < ploy.cpCost) return;
        p.cp -= ploy.cpCost;
        pushLog(d, `${p.name} usa la estratagema «${ploy.name}» (−${ploy.cpCost} PM → ${p.cp} PM).`);
      }, { undoLabel: `Estratagema ${ploy.name} de ${player.name}` }) : undefined}
      controls={controls}
      stripLabel={editable ? "Mi comando · toca para cambiar" : `Comando de ${player.name} · toca para cambiar`}
      strip={player.ops.flatMap((o) => {
        const ot = templateOf(player, o);
        if (!ot) return [];
        return [{
          key: o.uid, label: ot.role, image: img(ot.portraitUrl),
          selected: o.uid === op.uid, dead: statusOf(ot, o).dead, dimmed: o.activated,
          onSelect: () => setCurrentUid(o.uid),
        }];
      })}
      onClose={onClose}
      onPrev={player.ops.length > 1 ? () => step(-1) : undefined}
      onNext={player.ops.length > 1 ? () => step(1) : undefined}
    />
  );
}

/* Ficha de biblioteca: misma character sheet, sin estado de partida. */
function LibraryAgentSheet({ faction, initialId, onClose }: {
  faction: FactionData; initialId: string; onClose: () => void;
}) {
  const [currentId, setCurrentId] = useState(initialId);
  const t = faction.operatives.find((o) => o.id === currentId) ?? faction.operatives[0];
  if (!t) return null;
  const idx = faction.operatives.findIndex((o) => o.id === t.id);
  const step = (delta: number) => {
    const next = faction.operatives[(idx + delta + faction.operatives.length) % faction.operatives.length];
    if (next) setCurrentId(next.id);
  };
  return (
    <CharacterSheet
      t={t} color="var(--accent)" ownerLabel={faction.name}
      indexLabel={`KT-${String(idx + 1).padStart(2, "0")}`}
      badges={[t.keywords.includes("Líder")
        ? { text: "Líder", className: "bg-[var(--accent)] text-black" }
        : { text: faction.allegiance, className: "bg-[var(--surface2)] text-[var(--text)] ring-1 ring-[var(--border)]" }]}
      remaining={t.wounds} hurt={false} dead={false}
      metaRows={[
        { label: "Facción", value: faction.name },
        { label: "Armas", value: String(t.weapons.length) },
        { label: "Habilidades", value: String(t.rules.length) },
        { label: "Peana", value: `${t.baseMm}mm` },
      ]}
      faction={faction}
      stripLabel={`${faction.name} · toca para cambiar`}
      strip={faction.operatives.map((o) => ({
        key: o.id, label: o.role, image: img(o.portraitUrl),
        selected: o.id === t.id, onSelect: () => setCurrentId(o.id),
      }))}
      onClose={onClose}
      onPrev={faction.operatives.length > 1 ? () => step(-1) : undefined}
      onNext={faction.operatives.length > 1 ? () => step(1) : undefined}
    />
  );
}

/* Daño/curación flotante: al cambiar las heridas (propio, rival o por
   sincronización) sube un −N rojo o +N verde sobre la tarjeta. */
function DamageFloat({ damage }: { damage: number }) {
  const prevRef = useRef(damage);
  const [delta, setDelta] = useState<{ value: number; key: number } | null>(null);
  useEffect(() => {
    const diff = damage - prevRef.current;
    prevRef.current = damage;
    if (diff === 0) return;
    setDelta({ value: diff, key: Date.now() });
    const timer = window.setTimeout(() => setDelta(null), 980);
    return () => window.clearTimeout(timer);
  }, [damage]);
  if (!delta) return null;
  const hurt = delta.value > 0;
  return (
    <span key={delta.key} aria-hidden
      className="float-delta pointer-events-none absolute right-3 top-16 z-30 font-[family-name:var(--font-condensed)] text-4xl font-bold leading-none"
      style={{ color: hurt ? "var(--danger)" : "var(--ok)", textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>
      {hurt ? `−${delta.value}` : `+${-delta.value} ♥`}
    </span>
  );
}

/* Mi mini en la colección: tarjeta escaneable con acciones rápidas al pie
   (− daño · ✓ ya jugué · + curar); tocarla abre su character sheet. */
function OperativeCard({ player, op, save, playerId, index = 0, reactionMode = false }: {
  player: PlayerState; op: OpState; save: SaveFn; playerId: string; index?: number;
  reactionMode?: boolean;
}) {
  const [sheet, setSheet] = useState(false);
  const [orderPick, setOrderPick] = useState<"activate" | "change" | null>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(0);
  const pressTimerRef = useRef<number | null>(null);
  const t = templateOf(player, op);
  if (!t) return null;
  const { remaining, dead, hurt } = statusOf(t, op);
  const update = (fn: (o: OpState) => void, undoLabel: string, logLine?: string) => void save((d) => {
    const p = d.players.find((x) => x.id === playerId);
    const target = p?.ops.find((x) => x.uid === op.uid);
    if (target) {
      fn(target);
      if (logLine) pushLog(d, logLine);
    }
  }, { undoLabel });
  const setDamage = (next: number) => {
    const clamped = clamp(next, 0, t.wounds);
    if (clamped === op.damage) return;
    const diff = clamped - op.damage;
    const left = t.wounds - clamped;
    update(
      (o) => { o.damage = clamped; },
      diff > 0 ? `Daño a ${t.role}` : `Curación a ${t.role}`,
      diff > 0
        ? `${t.role} (${player.name}) recibe ${diff} de daño → ${left}/${t.wounds}${left <= 0 ? " · ¡INCAPACITADO!" : ""}.`
        : `${t.role} (${player.name}) se cura ${-diff} → ${left}/${t.wounds}.`,
    );
  };
  /* Al activar se elige orden: tocar Ya jugué (o mantener pulsado) abre el
     selector; elegir marca activado con esa orden en un solo guardado. */
  const toggleActivated = () => {
    if (op.activated) {
      update((o) => { o.activated = false; }, `Desmarcar Ya jugué de ${t.role}`);
    } else {
      setOrderPick("activate");
    }
  };
  /* En modo contraacción el mismo botón marca la reacción usada. */
  const toggleReaction = () => {
    if (dead) return;
    update(
      (o) => { o.reacted = !o.reacted; },
      `Reacción de ${t.role}`,
      op.reacted ? undefined : `⚡ ${t.role} (${player.name}) usa su contraacción.`,
    );
  };
  const cancelPress = () => {
    if (pressTimerRef.current !== null) { window.clearTimeout(pressTimerRef.current); pressTimerRef.current = null; }
  };
  const quickBtn = "flex min-h-12 flex-col items-center justify-center gap-0 px-0.5 py-1 font-[family-name:var(--font-condensed)] text-[11px] font-bold uppercase leading-none tracking-wide";
  return (
    <div
      className="relative min-w-0"
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (touch) touchRef.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchEnd={(e) => {
        // Atajo tipo WhatsApp/Gmail: deslizar ← daño, → curar. Nunca es la
        // única vía: los botones del pie de la tarjeta hacen lo mismo.
        const start = touchRef.current;
        const touch = e.changedTouches[0];
        touchRef.current = null;
        if (!start || !touch || sheet) return;
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy) * 1.6) {
          suppressClickRef.current = Date.now();
          if (dx < 0) setDamage(op.damage + 1);
          else setDamage(op.damage - 1);
        }
      }}
      onClickCapture={(e) => {
        if (Date.now() - suppressClickRef.current < 350) { e.preventDefault(); e.stopPropagation(); }
      }}
    >
      <DamageFloat damage={op.damage} />
      <CollectionCard
        index={index}
        image={img(t.portraitUrl)}
        name={t.role}
        sub={`“${t.codename}”`}
        subColor={player.color}
        stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: remaining, heridasMax: t.wounds, hurt }}
        badge={statusBadge(t, op)}
        cornerIcon={t.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
        orderChip={<OrderChip order={orderOf(op)} role={t.role} onPick={() => setOrderPick("change")} />}
        chip={String(Math.max(0, remaining))}
        progress={{ value: Math.max(0, remaining), max: t.wounds, color: dead || hurt ? "var(--danger)" : "var(--ok)" }}
        borderColor={hurt || dead ? "var(--danger)" : player.color}
        dimmed={dead || (op.activated && !dead)}
        hurt={hurt} dead={dead}
        ariaLabel={`Ver ficha de ${t.role}`}
        onOpen={() => setSheet(true)}
        openButtonProps={{
          onPointerDown: () => {
            cancelPress();
            pressTimerRef.current = window.setTimeout(() => {
              // Atajo: mantener pulsado activa (eligiendo orden), desmarca,
              // o marca la reacción si estás en modo contraacción.
              suppressClickRef.current = Date.now();
              if (reactionMode) toggleReaction();
              else toggleActivated();
            }, 550);
          },
          onPointerUp: cancelPress, onPointerLeave: cancelPress, onPointerCancel: cancelPress,
          onContextMenu: (e) => e.preventDefault(),
        }}
        footer={(
          <div className="grid grid-cols-3 border-t border-[var(--border)] bg-black/35">
            <button type="button" aria-label={`Daño · Recibe 1: ${t.role}`}
              onClick={() => setDamage(op.damage + 1)}
              className={`${quickBtn} text-[var(--danger)] active:bg-[#2a0d0e]`}>
              <span aria-hidden className="text-lg leading-none">−</span>Daño
            </button>
            {reactionMode ? (
              <button type="button" role="checkbox" aria-checked={op.reacted} disabled={dead}
                aria-label={`Reacción: ${t.role}${op.reacted ? " (usada)" : ""}`}
                onClick={toggleReaction}
                className={`${quickBtn} border-x border-[#b388ff]/60 disabled:opacity-40 ${op.reacted ? "bg-[#b388ff] text-black" : "bg-[#1d1230] text-[#d7c2ff] active:bg-[#2a1a47]"}`}>
                <span key={op.reacted ? "on" : "off"} aria-hidden className={`text-base leading-none ${op.reacted ? "check-pop inline-block" : ""}`}>{op.reacted ? "✓" : "⚡"}</span>Reacción
              </button>
            ) : (
              <button type="button" role="checkbox" aria-checked={op.activated} aria-label={`Ya jugué: ${t.role}`}
                onClick={toggleActivated}
                className={`${quickBtn} border-x border-[var(--border)] ${op.activated ? "bg-[var(--accent)] text-black" : "text-[var(--dim)] active:bg-[var(--surface2)]"}`}>
                <span key={op.activated ? "on" : "off"} aria-hidden className={`text-base leading-none ${op.activated ? "check-pop inline-block" : ""}`}>{op.activated ? "✓" : "○"}</span>Ya jugué
              </button>
            )}
            <button type="button" aria-label={`Curar · Quita 1: ${t.role}`}
              onClick={() => setDamage(op.damage - 1)}
              className={`${quickBtn} text-[var(--ok)] active:bg-[#12240f]`}>
              <span aria-hidden className="text-lg leading-none">+</span>Curar
            </button>
          </div>
        )}
      />
      {sheet && (
        <AgentSheet player={player} initialUid={op.uid} editable save={save} playerId={playerId} onClose={() => setSheet(false)} />
      )}
      {orderPick && (
        <OrderPicker
          role={t.role}
          current={orderOf(op)}
          activating={orderPick === "activate"}
          onCancel={() => setOrderPick(null)}
          onChoose={(order) => {
            const activating = orderPick === "activate";
            setOrderPick(null);
            update(
              (o) => { o.order = order; if (activating) o.activated = true; },
              activating ? `Activación de ${t.role}` : `Orden ${orderLabel(order)} de ${t.role}`,
              activating
                ? `${t.role} (${player.name}) se activa en orden ${orderLabel(order)}.`
                : `${t.role} (${player.name}) pasa a orden ${orderLabel(order)}.`,
            );
          }}
        />
      )}
    </div>
  );
}

/* Mini rival en la colección, solo lectura; tocarla abre su character sheet. */
function RivalOpRow({ player, op, save, index = 0 }: { player: PlayerState; op: OpState; save: SaveFn; index?: number }) {
  const [sheet, setSheet] = useState(false);
  const t = templateOf(player, op);
  if (!t) return null;
  const { remaining, dead, hurt } = statusOf(t, op);
  return (
    <li className="relative min-w-0">
      <DamageFloat damage={op.damage} />
      <CollectionCard
        index={index}
        image={img(t.portraitUrl)}
        name={t.role}
        sub={`“${t.codename}”`}
        subColor={player.color}
        stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: remaining, heridasMax: t.wounds, hurt }}
        badge={statusBadge(t, op)}
        cornerIcon={t.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
        orderChip={<OrderChip order={orderOf(op)} role={t.role} />}
        chip={String(Math.max(0, remaining))}
        progress={{ value: Math.max(0, remaining), max: t.wounds, color: dead || hurt ? "var(--danger)" : "var(--ok)" }}
        borderColor={hurt || dead ? "var(--danger)" : player.color}
        dimmed={dead || op.activated}
        hurt={hurt} dead={dead}
        ariaLabel={`Ver ficha rival de ${t.role}`}
        onOpen={() => setSheet(true)}
      />
      {sheet && (
        <AgentSheet player={player} initialUid={op.uid} editable={false} save={save} playerId={player.id} onClose={() => setSheet(false)} />
      )}
    </li>
  );
}

/* ---------- Dados y combate ---------- */

function parseRule(rules: string[], pattern: RegExp): number | null {
  for (const r of rules) {
    const m = r.match(pattern);
    if (m?.[1]) return parseInt(m[1], 10);
  }
  return null;
}

type PlayTab = "comando" | "rival" | "combate" | "reglas" | "mas";

interface CombatResult {
  attack: number[]; defense: number[]; text: string; damage: number;
  defenderPlayerId: string; defenderUid: string; defenderName: string; defenderColor: string; applied: boolean;
  hit: number; critOn: number; save: number; critThrough: number;
}

/* Combate guiado paso a paso dentro de su pestaña: atacante → arma →
   objetivo → dados → aplicar daño, sin saltos de pantalla. */
function CombatPanel({ room, me, save, setNotice, goTab, finished }: {
  room: RoomState; me: PlayerState; save: SaveFn; setNotice: (s: string) => void;
  goTab: (tab: PlayTab) => void; finished: boolean;
}) {
  const rivals = room.players.filter((p) => p.id !== me.id);
  const myAlive = me.ops.filter((op) => { const t = templateOf(me, op); return t && op.damage < t.wounds; });
  const [mode, setMode] = useState<"combate" | "libre">("combate");
  const [step, setStep] = useState(0);
  const [attackerUid, setAttackerUid] = useState("");
  const [weaponId, setWeaponId] = useState("");
  const [defenderKey, setDefenderKey] = useState("");
  const [result, setResult] = useState<CombatResult | null>(null);
  const [freeCount, setFreeCount] = useState(3);
  const [freeRoll, setFreeRoll] = useState<number[]>([]);

  const attacker = me.ops.find((o) => o.uid === attackerUid);
  const attackerTemplate = attacker ? templateOf(me, attacker) : undefined;
  const weapon = attackerTemplate?.weapons.find((w) => w.id === weaponId);
  const defenderOptions = rivals.flatMap((r) => r.ops
    .filter((op) => { const t = templateOf(r, op); return t && op.damage < t.wounds; })
    .map((op) => ({ key: `${r.id}:${op.uid}`, player: r, op, template: templateOf(r, op) as OperativeTemplate })));
  const defender = defenderOptions.find((d) => d.key === defenderKey);

  const attackerHurt = attacker && attackerTemplate
    ? attackerTemplate.wounds - attacker.damage < attackerTemplate.wounds / 2 : false;
  const hitPreview = weapon ? clamp(weapon.hit + (attackerHurt ? 1 : 0), 2, 6) : null;
  const penetrationPreview = weapon ? (parseRule(weapon.rules, /^Penetración\s*(\d)/) ?? 0) : 0;

  const resetCombat = () => {
    setStep(0); setAttackerUid(""); setWeaponId(""); setDefenderKey(""); setResult(null);
  };

  const rollCombat = () => {
    if (!attacker || !attackerTemplate || !weapon || !defender) {
      setNotice("Falta atacante, arma u objetivo para resolver el combate.");
      return;
    }
    const hit = clamp(weapon.hit + (attackerHurt ? 1 : 0), 2, 6);
    const critOn = parseRule(weapon.rules, /Letal\s*(\d)\+/) ?? 6;
    const penetration = parseRule(weapon.rules, /^Penetración\s*(\d)/) ?? 0;
    const attack = Array.from({ length: weapon.atk }, d6);
    const defense = Array.from({ length: Math.max(0, 3 - penetration) }, d6);
    const atkCrit = attack.filter((v) => v >= critOn).length;
    const atkHit = attack.filter((v) => v >= hit && v < critOn).length;
    const defCrit = defense.filter((v) => v >= 6).length;
    const defSave = defense.filter((v) => v >= defender.template.save && v < 6).length;
    const critThrough = Math.max(0, atkCrit - defCrit);
    const hitThrough = Math.max(0, atkHit - defSave - Math.max(0, defCrit - atkCrit));
    const damage = critThrough * weapon.dmgCrit + hitThrough * weapon.dmgNormal;
    const label = `${me.name} · ${attackerTemplate.role} con ${weapon.name} → ${defender.template.role} (${defender.player.name})`;
    const text = `Impacto ${hit}+${attackerHurt ? " (herido)" : ""} · crítico ${critOn}+ · Penetración ${penetration} · Salvación ${defender.template.save}+. ` +
      `Pasan ${critThrough} crítico(s) y ${hitThrough} éxito(s): ${damage} de daño.`;
    setResult({
      attack, defense, text, damage,
      defenderPlayerId: defender.player.id, defenderUid: defender.op.uid,
      defenderName: defender.template.role, defenderColor: defender.player.color, applied: true,
      hit, critOn, save: defender.template.save, critThrough,
    });
    /* Sin clicks extra: la tirada aplica el daño y deja el log automático
       (quién pegó a quién, con qué, cuánto y cómo queda) en un solo guardado.
       Deshacer (↩ en el marcador) revierte tirada, daño y log. */
    void save((d) => {
      d.lastDice = { by: me.id, label, attack, defense, text, at: Date.now() };
      const p = d.players.find((x) => x.id === defender.player.id);
      const op = p?.ops.find((x) => x.uid === defender.op.uid);
      const t = p && op ? templateOf(p, op) : undefined;
      let outcome = "";
      if (op && t) {
        op.damage = clamp(op.damage + damage, 0, t.wounds);
        const left = t.wounds - op.damage;
        outcome = damage === 0
          ? ` Sin daño: ${t.role} sigue ${left}/${t.wounds}.`
          : ` ${t.role} queda ${left}/${t.wounds}${left <= 0 ? " · ¡INCAPACITADO!" : ""}.`;
      }
      pushLog(d,
        `⚔ ${attackerTemplate.role} (${me.name}) ${weapon.kind === "ranged" ? "dispara a" : "pega a"} ` +
        `${defender.template.role} (${defender.player.name}) con ${weapon.name}: ` +
        `${critThrough} crítico(s) y ${hitThrough} éxito(s) → ${damage} de daño.${outcome}`);
    }, { undoLabel: `Combate de ${attackerTemplate.role} contra ${defender.template.role}` });
  };

  const rollFree = () => {
    const rolls = Array.from({ length: clamp(freeCount, 1, 20) }, d6);
    setFreeRoll(rolls);
    void save((d) => {
      d.lastDice = {
        by: me.id, label: `${me.name} tira ${rolls.length} dado(s)`,
        attack: rolls, defense: [], text: `Resultados: ${rolls.join(", ")}.`, at: Date.now(),
      };
    });
  };

  const steps = ["Atacante", "Arma", "Objetivo", "Dados"];
  const canGoStep = (i: number) =>
    i === 0 || (i === 1 && !!attacker) || (i === 2 && !!attacker && !!weapon) || (i === 3 && !!attacker && !!weapon && !!defender);

  const optionCls = (selected: boolean) =>
    `hud-cut flex w-full items-center gap-3 border-2 px-3 py-2.5 text-left transition-colors ${selected ? "border-[var(--accent)] bg-[#2a1608]" : "border-[var(--border)] bg-[var(--surface)]"}`;

  return (
    <div className="tab-enter grid gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1" role="tablist" aria-label="Combate guiado o tirada libre">
        {(["combate", "libre"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
            className={`min-h-11 rounded-lg px-2 py-2.5 font-[family-name:var(--font-condensed)] text-lg font-bold uppercase tracking-wide ${mode === m ? "bg-[var(--accent)] text-black" : "text-[var(--dim)]"}`}>
            {m === "combate" ? "⚔ Combate" : "🎲 Tirada libre"}
          </button>
        ))}
      </div>

      {finished && (
        <p className="rounded-lg border border-[var(--accent)] bg-[#2a1608] px-3 py-2.5 font-semibold break-words">
          La batalla ya terminó. Puedes consultar la última tirada en Más → Registro.
        </p>
      )}

      {mode === "libre" ? (
        <Panel>
          <h3 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">Tirada libre</h3>
          <p className="mt-1 flex items-center gap-2 text-sm text-[var(--dim)]">
            Iniciativa y chequeos sueltos. Tus dados van en tu color
            <span className="h-4 w-4 shrink-0 rounded" style={{ background: me.color }} aria-hidden />
            y se comparten con la sala.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1">
              <button type="button" aria-label="Menos dados" onClick={() => setFreeCount(clamp(freeCount - 1, 1, 20))}
                className="grid h-11 w-11 place-items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-lg font-bold">−</button>
              <span className="w-10 text-center font-mono text-xl font-bold" aria-label="Cantidad de dados">{freeCount}</span>
              <button type="button" aria-label="Más dados" onClick={() => setFreeCount(clamp(freeCount + 1, 1, 20))}
                className="grid h-11 w-11 place-items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-lg font-bold">+</button>
            </span>
            <BigButton onClick={rollFree}>🎲 Tirar {freeCount}D6</BigButton>
          </div>
          {freeRoll.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2" aria-label={`Resultados: ${freeRoll.join(", ")}`}>
              {freeRoll.map((v, i) => <Die key={i} value={v} color={me.color} delay={i * 70} />)}
            </div>
          )}
        </Panel>
      ) : (
        <>
          <ol className="grid grid-cols-4 gap-1.5" aria-label="Pasos del combate">
            {steps.map((label, i) => {
              const state = i === step ? "actual" : canGoStep(i) && i < step ? "hecho" : "pendiente";
              return (
                <li key={label}>
                  <button type="button" disabled={!canGoStep(i)} onClick={() => setStep(i)}
                    aria-current={i === step ? "step" : undefined}
                    aria-label={`Paso ${i + 1}: ${label}${state === "hecho" ? " (completado)" : ""}`}
                    className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-center disabled:opacity-50 ${i === step ? "border-[var(--accent)] bg-[#2a1608]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                    <span aria-hidden className={`grid h-6 w-6 place-items-center rounded-full font-mono text-sm font-bold ${state === "hecho" ? "bg-[var(--ok)] text-black" : i === step ? "bg-[var(--accent)] text-black" : "bg-[var(--surface2)] text-[var(--dim)]"}`}>
                      {state === "hecho" ? "✓" : i + 1}
                    </span>
                    <span className={`text-xs font-bold uppercase tracking-wide ${i === step ? "text-[var(--text)]" : "text-[var(--dim)]"}`}>{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {(attackerTemplate || weapon || defender) && (
            <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm break-words" aria-live="polite">
              <span className="font-bold">{attackerTemplate ? `${attackerTemplate.role} “${attackerTemplate.codename}”` : "Atacante…"}</span>
              {weapon && <span> con <span className="font-bold text-[var(--accent)]">{weapon.name}</span></span>}
              {defender && <span> → <span className="font-bold">{defender.template.role}</span> ({defender.player.name})</span>}
            </p>
          )}

          {step === 0 && (
            <section aria-label="Elige atacante">
              <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">1 · ¿Quién ataca?</h3>
              {myAlive.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-4 text-center text-[var(--dim)]">
                  No te quedan agentes en pie.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de minis atacantes">
                  {myAlive.map((op, i) => {
                    const t = templateOf(me, op);
                    if (!t) return null;
                    const { remaining, hurt } = statusOf(t, op);
                    const selected = op.uid === attackerUid;
                    return (
                      <CollectionCard key={op.uid} index={i}
                        image={img(t.portraitUrl)}
                        name={t.role}
                        sub={`“${t.codename}”`}
                        subColor={me.color}
                        stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: remaining, heridasMax: t.wounds, hurt }}
                        badge={selected
                          ? { text: "Ataca ✓", className: "bg-[var(--accent)] text-black" }
                          : statusBadge(t, op)}
                        cornerIcon={t.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
                        orderChip={<OrderChip order={orderOf(op)} role={t.role} />}
                        chip={String(Math.max(0, remaining))}
                        progress={{ value: Math.max(0, remaining), max: t.wounds, color: hurt ? "var(--danger)" : "var(--ok)" }}
                        selected={selected} hurt={hurt}
                        borderColor={selected ? "var(--accent)" : me.color}
                        ariaLabel={`Atacante: ${t.role}`}
                        onOpen={() => { setAttackerUid(op.uid); setWeaponId(""); setResult(null); setStep(1); }}
                        openButtonProps={{ role: "radio", "aria-checked": selected, "aria-haspopup": undefined }}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {step === 1 && attackerTemplate && (
            <section aria-label="Elige arma">
              <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">2 · ¿Con qué arma?</h3>
              <ul className="grid gap-2">
                {attackerTemplate.weapons.map((w) => {
                  const selected = w.id === weaponId;
                  return (
                    <li key={w.id}>
                      <button type="button" role="radio" aria-checked={selected}
                        aria-label={`Arma: ${w.name}`}
                        onClick={() => { setWeaponId(w.id); setResult(null); setStep(2); }}
                        className={optionCls(selected)}>
                        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface2)] text-xl">
                          {w.kind === "ranged" ? "⌖" : "⚔"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold break-words">{w.name}</span>
                          <span className="block font-mono text-sm text-[var(--accent)]">
                            ATK {w.atk} · Imp {clamp(w.hit + (attackerHurt ? 1 : 0), 2, 6)}+{attackerHurt ? " (herido)" : ""} · Daño {w.dmgNormal}/{w.dmgCrit}
                          </span>
                          {w.rules.length > 0 && <span className="block break-words text-sm text-[var(--dim)]">{w.rules.join(" · ")}</span>}
                        </span>
                        {selected && <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent)] font-bold text-black">✓</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3">
                <BigButton tone="ghost" onClick={() => setStep(0)}>← Cambiar atacante</BigButton>
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-label="Elige objetivo">
              <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">3 · ¿A quién ataca?</h3>
              {defenderOptions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-4 text-center text-[var(--dim)] break-words">
                  Sin rival en la sala todavía: espera a que se una con el código o usa la tirada libre.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de minis objetivo">
                  {defenderOptions.map((d, i) => {
                    const { remaining, hurt } = statusOf(d.template, d.op);
                    const selected = d.key === defenderKey;
                    return (
                      <CollectionCard key={d.key} index={i}
                        image={img(d.template.portraitUrl)}
                        name={d.template.role}
                        sub={`${d.player.name} · “${d.template.codename}”`}
                        subColor={d.player.color}
                        stats={{ lpa: d.template.apl, mov: d.template.mov, salv: d.template.save, heridas: remaining, heridasMax: d.template.wounds, hurt }}
                        badge={selected
                          ? { text: "Objetivo ✓", className: "bg-[var(--accent)] text-black" }
                          : statusBadge(d.template, d.op)}
                        cornerIcon={d.template.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
                        orderChip={<OrderChip order={orderOf(d.op)} role={d.template.role} />}
                        chip={String(Math.max(0, remaining))}
                        progress={{ value: Math.max(0, remaining), max: d.template.wounds, color: hurt ? "var(--danger)" : "var(--ok)" }}
                        selected={selected} hurt={hurt}
                        borderColor={selected ? "var(--accent)" : d.player.color}
                        ariaLabel={`Objetivo: ${d.template.role} de ${d.player.name}`}
                        onOpen={() => { setDefenderKey(d.key); setResult(null); setStep(3); }}
                        openButtonProps={{ role: "radio", "aria-checked": selected, "aria-haspopup": undefined }}
                      />
                    );
                  })}
                </div>
              )}
              <div className="mt-3">
                <BigButton tone="ghost" onClick={() => setStep(1)}>← Cambiar arma</BigButton>
              </div>
            </section>
          )}

          {step === 3 && attackerTemplate && weapon && defender && (
            <section aria-label="Dados del combate">
              <h3 className="mb-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">4 · Dados</h3>
              <Panel>
                <p className="break-words">
                  <strong>{attackerTemplate.role}</strong> con <strong className="text-[var(--accent)]">{weapon.name}</strong>
                  {" "}→ <strong>{defender.template.role}</strong> ({defender.player.name})
                </p>
                <p className="mt-1 font-mono text-sm text-[var(--dim)] break-words">
                  {weapon.atk} dados de ataque · Impacto {hitPreview}+{attackerHurt ? " (herido)" : ""} · Daño {weapon.dmgNormal}/{weapon.dmgCrit}
                  {" "}· Defensa {Math.max(0, 3 - penetrationPreview)} dados · Salvación {defender.template.save}+
                </p>
                {weapon.kind === "ranged" && orderOf(defender.op) === "conceal" && (
                  <p className="mt-2 flex items-center gap-2 rounded-lg border border-[#9fc3e8]/60 bg-[#0d1622] px-3 py-2 text-sm font-semibold text-[#9fc3e8] break-words" role="note">
                    <OrderIcon order="conceal" className="h-5 w-5" />
                    {defender.template.role} está Oculto: no puede ser objetivo de disparo salvo reglas especiales.
                  </p>
                )}
                {!result && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                    <BigButton disabled={finished} onClick={rollCombat}>🎲 Resolver combate</BigButton>
                    <BigButton tone="ghost" onClick={() => setStep(2)}>← Objetivo</BigButton>
                  </div>
                )}
                {result && (
                  <div aria-live="polite">
                    <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Ataque · {me.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {result.attack.map((v, i) => (
                        <Die key={`a${i}`} value={v} color={me.color} delay={i * 70}
                          highlight={v >= result.critOn ? "crit" : v >= result.hit ? "success" : "fail"} />
                      ))}
                    </div>
                    <p className="mt-3 font-mono text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                      Defensa · {defender.player.name} (3 dados menos Penetración)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {result.defense.length === 0
                        ? <span className="text-sm text-[var(--dim)]">Sin dados de defensa.</span>
                        : result.defense.map((v, i) => (
                          <Die key={`d${i}`} value={v} color={result.defenderColor} delay={300 + i * 70}
                            highlight={v >= 6 ? "crit" : v >= result.save ? "success" : "fail"} />
                        ))}
                    </div>
                    {result.critThrough > 0 && (
                      <p className="crit-popup mt-3 inline-block border-[3px] border-[#ffbe00] bg-black/70 px-3 py-1 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.14em] text-[#ffbe00]" role="status">
                        ¡Crítico{result.critThrough > 1 ? ` ×${result.critThrough}` : ""}!
                      </p>
                    )}
                    <p className="mt-3 text-lg font-semibold break-words">{result.text}</p>
                    <div className="mt-3 grid gap-2">
                      <p className="rounded-lg border border-[var(--ok)] bg-[#12240f] px-3 py-2.5 font-bold break-words">
                        {result.damage === 0
                          ? `✓ Sin daño. Quedó registrado en el log de la partida.`
                          : `✓ ${result.damage} de daño aplicado a ${result.defenderName} y registrado en el log.`}
                      </p>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <BigButton onClick={resetCombat}>Nuevo combate</BigButton>
                        <BigButton tone="ghost" onClick={() => goTab("rival")}>Ver rival</BigButton>
                        <BigButton tone="ghost" onClick={() => goTab("comando")}>Mi comando</BigButton>
                      </div>
                    </div>
                  </div>
                )}
              </Panel>
            </section>
          )}
        </>
      )}

      {room.lastDice && mode === "combate" && !result && (
        <Panel>
          <h3 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase">Última tirada de la sala</h3>
          <p className="mt-1 text-sm font-semibold break-words">{room.lastDice.label}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {room.lastDice.attack.map((v, i) => (
              <Die key={`a${i}`} value={v} color={room.players.find((p) => p.id === room.lastDice?.by)?.color ?? "#e63e00"} delay={i * 70} />
            ))}
            {room.lastDice.defense.length > 0 && <span className="font-[family-name:var(--font-condensed)] text-xl font-bold text-[var(--dim)]">VS</span>}
            {room.lastDice.defense.map((v, i) => (
              <Die key={`d${i}`} value={v} color="#3a3a3a" delay={250 + i * 70} />
            ))}
          </div>
          <p className="mt-2 text-sm text-[var(--dim)] break-words">{room.lastDice.text}</p>
        </Panel>
      )}
    </div>
  );
}

/* ---------- Biblioteca y reglas ---------- */

function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <button type="button" onClick={onBack} aria-label="Volver"
        className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-bold">← Volver</button>
      <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none break-words">{title}</h2>
    </div>
  );
}

function LibraryScreen({ onBack, embedded = false }: { onBack: () => void; embedded?: boolean }) {
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetAgentId, setSheetAgentId] = useState<string | null>(null);
  const list = useMemo(() => FACTIONS.filter((f) =>
    !q.trim() || norm(`${f.name} ${f.englishName} ${f.allegiance}`).includes(norm(q.trim())),
  ), [q]);
  const selected = selectedId ? getFactionById(selectedId) : undefined;

  if (selected) {
    const images = FACTION_IMAGES_MANIFEST[selected.id] ?? [];
    return (
      <div>
        <BackBar title={selected.name} onBack={() => setSelectedId(null)} />
        <p className="text-sm text-[var(--dim)] break-words">
          {selected.englishName} · {selected.allegiance} · {selected.teamSize} agentes
          {selected.hasFullDatasheets ? " · fichas completas" : " · plantilla base"}
        </p>
        <p className="mt-2 leading-relaxed break-words">{selected.summary}</p>
        {images.length > 0 && (
          <div className="agent-strip mt-4 flex gap-2 overflow-x-auto pb-2" aria-label={`Figuritas de ${selected.name}`}>
            {images.slice(0, 14).map((path) => img(path) && (
              <img key={path} src={img(path)} alt={`Figurita de ${selected.name}`} loading="lazy"
                className="hud-cut-sm h-28 w-20 shrink-0 border border-[var(--border)] object-cover object-top" />
            ))}
          </div>
        )}
        {selected.factionRules.length > 0 && (
          <Panel className="mt-4">
            <h3 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase">Reglas de facción</h3>
            <div className="mt-2 grid gap-2">
              {selected.factionRules.map((r) => (
                <p key={r.name} className="text-sm leading-relaxed break-words">
                  <strong>{r.name}:</strong> <span className="text-[var(--dim)]">{r.description}</span>
                </p>
              ))}
            </div>
          </Panel>
        )}
        {selected.ploys.length > 0 && (
          <Panel className="mt-4">
            <h3 className="font-[family-name:var(--font-condensed)] text-xl font-bold uppercase">Ardides</h3>
            <div className="mt-2 grid gap-2">
              {selected.ploys.map((p) => (
                <p key={p.id} className="text-sm leading-relaxed break-words">
                  <strong>{p.name}</strong>{" "}
                  <span className="font-mono text-xs text-[var(--accent)]">{p.kind === "strategy" ? "Estrategia" : "Tiroteo"} · {p.cpCost} PM</span>
                  <span className="block text-[var(--dim)]">{p.description}</span>
                </p>
              ))}
            </div>
          </Panel>
        )}
        <h3 className="mb-2 mt-5 flex items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase">
          Colección de minis
          <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">{selected.operatives.length} agentes · toca una para su ficha</span>
        </h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label={`Colección de minis de ${selected.name}`}>
          {selected.operatives.map((t, i) => (
            <CollectionCard key={t.id} index={i}
              image={img(t.portraitUrl)}
              name={t.role}
              sub={`“${t.codename}”`}
              subColor="var(--accent)"
              stats={{ lpa: t.apl, mov: t.mov, salv: t.save, heridas: t.wounds, heridasMax: t.wounds }}
              badge={t.keywords.includes("Líder")
                ? { text: "Líder", className: "bg-[var(--accent)] text-black" }
                : { text: selected.allegiance, className: "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" }}
              cornerIcon={t.weapons.some((w) => w.kind === "ranged") ? "⌖" : "⚔"}
              chip={String(t.wounds)}
              progress={{ value: t.wounds, max: t.wounds, color: "var(--ok)" }}
              ariaLabel={`Ver ficha de ${t.role}`}
              onOpen={() => setSheetAgentId(t.id)}
            />
          ))}
        </div>
        {sheetAgentId && (
          <LibraryAgentSheet faction={selected} initialId={sheetAgentId} onClose={() => setSheetAgentId(null)} />
        )}
      </div>
    );
  }

  return (
    <div>
      {embedded
        ? <h2 className="mb-4 font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Biblioteca · {FACTIONS.length} facciones</h2>
        : <BackBar title={`Biblioteca · ${FACTIONS.length} facciones`} onBack={onBack} />}
      <input aria-label="Buscar facción" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar: kasrkin, vigías, necrones…"
        className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5" />
      {list.length === 0 ? <p className="py-10 text-center text-[var(--dim)]">Sin facciones con ese texto.</p> : (
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4" aria-label="Colección de facciones">
          {list.map((f, i) => (
            <CollectionCard key={f.id} index={i}
              image={factionImage(f)}
              name={f.name}
              sub={`${f.englishName} · ${f.hasFullDatasheets ? "Fichas completas" : "Plantilla base"}`}
              badge={{ text: f.allegiance, className: f.hasFullDatasheets ? "bg-[var(--accent)] text-black" : "bg-[var(--surface2)] text-[var(--dim)] ring-1 ring-[var(--border)]" }}
              cornerIcon="⌖"
              chip={String(f.teamSize)}
              chipText="agentes"
              ariaLabel={`Ver facción ${f.name}`}
              onOpen={() => setSelectedId(f.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type RuleCategory = "todas" | "armas" | "acciones" | "breves";

function RulesScreen({ onBack, embedded = false }: { onBack: () => void; embedded?: boolean }) {
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [category, setCategory] = useState<RuleCategory>("todas");
  const [open, setOpen] = useState<string | null>(null);
  const searching = q.trim().length > 0;
  const glossaryAll = useMemo(() => Object.values(WEAPON_RULE_GLOSSARY), []);
  const glossary = useMemo(() => glossaryAll.filter((g) =>
    !searching || norm(`${g.name} ${g.patternHint} ${g.shortSummary} ${g.officialRule}`).includes(norm(q.trim())),
  ), [glossaryAll, q, searching]);
  const actions = useMemo(() => CORE_ACTIONS.filter((a) =>
    !searching || norm(`${a.name} ${a.summary} ${a.category}`).includes(norm(q.trim())),
  ), [q, searching]);
  const quick = useMemo(() => QUICK_RULES_SECTIONS.filter((section) =>
    !searching || norm(`${section.title} ${section.badge} ${section.blocks.map((b) => `${b.heading ?? ""} ${b.paragraphs.join(" ")} ${(b.bullets ?? []).join(" ")}`).join(" ")}`).includes(norm(q.trim())),
  ), [q, searching]);
  /* Buscando se ven todas las categorías con coincidencias; sin buscar manda el chip. */
  const showArmas = searching ? glossary.length > 0 : category === "todas" || category === "armas";
  const showAcciones = searching ? actions.length > 0 : category === "todas" || category === "acciones";
  const showBreves = searching ? quick.length > 0 : category === "todas" || category === "breves";
  const totalResults = glossary.length + actions.length + quick.length;

  const chips: { id: RuleCategory; label: string; count: number }[] = [
    { id: "todas", label: "Todas", count: glossaryAll.length + CORE_ACTIONS.length + QUICK_RULES_SECTIONS.length },
    { id: "armas", label: "⌖ Armas", count: glossaryAll.length },
    { id: "acciones", label: "⚡ Acciones", count: CORE_ACTIONS.length },
    { id: "breves", label: "♟ Breves", count: QUICK_RULES_SECTIONS.length },
  ];

  const accordionRow = (key: string, title: ReactNode, badge: string, body: ReactNode, ariaTitle: string) => {
    const isOpen = open === key;
    return (
      <li key={key} className={`hud-cut-sm overflow-hidden border bg-[var(--surface)] ${isOpen ? "border-[var(--accent)]/70" : "border-[var(--border)]"}`}>
        <button type="button" aria-expanded={isOpen} aria-label={`${ariaTitle}. ${isOpen ? "Cerrar" : "Abrir"} regla`}
          onClick={() => setOpen(isOpen ? null : key)}
          className="flex min-h-12 w-full items-center gap-2 px-3 py-2.5 text-left">
          <span className="min-w-0 flex-1 font-semibold leading-snug break-words">{title}</span>
          <span className="shrink-0 rounded bg-[var(--surface2)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-[var(--accent)] ring-1 ring-[var(--border)]">{badge}</span>
          <span aria-hidden className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-base font-bold transition-transform ${isOpen ? "rotate-45 border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] text-[var(--accent)]"}`}>+</span>
        </button>
        {isOpen && <div className="tab-enter border-t border-[var(--border)] bg-black/25 px-3 py-2.5 text-sm leading-relaxed">{body}</div>}
      </li>
    );
  };

  const sectionHead = (icon: string, title: string, count: number) => (
    <h3 className="mb-2 mt-5 flex items-baseline gap-2 font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase leading-none">
      <span aria-hidden className="text-[var(--accent)]">{icon}</span>{title}
      <span className="font-mono text-xs font-bold tracking-[0.25em] text-[var(--accent)]">{count}</span>
    </h3>
  );

  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          {embedded
            ? <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase leading-none">Reglas en español</h2>
            : <BackBar title="Reglas en español" onBack={onBack} />}
        </div>
        <button type="button" aria-label="Buscar regla" aria-expanded={searchOpen}
          onClick={() => { if (searchOpen) { setQ(""); setSearchOpen(false); } else setSearchOpen(true); }}
          className={`hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border ${searchOpen ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]"}`}>
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" />
          </svg>
        </button>
      </div>

      {searchOpen && (
        <div className="tab-enter mt-2 flex items-center gap-1.5">
          <input aria-label="Buscar regla" value={q} autoFocus onChange={(e) => setQ(e.target.value)}
            placeholder="letal, penetración, herido, cargar…"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--accent)]/70 bg-[var(--surface)] px-3 py-2.5" />
          <button type="button" aria-label="Cerrar buscador de reglas"
            onClick={() => { setQ(""); setSearchOpen(false); }}
            className="hud-cut-sm grid h-11 w-11 shrink-0 place-items-center border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--dim)]">
            ✕
          </button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-4 gap-1.5" role="group" aria-label="Categorías de reglas">
        {chips.map((chip) => (
          <button key={chip.id} type="button" aria-pressed={category === chip.id && !searching}
            onClick={() => { setCategory(chip.id); setQ(""); setSearchOpen(false); }}
            className={`min-h-10 min-w-0 whitespace-nowrap rounded-full border px-0.5 py-2 text-[13px] font-bold min-[380px]:text-sm ${category === chip.id && !searching ? "border-[var(--accent)] bg-[var(--accent)] text-black" : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}>
            {chip.label} <span className="font-mono text-xs opacity-75">{chip.count}</span>
          </button>
        ))}
      </div>

      {searching && (
        <p className="mt-2 text-sm text-[var(--dim)] break-words" role="status">
          {totalResults === 0
            ? `Sin reglas para “${q.trim()}”. Prueba con «letal», «herido» o «cargar».`
            : `${totalResults} resultado${totalResults === 1 ? "" : "s"} para “${q.trim()}” en todas las categorías.`}
        </p>
      )}

      {showArmas && (
        <>
          {sectionHead("⌖", "Reglas de armas", glossary.length)}
          {glossary.length === 0 ? <p className="text-[var(--dim)]">Sin reglas de armas con ese texto.</p> : (
            <ul className="grid gap-1.5">
              {glossary.map((g) => accordionRow(
                g.key,
                <>{g.patternHint}<span className="block text-xs font-normal leading-snug text-[var(--dim)]">{g.shortSummary}</span></>,
                "Arma",
                <p className="break-words">{g.officialRule}</p>,
                g.patternHint,
              ))}
            </ul>
          )}
        </>
      )}

      {showAcciones && (
        <>
          {sectionHead("⚡", "Acciones básicas", actions.length)}
          {actions.length === 0 ? <p className="text-[var(--dim)]">Sin acciones con ese texto.</p> : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {actions.map((a) => accordionRow(
                `accion-${a.id}`,
                <>{a.name}<span className="block font-mono text-[11px] font-bold uppercase tracking-wide text-[var(--accent)]">{a.apCost} PA · {a.category}</span></>,
                a.category,
                <>
                  <p className="break-words text-[var(--dim)]">{a.summary}</p>
                  {a.restrictions.map((r) => (
                    <p key={r} className="mt-1 text-xs break-words text-[var(--dim)]">· {r}</p>
                  ))}
                </>,
                a.name,
              ))}
            </ul>
          )}
        </>
      )}

      {showBreves && (
        <>
          {sectionHead("♟", "Reglas breves", quick.length)}
          {quick.length === 0 ? <p className="text-[var(--dim)]">Sin reglas breves con ese texto.</p> : (
            <ul className="grid gap-1.5">
              {quick.map((section) => accordionRow(
                section.id,
                section.title,
                section.badge,
                <div className="grid gap-3">
                  {section.blocks.map((block, i) => (
                    <div key={i}>
                      {block.heading && <p className="font-bold break-words">{block.heading}</p>}
                      {block.paragraphs.map((par) => <p key={par} className="break-words text-[var(--dim)]">{par}</p>)}
                      {block.bullets && (
                        <ul className="mt-1 grid gap-1">
                          {block.bullets.map((b) => <li key={b} className="break-words text-[var(--dim)]">· {b}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>,
                section.title,
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
