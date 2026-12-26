import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Check, Dices, Eye, Flame, ShieldHalf, Swords, Target } from "lucide-react";
import { grenadeNote } from "../../../lib/grenades";
import { hitOf } from "../../../lib/effectDraft";
import { getEffectiveHit, isWounded, parseWeaponRules } from "../../../lib/kt24Rules";
import { skillAtArmsById } from "../../../lib/skillAtArms";
import type { FactionData, OperativeState } from "../../../types/game";
import { HudButton, HudChip, IconButton, ORDER_LABEL, OrderIcon } from "../../hud";
import { isStanding, resolvePortrait, splitAgentName } from "../boardUtils";
import { FitText } from "../FitText";
import { WeaponIcon } from "../icons";
import { PlayerMark } from "../PlayerMark";
import { Portrait } from "../Portrait";
import type { BoardState } from "../useBoardState";
import { loadDice } from "./CombatLive";
import { EffectChoices } from "./EffectChoices";
import { FighterTile } from "./FighterTile";
import { FighterTokens } from "./FighterTokens";
import { TeamRules } from "./TeamRules";
import { CoverTerrainPicker, VantagePicker } from "./VantagePicker";
import { weaponNotices } from "./weaponNotices";
import { STEP_ORDER, type CombatFlow, type CombatStep } from "./useCombatFlow";

const STEP_TITLE: Record<CombatStep, string> = {
  attacker: "¿Quién ataca?",
  weapon: "¿Con qué arma?",
  target: "¿A quién?",
  dice: "Antes de tirar",
};

const FIGHTER_GRID =
  "grid gap-2 grid-cols-[repeat(auto-fill,minmax(108px,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(136px,1fr))]";

function StageSlot({
  label,
  op,
  board,
  current,
  side,
  onClick,
}: {
  label: string;
  op: OperativeState | null;
  board: BoardState;
  current: boolean;
  side: "left" | "right";
  onClick: () => void;
}) {
  const template = op ? board.templateOf(op) : null;
  const name = op && template ? splitAgentName(op.customName || template.name).name : null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name ? `${label}: ${name}. Cambiar` : `Elegir ${label.toLowerCase()}`}
      className="hud-press flex min-w-0 flex-col text-left"
    >
      <span
        className={`relative block h-[clamp(96px,21dvh,190px)] w-full overflow-hidden [@media(max-height:500px)]:h-32 border-b-[3px] ${
          current ? "border-[var(--accent)]" : "border-[var(--border)]"
        } ${op ? "bg-[var(--surface)]" : "hud-reticle"}`}
      >
        {op && template ? (
          <span key={op.id} className={`block h-full w-full ${side === "left" ? "fx-left" : "fx-right"}`}>
            <Portrait src={resolvePortrait(op, template)} className="h-full w-full" />
          </span>
        ) : (
          <span className="font-sheet absolute inset-x-0 bottom-3 text-center text-base font-bold uppercase text-[var(--accent-text)]">
            {label}
          </span>
        )}
      </span>
      {name ? <FitText text={name} max={17} className="font-sheet mt-1 font-bold uppercase" /> : null}
    </button>
  );
}

export function Toggle({
  pressed,
  icon,
  title,
  effect,
  onClick,
}: {
  pressed: boolean;
  icon: ReactNode;
  title: string;
  effect: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`hud-cut hud-press flex min-h-[72px] items-center gap-3 px-4 py-2 text-left [@media(max-height:600px)]:min-h-14 [@media(max-height:600px)]:py-1.5 ${
        pressed ? "bg-[var(--accent-deep)] text-[var(--accent-text)]" : "bg-[var(--surface)]"
      }`}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="font-sheet block text-xl font-bold uppercase leading-none">{title}</span>
        <span className="mt-1 block text-sm leading-snug text-[var(--dim)]">{effect}</span>
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 ${
          pressed ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"
        }`}
      >
        {pressed ? <Check className="animate-check-pop h-5 w-5" strokeWidth={4} /> : null}
      </span>
    </button>
  );
}

interface CombatSetupProps {
  board: BoardState;
  flow: CombatFlow;
  factionsById: Record<string, FactionData>;
  onPreviewClash: () => void;
}

export function CombatSetup({ board, flow, factionsById, onPreviewClash }: CombatSetupProps) {
  const [ownerId, setOwnerId] = useState(board.viewPlayer?.id ?? null);
  const { step, attacker, selected, target } = flow;
  const stepIndex = STEP_ORDER.indexOf(step);
  const hurt = attacker ? isWounded(attacker.op.maxWounds, attacker.op.damage) : false;
  const rules = parseWeaponRules(flow.attackRules);
  const attack = flow.resolved?.attacker;
  const skill = attacker ? skillAtArmsById(board.skillOf(attacker.op.playerId)) : null;
  const owner = ownerId ? board.playersById[ownerId] : undefined;
  const candidates = owner ? board.opsOf(owner.id).filter(isStanding) : [];
  const grenades = attacker ? board.grenadesOf(attacker.op) : [];

  // Al llegar al último paso los dados ya están en el teléfono.
  useEffect(() => {
    void loadDice().catch(() => undefined);
  }, []);

  const targetOwners = board.activePlayers.filter((p) => flow.targets.some((op) => op.playerId === p.id));

  return (
    <div className="combat-setup flex min-h-full flex-col gap-3" data-staged={step !== "attacker"}>
      <div className="combat-lead flex flex-col gap-3">
        <header className="flex min-h-11 items-center gap-2">
          {stepIndex > 0 ? (
            <IconButton label="Paso anterior" onClick={() => flow.goTo(STEP_ORDER[stepIndex - 1] ?? "attacker")}>
              <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 className="text-[26px] font-bold uppercase leading-none">{STEP_TITLE[step]}</h2>
            <span className="sr-only">Paso {stepIndex + 1} de {STEP_ORDER.length}</span>
            <span aria-hidden="true" className="mt-1.5 flex gap-1">
              {STEP_ORDER.map((id, i) => (
                <span
                  key={id}
                  className={`h-1.5 w-9 -skew-x-[24deg] transition-colors duration-300 ${i <= stepIndex ? "bg-[var(--accent)]" : "bg-[var(--border-subtle)]"}`}
                />
              ))}
            </span>
          </div>
          {step === "attacker" ? (
            <HudButton icon={<Dices aria-hidden="true" className="h-5 w-5" />} onClick={() => flow.setFreeRoll(true)} className="px-3!">
              Tirada libre
            </HudButton>
          ) : null}
        </header>

        {step !== "attacker" ? (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(84px,0.8fr)_minmax(0,1fr)] gap-2">
            <StageSlot label="Atacante" op={attacker?.op ?? null} board={board} current={false} side="left" onClick={() => flow.goTo("attacker")} />
            <button
              type="button"
              onClick={() => flow.goTo("weapon")}
              aria-label={selected ? `Arma: ${selected.weapon.name}. Cambiar` : "Elegir arma"}
              className="hud-press flex min-w-0 flex-col items-center justify-center gap-1 text-center"
            >
              <WeaponIcon
                kind={selected?.mode === "fight" ? "melee" : "ranged"}
                className={`h-11 w-11 ${selected ? "text-[var(--accent-text)]" : "text-[var(--border)]"}`}
              />
              {selected ? (
                <span key={selected.weapon.id} className="fx-slam block w-full">
                  <FitText text={selected.weapon.name} max={17} lines={3} className="font-sheet font-bold uppercase" />
                </span>
              ) : (
                <span className="font-sheet text-base font-bold uppercase text-[var(--dim)]">Arma</span>
              )}
            </button>
            <StageSlot label="Objetivo" op={target?.op ?? null} board={board} current={step === "target"} side="right" onClick={() => flow.goTo("target")} />
          </div>
        ) : null}
      </div>

      <div key={step} className={`combat-step flex-1 ${flow.direction}`}>
        {step === "attacker" ? (
          <>
            {board.activePlayers.length > 1 ? (
              <div role="group" aria-label="Comando que ataca" className="scroll-strip mb-2 flex gap-1.5 overflow-x-auto">
                {board.activePlayers.map((p) => (
                  <HudChip key={p.id} selected={p.id === ownerId} onClick={() => setOwnerId(p.id)} className="font-sheet px-3! text-base! uppercase">
                    <span aria-hidden="true" className="h-3 w-3 border border-[var(--bg)]" style={{ backgroundColor: p.colorHex }} />
                    {p.id === board.current?.id ? "Tus agentes" : p.displayName}
                  </HudChip>
                ))}
              </div>
            ) : null}
            {candidates.length > 0 ? (
              <div key={ownerId} className={FIGHTER_GRID}>
                {candidates.map((op, index) => (
                  <FighterTile
                    key={op.id}
                    op={op}
                    template={board.templateOf(op)}
                    selected={attacker?.op.id === op.id}
                    isActive={board.room.activeOperativeId === op.id}
                    index={index}
                    onPick={() => flow.pickAttacker(op)}
                  />
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-[var(--dim)]">
                No quedan agentes en pie en este comando. Cura a uno desde su ficha o usa la tirada libre.
              </p>
            )}
          </>
        ) : null}

        {step === "weapon" ? (
          flow.choices.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {flow.choices.map((option) => {
                const { weapon, mode } = option;
                const improvised = mode === "fight" && weapon.kind === "ranged";
                const isSelected = selected?.weapon.id === weapon.id && selected.mode === mode;
                const grenade = weapon.grenade && grenades.find((state) => state.kind === weapon.grenade);
                return (
                  <li key={`${mode}-${weapon.id}`}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      disabled={Boolean(grenade?.blocked)}
                      onClick={() => flow.pickWeapon(option)}
                      className={`hud-cut hud-press flex w-full items-center gap-3 px-3 py-2.5 text-left disabled:opacity-50 ${isSelected ? "bg-[var(--accent-deep)]" : "bg-[var(--surface)]"}`}
                    >
                      <WeaponIcon kind={mode === "fight" ? "melee" : "ranged"} className="h-8 w-8 text-[var(--accent-text)]" />
                      <span className="min-w-0 flex-1">
                        <span className="font-sheet block text-xl font-bold uppercase leading-tight">{weapon.name}</span>
                        <span className="block text-sm leading-snug text-[var(--dim)]">
                          {improvised
                            ? "Cuerpo a cuerpo con el perfil de su arma de disparo."
                            : [mode === "fight" ? "Cuerpo a cuerpo" : "Disparo", ...weapon.rules].join(", ")}
                        </span>
                        {grenade ? (
                          <span className="mt-0.5 block text-sm font-bold text-[var(--accent-text)]">{grenadeNote(grenade)}</span>
                        ) : null}
                      </span>
                      <span className="font-sheet shrink-0 text-right text-2xl font-bold leading-none tabular-nums">
                        {weapon.atk}
                        <span className="text-[var(--dim)]"> a </span>
                        <span className={hurt ? "text-[var(--danger-text)]" : ""}>{getEffectiveHit(weapon.hit, hurt)}+</span>
                        <span className="mt-1 block text-base text-[var(--dim)]">
                          Daño {weapon.dmgNormal}/{weapon.dmgCrit}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-[var(--dim)]">Este agente no lleva armas.</p>
              <HudButton onClick={() => flow.goTo("attacker")}>Elegir otro atacante</HudButton>
            </div>
          )
        ) : null}

        {step === "target" ? (
          targetOwners.length > 0 ? (
            targetOwners.map((p) => (
              <section key={p.id} aria-label={`Agentes de ${p.displayName}`} className="mb-3">
                {targetOwners.length > 1 ? (
                  <h3 className="mb-1.5 flex items-center gap-2 text-lg font-bold uppercase leading-none">
                    <PlayerMark player={p} faction={factionsById[p.factionId]} className="h-7 w-7" />
                    {p.displayName}
                  </h3>
                ) : null}
                <div className={FIGHTER_GRID}>
                  {flow.targets
                    .filter((op) => op.playerId === p.id)
                    .map((op, index) => (
                      <FighterTile
                        key={op.id}
                        op={op}
                        template={board.templateOf(op)}
                        selected={target?.op.id === op.id}
                        index={index}
                        onPick={() => flow.pickTarget(op)}
                      />
                    ))}
                </div>
              </section>
            ))
          ) : (
            <p className="py-12 text-center text-[var(--dim)]">
              No quedan objetivos rivales en pie. Puedes terminar la partida desde Más.
            </p>
          )
        ) : null}

        {step === "dice" && attacker && target && selected && attack ? (
          <div className="flex flex-col gap-2">
            <p className="font-sheet text-center text-xl font-bold leading-tight tabular-nums">
              {attack.weapon.atk} {attack.weapon.atk === 1 ? "dado" : "dados"} a{" "}
              <span className={hitOf(attack) > selected.weapon.hit ? "text-[var(--danger-text)]" : "text-[var(--accent-text)]"}>
                {hitOf(attack)}+
              </span>
              , daño {attack.weapon.dmgNormal}/{attack.weapon.dmgCrit}
              {rules.accurate > 0 ? <>, Preciso {rules.accurate}</> : null}
              {selected.mode === "shoot" ? (
                <>, salva a <span className="text-[var(--life)]">{flow.resolved?.defender.save ?? target.template.save}+</span></>
              ) : null}
            </p>

            {selected.mode === "shoot" ? (
              <>
                <Toggle
                  pressed={flow.inCover}
                  onClick={() => flow.setInCover((on) => !on)}
                  icon={<ShieldHalf aria-hidden="true" className="h-8 w-8 shrink-0" />}
                  title="En cobertura"
                  effect={rules.saturate ? "Saturación la anula con esta arma." : "Guarda 1 éxito de defensa sin tirar."}
                />
                <Toggle
                  pressed={flow.obscured}
                  onClick={() => flow.setObscured((on) => !on)}
                  icon={<Eye aria-hidden="true" className="h-8 w-8 shrink-0" />}
                  title="Oscurecido"
                  effect="Sin críticos, y el ataque descarta un éxito."
                />
                <VantagePicker value={flow.vantage} onChange={flow.setVantage} />
                {flow.asksCoverTerrain ? (
                  <CoverTerrainPicker value={flow.coverTerrain} onChange={flow.setCoverTerrain} />
                ) : null}
                {flow.vantage > 0 && flow.obscured ? (
                  <p className="text-sm leading-snug text-[var(--dim)]">
                    Desde o hacia Vantage, el terreno pesado unido a la pieza que pisa cualquiera de los dos no oscurece.
                  </p>
                ) : null}
              </>
            ) : (
              <fieldset className="hud-cut bg-[var(--surface)] px-4 pb-3 pt-2">
                <legend className="font-sheet float-left mb-1 w-full text-xl font-bold uppercase">Se defiende con</legend>
                <div className="clear-both flex flex-col gap-1.5">
                  {flow.defenderWeapon ? null : <p className="text-[15px] leading-snug">No lleva arma cuerpo a cuerpo: no replica.</p>}
                  {flow.defenderWeapons.map((weapon) => {
                    const on = weapon.id === flow.defenderWeapon?.id;
                    return (
                      <button
                        key={weapon.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => flow.setDefenderWeaponId(weapon.id)}
                        className={`flex min-h-12 items-center justify-between gap-3 px-3 text-left ${
                          on ? "bg-[var(--accent-deep)] text-[var(--accent-text)]" : "bg-[var(--surface-2)]"
                        }`}
                      >
                        <span className="font-sheet text-lg font-bold uppercase leading-tight">{weapon.name}</span>
                        <span className="font-sheet shrink-0 text-lg font-bold tabular-nums">
                          {weapon.atk} a {getEffectiveHit(weapon.hit, isWounded(target.op.maxWounds, target.op.damage))}+
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {selected.mode === "shoot" && (rules.torrent > 0 || rules.blast > 0) ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--amber)]">
                <Target aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                {rules.blast > 0
                  ? `Área ${rules.blast}": después de este blanco disparas también a todos los agentes que vea a ${rules.blast}" o menos, los tuyos incluidos.`
                  : rules.torrentTargets
                    ? selected.weapon.rules.includes('Ráfaga 0"')
                      ? "Ráfaga gemela: después de este blanco puedes disparar a otro blanco válido, fuera de la zona de control de tus agentes."
                      : `Ráfaga gemela ${rules.torrent}": después de este blanco puedes disparar a otro rival a ${rules.torrent}" o menos de él.`
                    : `Ráfaga ${rules.torrent}": después de este blanco puedes disparar a otros rivales a ${rules.torrent}" o menos de él.`}
              </p>
            ) : null}
            {skill?.id === "light-em-up" && selected.mode === "shoot" ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--accent-text)]">
                <Target aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                {skill.name}: esta arma tiene Severo en esta ronda.
              </p>
            ) : null}
            {selected.mode === "shoot" && flow.vantage > 0 && target.op.orderState === "engage" ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--accent-text)]">
                <Target aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                Vantage: contra este objetivo el arma tiene Preciso {rules.accurate},{" "}
                {rules.accurate === 1 ? "1 éxito normal" : `${rules.accurate} éxitos normales`} sin tirar.
              </p>
            ) : null}
            {rules.hot ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--danger-text)]">
                <Flame aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                Sobrecalentamiento: se tira 1D6 más y puede dañar a quien dispara.
              </p>
            ) : null}
            {flow.concealed === "pending" ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--conceal)]">
                <OrderIcon order="conceal" className="mt-0.5 h-5 w-5" />
                Figura Oculto y esta arma no es Silenciosa: para disparar tiene que activarse {ORDER_LABEL.engage}.
                {flow.engagesOnLaunch ? " Al tirar se cambia su orden." : " Pide a su dueño que cambie la orden."}
              </p>
            ) : null}
            {flow.concealed === "conditional" ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--conceal)]">
                <OrderIcon order="conceal" className="mt-0.5 h-5 w-5" />
                Está Oculto: esta arma solo es Silenciosa con el ardid de posiciones de francotirador, a más de 6" de
                los enemigos y a 1" o menos de terreno pesado.
              </p>
            ) : null}
            {flow.hiddenInCover && !(flow.asksCoverTerrain && !flow.coverTerrain) ? (
              <Toggle
                pressed={flow.coverExempt}
                onClick={() => flow.setCoverExempt((on) => !on)}
                icon={<OrderIcon order="conceal" className="h-8 w-8 shrink-0 text-[var(--conceal)]" />}
                title="Disparar igualmente"
                effect="Oculto y en cobertura no es objetivo válido. Si disparas desde Vantage, márcalo arriba. Actívalo solo si otra regla lo permite."
              />
            ) : null}
            {target.op.orderState === "conceal" && selected.mode === "shoot" && !flow.hiddenInCover ? (
              <p className="flex items-start gap-2 text-[15px] leading-snug text-[var(--conceal)]">
                <OrderIcon order="conceal" className="mt-0.5 h-5 w-5" />
                {flow.vantage === 0
                  ? "El objetivo está Oculto: solo es válido si no tiene cobertura."
                  : !flow.inCover
                    ? "El objetivo está Oculto: es válido porque no tiene cobertura."
                    : rules.saturate
                      ? "Vantage: el terreno ligero no lo oculta. Saturación anula su cobertura."
                      : rules.seek
                        ? "Buscar: es objetivo válido y guarda su cobertura normal, sin la mejora de Vantage."
                        : "Vantage: es objetivo válido y su cobertura mejora. El defensor elige guardar 1 crítico o 2 normales."}
              </p>
            ) : null}

            {[
              ...weaponNotices(selected.weapon),
              ...(flow.grenade ? [`Granada: ${grenadeNote(flow.grenade).toLowerCase()}.`, flow.grenade.notice ?? ""] : []),
            ].filter(Boolean).map((notice) => (
              <p key={notice} className="flex items-start gap-2 text-[15px] leading-snug text-[var(--amber)]">
                <Target aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
                {notice}
              </p>
            ))}
            <FighterTokens board={board} fighters={[attacker.op, target.op]} />
            <EffectChoices
              choices={flow.resolved?.choices ?? []}
              names={{
                attacker: splitAgentName(attacker.op.customName).name,
                defender: splitAgentName(target.op.customName).name,
              }}
              onPick={flow.pickEffect}
            />
            <TeamRules board={board} attacker={attacker.op} defender={target.op} mode={selected.mode} />

            <HudButton icon={<Swords aria-hidden="true" className="h-5 w-5" />} disabled={!flow.canLaunch} onClick={onPreviewClash} className="self-center">
              Ver el choque
            </HudButton>
          </div>
        ) : null}
      </div>

      {step === "dice" ? (
        <div className="combat-cta">
          {flow.concealed === "blocked" ? (
            <p role="alert" className="mb-2 flex items-start gap-2 text-[15px] leading-snug text-[var(--conceal)]">
              <OrderIcon order="conceal" className="mt-0.5 h-5 w-5" />
              No puede disparar: está Oculto y esta arma no es Silenciosa. Si su orden es otra, cámbiala en su ficha.
            </p>
          ) : null}
          <HudButton
            tone="primary"
            size="lg"
            disabled={!flow.canLaunch}
            onClick={() => void flow.launch()}
            icon={<Dices aria-hidden="true" className={`h-7 w-7 ${flow.launching ? "fx-tumble" : ""}`} />}
            className="fx-rise w-full"
          >
            {flow.launching ? "Lanzando" : board.physicalDice ? "Ver qué tirar" : "Lanzar dados"}
          </HudButton>
        </div>
      ) : null}
    </div>
  );
}
