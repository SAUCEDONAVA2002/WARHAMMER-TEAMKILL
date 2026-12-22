import { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import type { FactionData } from "../../types/game";
import { HudButton, IconButton } from "../hud";
import { FactionEmblem, Figure } from "./Figure";
import { FactionPloys } from "./FactionPloys";
import { Gallery } from "./Gallery";
import { GlossaryTab } from "./GlossaryTab";
import { getCleanMiniatures } from "./miniatures";
import { flyFrom } from "./motion";
import { OperativeGrid } from "./OperativeGrid";
import { OperativeSheet } from "./OperativeSheet";
import { TabPanel, Tabs } from "./Tabs";

export type DetailTab = "operatives" | "ploys" | "miniatures" | "glossary";

interface FactionDetailProps {
  faction: FactionData;
  tab: DetailTab;
  onTab: (tab: DetailTab) => void;
  origin: DOMRect | null;
  sheet: number | null;
  onSheet: (index: number | null) => void;
  onBack: () => void;
  onClose?: () => void;
  onSelectFaction?: (factionId: string) => void;
}

export function FactionDetail({
  faction,
  tab,
  onTab,
  origin,
  sheet,
  onSheet,
  onBack,
  onClose,
  onSelectFaction,
}: FactionDetailProps) {
  const panelId = useId();
  const hero = useRef<HTMLDivElement>(null);
  const [sheetOrigin, setSheetOrigin] = useState<DOMRect | null>(null);
  const miniatures = getCleanMiniatures(faction);

  useLayoutEffect(() => {
    if (origin && hero.current) flyFrom(hero.current, origin);
  }, [origin]);

  return (
    <div className={`flex min-h-[100dvh] flex-col ${origin ? "lib-fade" : "lib-from-right"}`}>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg)] px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <IconButton label="Volver a facciones" onClick={onBack}>
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <h1 className="min-w-0 flex-1 text-lg font-extrabold uppercase leading-[1.1] @min-[36rem]:text-2xl">{faction.name}</h1>
        {onClose ? (
          <IconButton label="Cerrar biblioteca" onClick={onClose}>
            <X aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        ) : null}
      </header>

      <div className="lib-hero grid grid-cols-[42%_minmax(0,1fr)] items-start gap-3 p-3 @min-[44rem]:grid-cols-[16rem_minmax(0,1fr)] @min-[44rem]:items-center">
        <div>
          <div ref={hero} className="relative aspect-[3/4] shadow-[0_0_0_1px_var(--border)]">
            <Figure src={miniatures[0] ?? null} alt={faction.name} eager emblem={faction.iconSvg} />
          </div>
          <span aria-hidden="true" className="hud-stripes mt-1 block h-1.5" />
        </div>
        <div className="lib-up min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="hud-octagon flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--accent-text)]">
              <FactionEmblem svg={faction.iconSvg} />
            </span>
            <p className="font-sheet text-lg font-bold uppercase leading-tight">
              {faction.allegiance}
              <span className="block text-sm text-[var(--dim)]">Escuadra de {faction.teamSize}</span>
            </p>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{faction.summary}</p>
        </div>
      </div>

      <div className="lib-sticky-secondary sticky top-[calc(max(0.5rem,env(safe-area-inset-top))+3.3125rem)] z-20 bg-[var(--bg)] px-3 py-1.5">
        <Tabs<DetailTab>
          label="Secciones de la facción"
          value={tab}
          onChange={onTab}
          panelId={panelId}
          options={[
            { id: "operatives", label: "Agentes", count: faction.operatives.length },
            { id: "ploys", label: "Reglas y ardides" },
            { id: "miniatures", label: "Minis", count: miniatures.length },
            { id: "glossary", label: "Glosario" },
          ]}
        />
      </div>

      <div className="flex-1 px-3 pb-6 pt-2">
        <TabPanel id={panelId}>
          {tab === "operatives" ? (
            faction.operatives.length > 0 ? (
              <OperativeGrid
                faction={faction}
                onOpen={(index, from) => {
                  setSheetOrigin(from);
                  onSheet(index);
                }}
              />
            ) : (
              <p className="hud-panel p-5 text-center text-sm text-[var(--dim)]">
                Esta facción solo tiene ficha táctica resumida. Consulta Ardides y Minis.
              </p>
            )
          ) : null}
          {tab === "ploys" ? <FactionPloys faction={faction} /> : null}
          {tab === "miniatures" ? <Gallery images={miniatures} name={faction.name} emblem={faction.iconSvg} /> : null}
          {tab === "glossary" ? <GlossaryTab faction={faction} /> : null}
        </TabPanel>
      </div>

      {onSelectFaction ? (
        <div className="lib-cta sticky bottom-0 z-20 border-t-2 border-[var(--border-subtle)] bg-[var(--bg)] px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
          <HudButton
            tone="primary"
            size="lg"
            className="w-full"
            icon={<Check aria-hidden="true" className="h-5 w-5" />}
            onClick={() => onSelectFaction(faction.id)}
          >
            Elegir facción
          </HudButton>
        </div>
      ) : null}

      {sheet !== null ? (
        <OperativeSheet
          faction={faction}
          index={sheet}
          origin={sheetOrigin}
          onIndex={onSheet}
          onClose={() => onSheet(null)}
        />
      ) : null}
    </div>
  );
}
