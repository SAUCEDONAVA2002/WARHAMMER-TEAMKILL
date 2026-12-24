import type { CSSProperties } from "react";
import { FACTION_LOADOUTS } from "../../data/loadouts";
import type { FactionData, FactionPloy } from "../../types/game";

function Entry({ name, cost, description, index }: { name: string; cost?: string; description: string; index: number }) {
  return (
    <li className="fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
      <article className="hud-panel h-full p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 text-base font-bold uppercase leading-tight">{name}</h3>
          {cost ? (
            <span className="font-sheet shrink-0 bg-[var(--surface-2)] px-2 text-sm font-bold tabular-nums text-[var(--amber)]">
              {cost}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{description}</p>
      </article>
    </li>
  );
}

const listClass = "grid gap-2 @min-[44rem]:grid-cols-2";

function PloyGroup({ title, tone, ploys, empty }: { title: string; tone: string; ploys: FactionPloy[]; empty: string }) {
  return (
    <section>
      <h2 className={`mb-2 text-xl font-bold uppercase ${tone}`}>{title}</h2>
      {ploys.length > 0 ? (
        <ul className={listClass}>
          {ploys.map((ploy, index) => (
            <Entry key={ploy.id} index={index} name={ploy.name} cost={`${ploy.cpCost} PM`} description={ploy.description} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--dim)]">{empty}</p>
      )}
    </section>
  );
}

export function FactionPloys({ faction }: { faction: FactionData }) {
  const equipment = FACTION_LOADOUTS[faction.id]?.equipment ?? [];
  return (
    <div className="space-y-5">
      <section>
        <h2 className="mb-2 text-xl font-bold uppercase text-[var(--accent-text)]">Reglas de facción</h2>
        {faction.factionRules.length > 0 ? (
          <ul className={listClass}>
            {faction.factionRules.map((rule, index) => (
              <Entry key={rule.name} index={index} name={rule.name} description={rule.description} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--dim)]">Sin reglas especiales registradas.</p>
        )}
      </section>
      <PloyGroup
        title="Ardides estratégicos"
        tone="text-[var(--amber)]"
        ploys={faction.ploys.filter((ploy) => ploy.kind === "strategy")}
        empty="Sin ardides estratégicos registrados."
      />
      <PloyGroup
        title="Ardides de tiroteo"
        tone="text-[var(--danger-text)]"
        ploys={faction.ploys.filter((ploy) => ploy.kind === "firefight")}
        empty="Sin ardides de tiroteo registrados."
      />
      {equipment.length > 0 ? (
        <section>
          <h2 className="mb-2 text-xl font-bold uppercase text-[var(--accent-text)]">Equipo de facción</h2>
          <ul className={listClass}>
            {equipment.map(({ id, name, text }, index) => (
              <Entry key={id} index={index} name={name} description={text} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
