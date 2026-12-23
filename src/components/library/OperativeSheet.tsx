import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Droplet } from "lucide-react";
import { lookupWeaponRule } from "../../data/glossary";
import { baseLabel } from "../../lib/baseSize";
import type { FactionData } from "../../types/game";
import { HudButton, IconButton, SegmentedBar, StatBlock } from "../hud";
import { Disclosure } from "./Disclosure";
import { Figure } from "./Figure";
import { isCleanMiniatureUrl } from "./miniatures";
import { flyFrom, prefersReducedMotion, useSwipe } from "./motion";
import { WeaponCard } from "./WeaponCard";

interface OperativeSheetProps {
  faction: FactionData;
  index: number;
  origin: DOMRect | null;
  onIndex: (index: number) => void;
  onClose: () => void;
}

export function OperativeSheet({ faction, index, origin, onIndex, onClose }: OperativeSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const total = faction.operatives.length;
  const operative = faction.operatives[index];

  const go = (next: number, step: -1 | 1) => {
    setDirection(step);
    setGlossaryOpen(false);
    onIndex((next + total) % total);
  };
  const swipe = useSwipe((step) => go(index + step, step), total > 1);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    if (origin && figure.current) flyFrom(figure.current, origin);
    return () => node.close();
  }, [origin]);

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
    const row = strip.current;
    const current = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !current) return;
    row.scrollTo({
      left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [index]);

  if (!operative) return null;

  const portrait = isCleanMiniatureUrl(operative.portraitUrl) ? operative.portraitUrl : null;
  const glossary = [...new Set(operative.weapons.flatMap((weapon) => weapon.rules))].flatMap((label) => {
    const match = lookupWeaponRule(label);
    return match ? [{ label, summary: match.entry.shortSummary }] : [];
  });

  const onKeyDown = (event: KeyboardEvent) => {
    if (total < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    const step = event.key === "ArrowRight" ? 1 : -1;
    go(index + step, step);
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`Ficha de ${operative.name}`}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="lib-dialog"
    >
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <HudButton icon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />} onClick={onClose}>
          Agentes
        </HudButton>
        <div className="flex items-center gap-1.5">
          {total > 1 ? (
            <IconButton label="Agente anterior" onClick={() => go(index - 1, -1)}>
              <ChevronLeft aria-hidden="true" className="h-6 w-6" />
            </IconButton>
          ) : null}
          <p aria-live="polite" className="font-sheet min-w-[3.25rem] text-center text-xl font-bold tabular-nums">
            <span className="sr-only">{operative.name}, </span>
            {index + 1}
            <span className="text-[var(--dim)]"> / {total}</span>
          </p>
          {total > 1 ? (
            <IconButton label="Agente siguiente" onClick={() => go(index + 1, 1)}>
              <ChevronRight aria-hidden="true" className="h-6 w-6" />
            </IconButton>
          ) : null}
        </div>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overflow-x-clip overscroll-contain">
        <div {...swipe} className="lib-swipe p-3">
          <div
            key={operative.id}
            className={`lib-sheet-grid ${direction === 1 ? "lib-from-right" : direction === -1 ? "lib-from-left" : ""}`}
          >
            <div className="lib-sheet-aside">
              <div ref={figure} className="lib-sheet-figure shadow-[0_0_0_1px_var(--border)]">
                <Figure src={portrait} alt={operative.name} eager emblem={faction.iconSvg} />
              </div>
              <span aria-hidden="true" className="hud-stripes mt-1 block h-1.5" />
            </div>

            <div className={`min-w-0 space-y-3 ${direction === 0 ? "lib-up" : ""}`}>
              <div>
                <p className="text-xs font-bold uppercase text-[var(--accent-text)]">
                  KT-{String(index + 1).padStart(2, "0")} · {operative.role} · Peana {baseLabel(operative)}
                </p>
                <h2 className="mt-0.5 text-3xl font-extrabold uppercase leading-none">{operative.name}</h2>
                {operative.codename ? (
                  <p className="font-sheet mt-1 text-lg font-semibold text-[var(--accent-text)]">«{operative.codename}»</p>
                ) : null}
              </div>

              <div className="lib-fill flex items-center gap-2">
                <Droplet aria-hidden="true" className="h-5 w-5 shrink-0 fill-current text-[var(--accent-text)]" />
                <SegmentedBar value={operative.wounds} max={operative.wounds} label={`Heridas de ${operative.name}`} className="h-3" />
                <span className="font-sheet shrink-0 text-2xl font-bold leading-none tabular-nums">{operative.wounds}</span>
              </div>

              <StatBlock
                size="sheet"
                apl={operative.apl}
                mov={operative.mov}
                baseMov={operative.mov}
                save={operative.save}
                wounds={operative.wounds}
                maxWounds={operative.wounds}
              />

              {operative.keywords.length > 0 ? (
                <ul aria-label="Palabras clave" className="flex flex-wrap gap-1.5">
                  {operative.keywords.map((keyword) => (
                    <li key={keyword} className="border border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-0.5 text-xs font-bold uppercase text-[var(--dim)]">
                      {keyword}
                    </li>
                  ))}
                </ul>
              ) : null}

              {operative.weapons.length > 0 ? (
                <section className="space-y-2">
                  <h3 className="text-xl font-bold uppercase">Armas</h3>
                  {operative.weapons.map((weapon) => (
                    <WeaponCard key={weapon.id} weapon={weapon} />
                  ))}
                  {glossary.length > 0 ? (
                    <Disclosure
                      sign="chevron"
                      open={glossaryOpen}
                      onToggle={() => setGlossaryOpen((open) => !open)}
                      header={<span className="font-sheet flex-1 text-base font-bold uppercase">Todas sus reglas de armas ({glossary.length})</span>}
                    >
                      <dl className="space-y-2 border-t border-[var(--border-subtle)] px-3 py-3 text-sm leading-snug">
                        {glossary.map((item) => (
                          <div key={item.label}>
                            <dt className="font-bold">{item.label}</dt>
                            <dd className="text-[var(--dim)]">{item.summary}</dd>
                          </div>
                        ))}
                      </dl>
                    </Disclosure>
                  ) : null}
                </section>
              ) : null}

              {operative.rules.length > 0 ? (
                <section className="space-y-2">
                  <h3 className="text-xl font-bold uppercase">Habilidades</h3>
                  {operative.rules.map((rule) => (
                    <article key={rule.name} className="hud-panel p-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="min-w-0 text-base font-bold uppercase leading-tight text-[var(--accent-text)]">{rule.name}</h4>
                        {typeof rule.apCost === "number" ? (
                          <span className="font-sheet shrink-0 bg-[var(--surface-2)] px-2 text-sm font-bold tabular-nums text-[var(--amber)]">
                            {rule.apCost} PA
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{rule.description}</p>
                    </article>
                  ))}
                </section>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <nav aria-label="Agentes del comando" className="lib-strip-footer border-t-2 border-[var(--border-subtle)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]">
        <div ref={strip} className="scroll-strip relative flex gap-1.5 overflow-x-auto px-3 py-2">
          {faction.operatives.map((other, position) => (
            <button
              key={other.id}
              type="button"
              aria-label={other.name}
              aria-current={position === index ? "true" : undefined}
              onClick={() => {
                if (position !== index) go(position, position > index ? 1 : -1);
              }}
              className={`lib-thumb hud-press relative shrink-0 border-2 first:ml-auto last:mr-auto ${
                position === index ? "border-[var(--accent)]" : "border-[var(--border-subtle)]"
              }`}
            >
              <Figure src={isCleanMiniatureUrl(other.portraitUrl) ? other.portraitUrl : null} emblem={faction.iconSvg} />
            </button>
          ))}
        </div>
      </nav>
    </dialog>
  );
}
