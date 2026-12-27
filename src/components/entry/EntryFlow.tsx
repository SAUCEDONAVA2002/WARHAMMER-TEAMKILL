import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronLeft } from "lucide-react";
import { defaultSquad, missingPartners, missingRequired, squadCount, type Squad } from "../../data/rosterLimits";
import type { WeaponChoices } from "../../lib/armament";
import type { OperativeSeedInput } from "../../lib/backend";
import type { FactionData } from "../../types/game";
import { HudButton, IconButton } from "../hud";
import { AgentsStep } from "./AgentsStep";
import { CodeStep } from "./CodeStep";
import {
  DEFAULT_NAME,
  extractRoomCode,
  isRealPhoto,
  loadProfile,
  ROOM_CODE_LENGTH,
  saveProfile,
  type CreateRoomInput,
  type EntryError,
  type JoinRoomInput,
  type MatchSettings,
} from "./entryData";
import { FactionStep } from "./FactionStep";
import { HomeScreen } from "./HomeScreen";
import { ActionBar, ErrorNote, WaitingDots } from "./pieces";
import { ProfileStep } from "./ProfileStep";
import { useStepHistory, type StepId } from "./stepHistory";

const STEP_NAME: Record<StepId, string> = {
  home: "Inicio",
  code: "Código",
  you: "Tú",
  faction: "Comando",
  agents: "Agentes",
};

export interface EntryFlowProps {
  factions: FactionData[];
  getRoster: (factionId: string, squad?: Squad) => OperativeSeedInput[];
  initialRoomCode: string;
  error: EntryError | null;
  busy: boolean;
  rulesVersionLabel?: string;
  onDismissError: () => void;
  onCreateRoom: (input: CreateRoomInput) => void;
  onJoinRoom: (input: JoinRoomInput) => void;
  onOpenLibrary?: () => void;
  onOpenHistory?: () => void;
  onPreviewDice?: () => void;
}

export function EntryFlow({
  factions,
  getRoster,
  initialRoomCode,
  error,
  busy,
  rulesVersionLabel,
  onDismissError,
  onCreateRoom,
  onJoinRoom,
  onOpenLibrary,
  onOpenHistory,
  onPreviewDice,
}: EntryFlowProps) {
  const [profile, setProfile] = useState(() => loadProfile(factions));
  const [customSquad, setCustomSquad] = useState<Squad | null>(null);
  const [weaponChoices, setWeaponChoices] = useState<WeaponChoices>({});
  const [settings, setSettings] = useState<MatchSettings>({
    mode: "complete",
    teamFormat: "duel",
    vpMode: "detailed",
    physicalDice: false,
    gameMode: "dominio",
  });
  const [code, setCode] = useState(() => extractRoomCode(initialRoomCode));
  const [spectator, setSpectator] = useState(false);
  const [codeProblem, setCodeProblem] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const { intent, step, forward, go, back, rewind } = useStepHistory(code.length > 0);
  const steps: StepId[] =
    intent === "create"
      ? ["you", "faction", "agents"]
      : spectator
        ? ["code", "you"]
        : ["code", "you", "faction", "agents"];
  const position = steps.indexOf(step);
  const isLastStep = position === steps.length - 1;

  const faction = factions.find((f) => f.id === profile.factionId) ?? factions[0];
  const squad = useMemo(() => customSquad ?? (faction ? defaultSquad(faction) : {}), [customSquad, faction]);
  const included = squadCount(squad);
  const missing = faction ? [...missingRequired(faction, squad), ...missingPartners(faction, squad)] : [];
  const squadProblem =
    step === "agents" && missing.length > 0
      ? `Lleva al menos uno de estos: ${faction.operatives.filter((op) => missing.includes(op.id)).map((op) => op.name).join(", ")}.`
      : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, intent]);

  useEffect(() => {
    if (error?.field !== "code") return;
    setCodeProblem(error.message);
    onDismissError();
    if (position > 0) rewind(position, "code");
  }, [error, onDismissError, position, rewind]);

  useEffect(() => {
    if (step === "code" && codeProblem) codeRef.current?.focus();
  }, [step, codeProblem]);

  if (step === "home") {
    return (
      <HomeScreen
        factions={factions}
        lastFactionId={profile.factionId}
        rulesVersionLabel={rulesVersionLabel}
        onCreate={() => go({ intent: "create", step: "you" })}
        onJoin={() => go({ intent: "join", step: "code" })}
        onOpenLibrary={onOpenLibrary}
        onOpenHistory={onOpenHistory}
        onPreviewDice={onPreviewDice}
      />
    );
  }

  const updateProfile = (patch: Partial<typeof profile>) => setProfile((prev) => ({ ...prev, ...patch }));

  const submit = () => {
    const identity = {
      displayName: profile.displayName.trim() || (spectator && intent === "join" ? "Espectador" : DEFAULT_NAME),
      avatarUrl: isRealPhoto(profile.avatarUrl) ? profile.avatarUrl : "",
      factionId: faction?.id ?? "",
      colorHex: profile.colorHex,
      squad,
      weaponChoices,
    };
    if (intent === "create") onCreateRoom({ ...identity, ...settings });
    else onJoinRoom({ ...identity, code, isSpectator: spectator });
  };

  const advance = () => {
    if (busy || squadProblem) return;
    onDismissError();
    if (step === "code" && code.length < ROOM_CODE_LENGTH) {
      setCodeProblem(
        code.length === 0
          ? "Escribe el código de la sala para continuar."
          : `El código tiene ${ROOM_CODE_LENGTH} caracteres y llevas ${code.length}.`,
      );
      codeRef.current?.focus();
      return;
    }
    saveProfile(profile);
    const next = steps[position + 1];
    if (next) go({ intent, step: next });
    else submit();
  };

  const nextStep = steps[position + 1];
  const actionLabel = busy
    ? intent === "create"
      ? "Creando la sala"
      : "Entrando a la sala"
    : nextStep
      ? { home: "", code: "", you: "Seguir", faction: "Elegir comando", agents: "Ver mis agentes" }[nextStep]
      : intent === "create"
        ? "Crear sala"
        : spectator
          ? "Entrar a mirar"
          : "Entrar a la sala";
  const actionDetail =
    step === "faction" || step === "agents"
      ? `${faction?.name ?? ""}, ${included} ${included === 1 ? "agente" : "agentes"}`
      : null;
  const problem = step === "code" ? codeProblem : (squadProblem ?? error?.message);

  return (
    <form
      className="en-screen"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        advance();
      }}
    >
      <header className="en-topbar">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <IconButton label={position === 0 ? "Volver al inicio" : `Volver a ${STEP_NAME[steps[position - 1] ?? "home"]}`} onClick={back}>
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </IconButton>
          <ol className="flex min-w-0 flex-1 gap-1.5" aria-label={intent === "create" ? "Pasos para crear la sala" : "Pasos para unirte"}>
            {steps.map((id, index) => (
              <li key={id} aria-current={id === step ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="en-step-track max-h-[5px]" data-on={index <= position} style={{ minHeight: 5 }} />
                <span
                  className={`font-sheet text-sm font-bold uppercase leading-none ${
                    id === step ? "text-[var(--text)]" : "text-[var(--dim)]"
                  }`}
                >
                  {STEP_NAME[id]}
                </span>
              </li>
            ))}
          </ol>
          {onOpenLibrary ? (
            <IconButton label="Biblioteca de facciones" onClick={onOpenLibrary}>
              <BookOpen aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          ) : null}
        </div>
      </header>

      <main
        key={`${intent}-${step}`}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pb-6 pt-4"
        style={{ ["--dx" as string]: forward ? "36px" : "-36px" }}
      >
        {step === "code" ? (
          <div className="mx-auto max-w-xl">
            <CodeStep
              code={code}
              onCodeChange={(next) => {
                setCode(next);
                setCodeProblem(null);
              }}
              spectator={spectator}
              onSpectatorChange={(value) => {
                setSpectator(value);
                setCodeProblem(null);
              }}
              invited={Boolean(initialRoomCode)}
              invalid={codeProblem !== null}
              inputRef={codeRef}
            />
          </div>
        ) : null}
        {step === "you" ? (
          <ProfileStep
            title={intent === "create" ? "Tu perfil" : spectator ? "¿Quién mira?" : "Tu perfil"}
            hint={
              intent === "create"
                ? "Así te verá tu rival en la mesa y en el marcador."
                : `Vas a entrar a la sala ${code}.`
            }
            faction={faction}
            displayName={profile.displayName}
            onDisplayNameChange={(displayName) => updateProfile({ displayName })}
            colorHex={profile.colorHex}
            onColorChange={(colorHex) => updateProfile({ colorHex })}
            avatarUrl={profile.avatarUrl}
            onAvatarChange={(avatarUrl) => updateProfile({ avatarUrl })}
            nameOnly={intent === "join" && spectator}
            settings={intent === "create" ? settings : null}
            onSettingsChange={setSettings}
            nameRef={nameRef}
          />
        ) : null}
        {step === "faction" ? (
          <FactionStep
            factions={factions}
            factionId={profile.factionId}
            onSelect={(factionId) => {
              if (factionId === profile.factionId) return;
              updateProfile({ factionId });
              setCustomSquad(null);
              setWeaponChoices({});
            }}
          />
        ) : null}
        {step === "agents" && faction ? (
          <AgentsStep
            faction={faction}
            squad={squad}
            getRoster={getRoster}
            onChange={setCustomSquad}
            choices={weaponChoices}
            onChoose={setWeaponChoices}
            onReset={
              customSquad || Object.keys(weaponChoices).length > 0
                ? () => {
                    setCustomSquad(null);
                    setWeaponChoices({});
                  }
                : null
            }
          />
        ) : null}
      </main>

      <ActionBar width={step === "code" ? "max-w-xl" : "max-w-3xl"}>
        {problem ? <ErrorNote key={problem}>{problem}</ErrorNote> : null}
        <HudButton
          type="submit"
          tone="primary"
          size="lg"
          disabled={busy}
          aria-busy={busy}
          key={isLastStep ? "submit" : "next"}
          className="en-cta w-full flex-col! gap-0.5! [@media(max-height:500px)]:min-h-[48px]!"
        >
          <span className="inline-flex items-center gap-2 leading-none">
            {actionLabel}
            {busy ? <WaitingDots /> : null}
          </span>
          {actionDetail && !busy ? (
            <span key={actionDetail} className="fx-pop text-[15px] normal-case leading-none tracking-normal">
              {actionDetail}
            </span>
          ) : null}
        </HudButton>
      </ActionBar>
    </form>
  );
}
