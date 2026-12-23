import { useEffect, useState } from "react";
import { backend, type AccountState } from "../../lib/backend";
import { loadFavorites } from "../../lib/favoriteFactions";
import type { FactionData } from "../../types/game";
import { loadProfile, saveProfile, TEAM_COLORS } from "./entryData";
import { BottomSheet, HudButton, HudChip } from "../hud";

export function AccountSheet({ open, onClose, factions = [] }: { open: boolean; onClose: () => void; factions?: FactionData[] }) {
  const [account, setAccount] = useState<AccountState | null>(null);
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [profile, setProfile] = useState(() => loadProfile(factions));
  useEffect(() => { if (open && factions.length) setProfile(loadProfile(factions)); }, [open, factions]);

  useEffect(() => { if (open) void backend.getAccountState().then(setAccount).catch(() => setAccount(null)); }, [open]);

  const submit = async () => {
    setBusy(true); setError(null); setNotice(null);
    try {
      const next = tab === "signup" ? await backend.signUpWithEmail(email.trim(), password) : await backend.signInWithEmail(email.trim(), password);
      setAccount(next);
      setNotice(next.email ? `Sesión iniciada como ${next.email}.` : "Cuenta creada. Revisa tu correo para confirmar y luego inicia sesión.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo completar."); }
    finally { setBusy(false); }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Menú y perfil">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-[var(--dim)]">
          {account?.email ? `Cuenta: ${account.email}` : "Jugando como invitado. Crea tu cuenta para conservar tus salas y perfil."}
          {" "}Facciones favoritas: {loadFavorites().length}.
        </p>
        {account?.email ? (
          <HudButton disabled={busy} onClick={() => void backend.signOutAccount().then(() => setAccount({ email: null, isAnonymous: true, userId: null }))}>Cerrar sesión</HudButton>
        ) : (
          <>
            <div className="flex gap-1.5">
              <HudChip selected={tab === "login"} onClick={() => setTab("login")}>Iniciar sesión</HudChip>
              <HudChip selected={tab === "signup"} onClick={() => setTab("signup")}>Crear cuenta</HudChip>
            </div>
            <input type="email" autoComplete="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)}
              className="border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base" />
            <input type="password" autoComplete={tab === "signup" ? "new-password" : "current-password"} placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)}
              className="border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base" />
            <HudButton tone="primary" size="lg" disabled={busy || !email.trim() || password.length < 6} onClick={() => void submit()}>
              {tab === "signup" ? "Crear cuenta" : "Iniciar sesión"}
            </HudButton>
          </>
        )}
        <h3 className="font-sheet mt-2 text-lg font-bold uppercase">Personalizar perfil</h3>
        <label className="block text-sm font-bold">Nombre
          <input value={profile.displayName} maxLength={28} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
            className="mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base" />
        </label>
        {factions.length ? (
          <label className="block text-sm font-bold">Facción principal
            <select value={profile.factionId} onChange={(e) => setProfile({ ...profile, factionId: e.target.value })}
              className="mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base">
              {factions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        ) : null}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Color del equipo">
          {TEAM_COLORS.map((c) => (
            <button key={c.hex} type="button" aria-label={c.label} aria-pressed={profile.colorHex === c.hex}
              onClick={() => setProfile({ ...profile, colorHex: c.hex })}
              className="h-11 w-11 rounded-full border-2" style={{ background: c.hex, borderColor: profile.colorHex === c.hex ? "var(--text)" : "transparent" }} />
          ))}
        </div>
        <HudButton tone="primary" onClick={() => { saveProfile(profile); setNotice("Perfil guardado."); }}>Guardar perfil</HudButton>
        {notice ? <p role="status" className="text-sm">{notice}</p> : null}
        {error ? <p role="alert" className="text-sm text-[var(--danger-text)]">{error}</p> : null}
      </div>
    </BottomSheet>
  );
}
