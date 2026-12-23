import { useId, useState, type ReactNode, type RefObject } from "react";
import { Camera, Check, ChevronRight, ImagePlus, Link2, SlidersHorizontal, Trash2 } from "lucide-react";
import type { FactionData } from "../../types/game";
import { BottomSheet, HudButton } from "../hud";
import {
  colorLabel,
  compressAvatar,
  DEFAULT_NAME,
  FORMAT_LABEL,
  isRealPhoto,
  leadPortrait,
  MODE_LABEL,
  NAME_MAX_LENGTH,
  TEAM_COLORS,
  VP_LABEL,
  DICE_LABEL,
  GAME_MODE_LABEL,
  type MatchSettings,
} from "./entryData";
import { FitText, Portrait, StepTitle, TeamDie } from "./pieces";

function ChoiceGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: ReadonlyArray<{ id: T; title: string; desc: string }>;
  onChange: (id: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-[var(--dim)]">{legend}</legend>
      <div className="flex flex-col gap-1.5">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`en-card hud-press hud-cut-sm min-h-[56px] flex-row! items-center gap-3 px-3.5 py-2 ${selected ? "bg-[var(--surface-2)]!" : ""}`}
            >
              <span className="min-w-0 flex-1">
                <span className="font-sheet block text-lg font-bold uppercase leading-tight">{option.title}</span>
                <span className="block text-sm leading-snug text-[var(--dim)]">{option.desc}</span>
              </span>
              {selected ? <Check aria-hidden="true" strokeWidth={3} className="fx-pop h-5 w-5 shrink-0 text-[var(--accent-text)]" /> : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function MatchSettingsSheet({
  open,
  onClose,
  settings,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  settings: MatchSettings;
  onChange: (settings: MatchSettings) => void;
}) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Opciones de partida"
      footer={
        <HudButton tone="primary" size="lg" className="w-full" onClick={onClose}>
          Guardar opciones
        </HudButton>
      }
    >
      <div className="flex flex-col gap-5">
        <ChoiceGroup
          legend="Formato"
          value={settings.teamFormat}
          onChange={(teamFormat) => onChange({ ...settings, teamFormat })}
          options={[
            { id: "duel", title: FORMAT_LABEL.duel, desc: "Dos comandos frente a frente" },
            { id: "ffa", title: FORMAT_LABEL.ffa, desc: "De 2 a 4 jugadores, cada quien por su lado" },
            { id: "2v2", title: FORMAT_LABEL["2v2"], desc: "Dos equipos de dos, por orden de llegada" },
          ]}
        />
        <ChoiceGroup
          legend="Modo de juego"
          value={settings.mode}
          onChange={(mode) => onChange({ ...settings, mode })}
          options={[
            { id: "complete", title: MODE_LABEL.complete, desc: "Con LPA, reacciones y registro" },
            { id: "simplified", title: MODE_LABEL.simplified, desc: "Más ágil, sin registro de LPA" },
          ]}
        />
        <ChoiceGroup
          legend="Puntos de victoria"
          value={settings.vpMode}
          onChange={(vpMode) => onChange({ ...settings, vpMode })}
          options={[
            { id: "detailed", title: "Por operación", desc: "Crítica, táctica, bajas y principal" },
            { id: "simple", title: "Simples", desc: "Un contador que sube y baja" },
          ]}
        />
        <ChoiceGroup
          legend="Modo de partida"
          value={settings.gameMode}
          onChange={(gameMode) => onChange({ ...settings, gameMode })}
          options={[
            { id: "deathmatch", title: GAME_MODE_LABEL.deathmatch, desc: "Sin objetivos, PV por bajas" },
            { id: "dominio", title: GAME_MODE_LABEL.dominio, desc: "Objetivos 1-6, PV al final de la ronda" },
            { id: "toma-objetivo", title: GAME_MODE_LABEL["toma-objetivo"], desc: "Tomar objetivo (1 PA), queda asegurado" },
          ]}
        />
        <ChoiceGroup
          legend="Dados"
          value={settings.physicalDice ? "physical" : "app"}
          onChange={(dice) => onChange({ ...settings, physicalDice: dice === "physical" })}
          options={[
            { id: "app", title: DICE_LABEL.app, desc: "La app tira y calcula el daño" },
            { id: "physical", title: DICE_LABEL.physical, desc: "Tiras en la mesa y apuntas el daño" },
          ]}
        />
      </div>
    </BottomSheet>
  );
}

function PhotoSheet({
  open,
  onClose,
  avatarUrl,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  avatarUrl: string;
  onChange: (avatarUrl: string) => void;
}) {
  const [link, setLink] = useState(avatarUrl.startsWith("data:") ? "" : avatarUrl);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const errorId = useId();

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      onChange(await compressAvatar(file));
      setLink("");
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo preparar la foto.");
    }
  };

  const applyLink = async () => {
    setError(null);
    setChecking(true);
    const probe = new Image();
    probe.src = link.trim();
    try {
      await probe.decode();
      onChange(link.trim());
      onClose();
    } catch {
      setError("Ese enlace no abre una imagen. Revisa que termine en la foto y no en una página.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Tu foto">
      <div className="flex flex-col gap-4">
        <p className="text-[15px] leading-snug text-[var(--dim)]">
          Es opcional. Sin foto te representa la figura principal de tu facción.
        </p>
        <label className="hud-cut-sm hud-press font-sheet flex min-h-[56px] cursor-pointer items-center justify-center gap-2 bg-[var(--accent)] px-4 text-xl font-bold uppercase text-[var(--on-accent)] focus-within:outline-3 focus-within:-outline-offset-4 focus-within:outline-[var(--text)]">
          <Camera aria-hidden="true" className="h-5 w-5" />
          Tomar o elegir foto
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => void pickFile(event.target.files?.[0])}
          />
        </label>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-bold text-[var(--dim)]" htmlFor={`${errorId}-link`}>
            O pega el enlace de una imagen
          </label>
          <div className="flex gap-2">
            <input
              id={`${errorId}-link`}
              type="url"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                // La hoja vive dentro del formulario del paso: Enter no debe avanzar.
                event.preventDefault();
                if (link.trim() && !checking) void applyLink();
              }}
              placeholder="https://"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className="min-h-[48px]! min-w-0 flex-1 border border-[var(--border)] bg-[var(--bg)] px-3 text-base"
            />
            <HudButton onClick={() => void applyLink()} disabled={!link.trim() || checking} icon={<Link2 aria-hidden="true" className="h-4 w-4" />}>
              {checking ? "Probando" : "Usar"}
            </HudButton>
          </div>
        </div>
        {error ? (
          <p id={errorId} role="alert" className="text-sm font-semibold text-[var(--danger-text)]">
            {error}
          </p>
        ) : null}
        {avatarUrl ? (
          <HudButton
            tone="danger"
            icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
            onClick={() => {
              onChange("");
              setLink("");
              onClose();
            }}
          >
            Quitar mi foto
          </HudButton>
        ) : null}
      </div>
    </BottomSheet>
  );
}

function SettingRow({
  icon,
  title,
  value,
  onClick,
  index,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  onClick: () => void;
  index: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ ["--i" as string]: index }}
      className="en-enter en-card hud-press hud-cut-sm min-h-[60px] flex-row! items-center gap-3 px-3.5 py-2"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center text-[var(--accent-text)]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="font-sheet block text-lg font-bold uppercase leading-tight">{title}</span>
        <span className="block text-sm leading-snug text-[var(--dim)]">{value}</span>
      </span>
      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--dim)]" />
    </button>
  );
}

interface ProfileStepProps {
  title: string;
  hint: string;
  faction?: FactionData;
  displayName: string;
  onDisplayNameChange: (name: string) => void;
  colorHex: string;
  onColorChange: (hex: string) => void;
  avatarUrl: string;
  onAvatarChange: (url: string) => void;
  nameOnly: boolean;
  settings: MatchSettings | null;
  onSettingsChange: (settings: MatchSettings) => void;
  nameRef: RefObject<HTMLInputElement | null>;
}

export function ProfileStep({
  title,
  hint,
  faction,
  displayName,
  onDisplayNameChange,
  colorHex,
  onColorChange,
  avatarUrl,
  onAvatarChange,
  nameOnly,
  settings,
  onSettingsChange,
  nameRef,
}: ProfileStepProps) {
  const [sheet, setSheet] = useState<"photo" | "settings" | null>(null);
  const nameId = useId();
  const hasPhoto = isRealPhoto(avatarUrl);

  return (
    <div className="flex flex-col gap-5">
      <StepTitle title={title} hint={hint} />

      <div className="flex flex-col gap-5 md:grid md:grid-cols-2 md:items-start md:gap-8">
        {nameOnly ? null : (
          <div
            aria-hidden="true"
            className="en-enter hud-cut relative isolate en-lit flex h-[clamp(136px,22dvh,200px)] items-end overflow-hidden md:h-[300px] [@media(max-height:500px)]:h-[190px]!"
            style={{
              ["--i" as string]: 1,
              ["--team" as string]: colorHex,
            }}
          >
            <Portrait
              eager
              blend
              src={leadPortrait(faction)}
              photo={hasPhoto ? avatarUrl : ""}
              faction={faction}
              className="absolute! bottom-0 right-0 top-2 -z-10 w-[46%]"
            />
            <span key={colorHex} className="en-flash" />
            <div className="flex w-[54%] flex-col gap-1.5 p-3.5">
              <TeamDie colorHex={colorHex} size={60} motion="roll" />
              <div className="min-w-0">
                <FitText max="2rem">{displayName.trim() || DEFAULT_NAME}</FitText>
                <p className="mt-0.5 text-sm font-semibold leading-tight">Dados {colorLabel(colorHex)}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-5">
          <div className="en-enter" style={{ ["--i" as string]: 2 }}>
            <label htmlFor={nameId} className="mb-2 block text-sm font-bold text-[var(--dim)]">
              Tu nombre
            </label>
            <input
              id={nameId}
              ref={nameRef}
              type="text"
              name="player-name"
              autoComplete="nickname"
              enterKeyHint="done"
              maxLength={NAME_MAX_LENGTH}
              value={displayName}
              onChange={(event) => onDisplayNameChange(event.target.value)}
              onFocus={(event) => event.target.select()}
              placeholder={DEFAULT_NAME}
              className="min-h-[52px]! w-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-lg font-semibold"
            />
          </div>

          {nameOnly ? null : (
            <fieldset className="en-enter" style={{ ["--i" as string]: 3 }}>
              <legend className="mb-2 text-sm font-bold text-[var(--dim)]">Color de tus dados</legend>
              <div className="grid grid-cols-6 gap-1.5">
                {TEAM_COLORS.map(({ hex, label }) => {
                  const selected = hex === colorHex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Color ${label}`}
                      aria-pressed={selected}
                      onClick={() => onColorChange(hex)}
                      className={`en-card hud-press aspect-square items-center! justify-center ${selected ? "bg-[var(--surface-2)]!" : ""}`}
                    >
                      <TeamDie colorHex={hex} size={34} />
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>
      </div>

      {nameOnly ? null : (
        <div className="grid gap-2 md:grid-cols-2">
          <SettingRow
            index={4}
            icon={<ImagePlus aria-hidden="true" className="h-6 w-6" />}
            title="Tu foto"
            value={hasPhoto ? "Foto propia lista" : "Opcional"}
            onClick={() => setSheet("photo")}
          />
          {settings ? (
            <SettingRow
              index={5}
              icon={<SlidersHorizontal aria-hidden="true" className="h-6 w-6" />}
              title={FORMAT_LABEL[settings.teamFormat]}
              value={`${GAME_MODE_LABEL[settings.gameMode]}, ${MODE_LABEL[settings.mode]}, ${VP_LABEL[settings.vpMode]}${settings.physicalDice ? ", dados físicos" : ""}`}
              onClick={() => setSheet("settings")}
            />
          ) : null}
        </div>
      )}

      {sheet === "photo" ? (
        <PhotoSheet open onClose={() => setSheet(null)} avatarUrl={avatarUrl} onChange={onAvatarChange} />
      ) : null}
      {settings ? (
        <MatchSettingsSheet
          open={sheet === "settings"}
          onClose={() => setSheet(null)}
          settings={settings}
          onChange={onSettingsChange}
        />
      ) : null}
    </div>
  );
}
