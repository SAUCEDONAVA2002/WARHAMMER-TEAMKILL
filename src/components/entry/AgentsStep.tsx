import { useMemo, useState } from "react";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import {
  absentOperatives,
  leaderToReplace,
  operativeMax,
  selectionWeight,
  squadCapacity,
  squadCount,
  squadSelections,
  whyNotAdd,
  type AddBlock,
  type Squad,
} from "../../data/rosterLimits";
import { canChoose, resolveArmament, weaponOptionsOf } from "../../data/weaponOptions";
import { optionLabel, squadCopies, type WeaponChoices } from "../../lib/armament";
import type { OperativeSeedInput } from "../../lib/backend";
import { miniPhoto, useMiniPhotos } from "../../lib/miniPhotos";
import type { FactionData } from "../../types/game";
import { Pop } from "../hud";
import { StatIcon } from "../OperativeCard";
import { FitText, Portrait, StepTitle } from "./pieces";

interface AgentsStepProps {
  faction: FactionData;
  squad: Squad;
  getRoster: (factionId: string, squad?: Squad) => OperativeSeedInput[];
  onChange: (squad: Squad) => void;
  choices: WeaponChoices;
  onChoose: (choices: WeaponChoices) => void;
  /** Null si la escuadra y sus armas son las de arranque. */
  onReset: (() => void) | null;
}

const halves = (value: number): string =>
  Number.isInteger(value) ? String(value) : `${value < 1 ? "" : Math.floor(value)}½`;

const WEIGHT_NOTE: Record<number, string> = { 0: "No ocupa lugar", 0.5: "Ocupa ½ lugar", 2: "Ocupa 2 lugares", 3: "Ocupa 3 lugares" };

function blockMessage(block: AddBlock, name: string, faction: FactionData): string {
  switch (block) {
    case "full":
      return `No queda lugar para ${name}. El comando lleva ${squadCapacity(faction)}: quita a alguien primero.`;
    case "max":
      return `Ya llevas el máximo de ${name}.`;
    case "shared":
      return `${name} comparte tope con otros agentes que ya llevas. Quita uno de ellos primero.`;
    case "leader":
      return "El comando lleva un solo líder.";
    case "reserved":
      return "El lugar que queda es para una ficha obligatoria que dejaste fuera. Vuelve a llevarla.";
    case "needs":
      return `${name} solo va si el comando lleva también a su operador.`;
    case "requisition":
      return "Los requisados salen de un solo grupo y, con ellos, solo va un Servidor Artillero.";
    case "inPlayOnly":
      return `${name} aparece durante la partida: no se elige al armar el comando.`;
  }
}

export function AgentsStep({ faction, squad, getRoster, onChange, choices, onChoose, onReset }: AgentsStepProps) {
  const [notice, setNotice] = useState<string | null>(null);
  useMiniPhotos();
  const photoOf = (templateId: string, official: string) => miniPhoto(faction.id, templateId) ?? official;
  const catalog = useMemo(
    () => getRoster(faction.id, Object.fromEntries(faction.operatives.map((op) => [op.id, 1]))),
    [faction, getRoster],
  );
  const templates = new Map(faction.operatives.map((op) => [op.id, op]));
  const picked = catalog.flatMap((op) => Array.from({ length: squad[op.templateId] ?? 0 }, () => op));
  const used = squadSelections(faction, squad);
  const capacity = squadCapacity(faction);
  const absent = absentOperatives(faction);
  const copies = squadCopies(faction, squad, choices);
  const armed = resolveArmament(faction.id, copies);

  const setCount = (id: string, count: number) => {
    const { [id]: _previous, ...rest } = squad;
    onChange(count > 0 ? { ...rest, [id]: count } : rest);
  };

  const add = (id: string, name: string) => {
    const block = whyNotAdd(faction, squad, id);
    if (block === "leader") {
      const { [leaderToReplace(faction, squad) ?? ""]: _leader, ...rest } = squad;
      setNotice(null);
      onChange({ ...rest, [id]: 1 });
      return;
    }
    setNotice(block ? blockMessage(block, name, faction) : null);
    if (!block) setCount(id, (squad[id] ?? 0) + 1);
  };

  const remove = (id: string) => {
    if (squadCount(squad) === 1) {
      setNotice("El comando necesita al menos un agente.");
      return;
    }
    setNotice(null);
    setCount(id, (squad[id] ?? 0) - 1);
  };

  return (
    <div className="flex flex-col gap-3">
      <StepTitle
        title="Tus agentes"
        hint={`${faction.name} lleva ${faction.teamSize}. Toca una miniatura para dejarla fuera o llevarla.`}
      />
      {absent > 0 ? (
        <p className="text-[15px] text-[var(--dim)]">
          A la app le {absent === 1 ? "falta 1 ficha obligatoria" : `faltan ${absent} fichas obligatorias`} de este equipo: aquí eliges {capacity}.
        </p>
      ) : null}

      <div className="en-filterbar">
        <div className="flex items-center gap-3">
          <p className="font-sheet shrink-0 text-3xl font-extrabold leading-none tabular-nums" aria-live="polite">
            <Pop value={halves(used)} />
            <span className="text-xl text-[var(--dim)]">/{capacity}</span>
            <span className="sr-only"> lugares ocupados en el comando</span>
          </p>
          <div aria-hidden="true" className="flex min-w-0 flex-1 gap-[3px]">
            {picked.map((op, index) => (
              <span key={index} className="relative h-10 min-w-0 max-w-10 flex-1 overflow-hidden bg-[var(--surface-2)]">
                <Portrait src={photoOf(op.templateId, op.portraitUrl)} faction={faction} className="h-full w-full" />
              </span>
            ))}
          </div>
          {onReset ? (
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                onReset();
              }}
              className="hud-press fx-fade min-h-11 shrink-0 px-1 text-sm font-bold text-[var(--accent-text)] underline underline-offset-4"
            >
              Restablecer
            </button>
          ) : null}
        </div>
        <p role="status" className={notice ? "fx-fade mt-1.5 text-[15px] font-semibold text-[var(--accent-text)]" : "sr-only"}>
          {notice}
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {catalog.map((op, index) => {
          const id = op.templateId;
          const count = squad[id] ?? 0;
          const isIn = count > 0;
          const isMany = operativeMax(faction, id) > 1;
          const template = templates.get(id);
          const note = WEIGHT_NOTE[selectionWeight(faction, id)];
          const options = weaponOptionsOf(faction.id, id);
          const own = options.length > 0 ? copies.flatMap((copy, at) => (copy.templateId === id ? [{ key: copy.key, at }] : [])) : [];
          const title = options.length > 0 && isMany ? (template?.name ?? op.customName) : op.customName;
          return (
            <li key={id} className="en-enter flex" style={{ ["--i" as string]: index + 1 }}>
              <div className="en-card hud-cut-sm" data-in={isIn}>
                <button
                  type="button"
                  aria-pressed={isIn}
                  aria-label={isMany ? `${title}: ${isIn ? "dejar fuera" : "llevar"}` : undefined}
                  onClick={() => {
                    if (!isIn) add(id, op.customName);
                    else if (count === squadCount(squad)) setNotice("El comando necesita al menos un agente.");
                    else {
                      setNotice(null);
                      setCount(id, 0);
                    }
                  }}
                  className="hud-press flex w-full flex-1 flex-col text-left"
                >
                  <Portrait
                    eager
                    src={photoOf(id, op.portraitUrl)}
                    faction={faction}
                    className={`en-art h-[clamp(120px,36vw,170px)] w-full ${isIn ? "" : "opacity-40 grayscale"}`}
                  />
                  <span className="flex w-full flex-1 flex-col justify-between gap-2 px-2.5 py-2">
                    <span className="flex items-center gap-2">
                      <FitText max="1.125rem" className={isIn ? "" : "text-[var(--dim)]"}>{title}</FitText>
                      {isMany ? null : (
                        <span
                          key={isIn ? "in" : "out"}
                          className={`fx-pop inline-flex! h-6 min-w-6 shrink-0 items-center justify-center text-[13px] font-bold leading-none ${
                            isIn ? "bg-[var(--accent)] text-[var(--on-accent)]" : "px-1.5 text-[var(--text)] shadow-[inset_0_0_0_1.5px_var(--border)]"
                          }`}
                        >
                          {isIn ? <Check aria-hidden="true" className="h-4 w-4" strokeWidth={3.5} /> : "Fuera"}
                        </span>
                      )}
                    </span>
                    {note ? <span className="text-sm font-semibold text-[var(--accent-text)]">{note}</span> : null}
                    {template ? (
                      <span className="flex justify-between gap-1 text-sm max-[359px]:grid max-[359px]:grid-cols-2 font-bold tabular-nums text-[var(--dim)]">
                        <span className="flex items-center gap-1"><StatIcon kind="lpa" /><span className="sr-only">LPA </span>{template.apl}</span>
                        <span className="flex items-center gap-1"><StatIcon kind="mov" /><span className="sr-only">Movimiento </span>{template.mov}&quot;</span>
                        <span className="flex items-center gap-1"><StatIcon kind="salv" /><span className="sr-only">Salvación </span>{template.save}+</span>
                        <span className="flex items-center gap-1"><StatIcon kind="heridas" /><span className="sr-only">Heridas </span>{template.wounds}</span>
                      </span>
                    ) : null}
                  </span>
                </button>
                {isMany ? (
                  <div className="flex w-full items-stretch border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      aria-label={`Quitar un ${title}`}
                      disabled={!isIn}
                      onClick={() => remove(id)}
                      className="hud-press flex h-11 flex-1 items-center justify-center disabled:opacity-35"
                    >
                      <Minus aria-hidden="true" className="h-5 w-5" />
                    </button>
                    <span className="font-sheet flex min-w-10 items-center justify-center text-xl font-extrabold tabular-nums" aria-live="polite">
                      <Pop value={count} />
                    </span>
                    <button
                      type="button"
                      aria-label={`Llevar otro ${title}`}
                      onClick={() => add(id, op.customName)}
                      className="hud-press flex h-11 flex-1 items-center justify-center text-[var(--accent-text)]"
                    >
                      <Plus aria-hidden="true" className="h-5 w-5" />
                    </button>
                  </div>
                ) : null}
                {template
                  ? own.map(({ key, at }, copy) => {
                      const selected = armed[at] ?? 0;
                      const labels = options.map((option) => optionLabel(faction.id, template, option));
                      return (
                        <label
                          key={key}
                          className="relative flex min-h-11 w-full items-center gap-1.5 border-t border-[var(--border-subtle)] px-2.5 py-1.5 text-sm font-semibold leading-tight focus-within:shadow-[inset_0_0_0_2px_var(--accent)]"
                        >
                          <span className="min-w-0 flex-1">
                            {own.length > 1 ? <span className="text-[var(--dim)]">{copy + 1}. </span> : null}
                            {labels[selected]}
                          </span>
                          <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                          <select
                            aria-label={`Armas de ${title}${own.length > 1 ? ` ${copy + 1}` : ""}`}
                            value={selected}
                            onChange={(event) => onChoose({ ...choices, [key]: Number(event.target.value) })}
                            className="absolute inset-0 w-full cursor-pointer bg-[var(--surface)] text-base text-[var(--text)] opacity-0"
                          >
                            {labels.map((label, option) => {
                              const isOpen = option === selected || canChoose(faction.id, copies, at, option);
                              return (
                                <option key={option} value={option} disabled={!isOpen}>
                                  {isOpen ? label : `${label} (tope alcanzado)`}
                                </option>
                              );
                            })}
                          </select>
                        </label>
                      );
                    })
                  : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
