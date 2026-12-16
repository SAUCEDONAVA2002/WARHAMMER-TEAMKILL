import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  Images,
  Search,
  Shield,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import { FACTIONS } from "../data/factions";
import { WEAPON_RULE_GLOSSARY, lookupWeaponRule } from "../data/glossary";
import type { FactionData, OperativeTemplate } from "../types/game";

export interface FactionLibraryProps {
  factions?: FactionData[];
  initialFactionId?: string | null;
  title?: string;
  onClose?: () => void;
  onSelectFaction?: (factionId: string) => void;
}

type AllegianceFilter = "Todas" | "Imperium" | "Caos" | "Xenos";
type DetailTab = "operatives" | "gallery" | "ploys" | "glossary";

function FactionEmblem({ svg, name, size = "md" }: { svg?: string; name: string; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8 p-1" : "h-10 w-10 p-1.5";
  if (!svg) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--accent-text)] ${box}`}
      >
        <Shield className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full ${box}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

function OperativeCard({
  operative,
  activeRuleKey,
  onToggleRule,
}: {
  operative: OperativeTemplate;
  activeRuleKey: string | null;
  onToggleRule: (ruleLabel: string) => void;
}) {
  return (
    <article className="clip-corner border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-3">
          {operative.portraitUrl ? (
            <img
              src={operative.portraitUrl}
              alt={operative.name}
              loading="lazy"
              className="h-14 w-14 shrink-0 rounded border border-[var(--border)] bg-[var(--bg)] object-cover object-top"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]">
              <Shield className="h-6 w-6" />
            </div>
          )}
          <div>
            <h3 className="font-sheet text-lg font-black uppercase tracking-wide text-[var(--text)]">
              {operative.name}
            </h3>
            <p className="text-xs text-[var(--dim)]">
              {operative.role} · Peana {operative.baseMm}mm
            </p>
          </div>
        </div>

        <dl className="tabular-nums grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
            <dt className="text-[10px] font-bold uppercase text-[var(--dim)]">LPA</dt>
            <dd className="text-sm font-black text-[var(--amber)]">{operative.apl}</dd>
          </div>
          <div className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
            <dt className="text-[10px] font-bold uppercase text-[var(--dim)]">MOV</dt>
            <dd className="text-sm font-black text-[var(--text)]">{operative.mov}&quot;</dd>
          </div>
          <div className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
            <dt className="text-[10px] font-bold uppercase text-[var(--dim)]">SALV</dt>
            <dd className="text-sm font-black text-[var(--text)]">{operative.save}+</dd>
          </div>
          <div className="rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
            <dt className="text-[10px] font-bold uppercase text-[var(--dim)]">H</dt>
            <dd className="text-sm font-black text-[var(--life)]">{operative.wounds}</dd>
          </div>
        </dl>
      </div>

      {operative.weapons.length > 0 ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--dim)]">
                <th className="py-2 pr-2 font-bold">Arma</th>
                <th className="px-2 py-2 text-center font-bold">ATK</th>
                <th className="px-2 py-2 text-center font-bold">IMP</th>
                <th className="px-2 py-2 text-center font-bold">DN</th>
                <th className="py-2 pl-2 font-bold">Reglas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/50">
              {operative.weapons.map((weapon) => (
                <tr key={weapon.id}>
                  <td className="py-2.5 pr-2 font-semibold text-[var(--text)]">
                    <span className="inline-flex items-center gap-1.5">
                      {weapon.kind === "ranged" ? (
                        <Crosshair className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
                      ) : (
                        <Swords className="h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                      )}
                      <span>{weapon.name}</span>
                    </span>
                  </td>
                  <td className="tabular-nums px-2 py-2.5 text-center font-bold text-[var(--text)]">
                    {weapon.atk}
                  </td>
                  <td className="tabular-nums px-2 py-2.5 text-center font-bold text-[var(--text)]">
                    {weapon.hit}+
                  </td>
                  <td className="tabular-nums px-2 py-2.5 text-center font-bold text-[var(--accent-text)]">
                    {weapon.dmgNormal}/{weapon.dmgCrit}
                  </td>
                  <td className="py-2.5 pl-2">
                    {weapon.rules.length === 0 ? (
                      <span className="text-[var(--dim)]">-</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {weapon.rules.map((rule) => {
                          const match = lookupWeaponRule(rule);
                          const isSelected = activeRuleKey === rule;
                          if (!match) {
                            return (
                              <span
                                key={rule}
                                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--dim)]"
                              >
                                {rule}
                              </span>
                            );
                          }
                          return (
                            <button
                              key={rule}
                              type="button"
                              onClick={() => onToggleRule(rule)}
                              className={`min-h-[32px] rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                                isSelected
                                  ? "border-[var(--amber)] bg-[var(--surface-2)] text-[var(--amber)]"
                                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)]"
                              }`}
                            >
                              {rule}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {operative.rules.length > 0 ? (
        <div className="mt-3 flex flex-col gap-2 border-t border-[var(--border)] pt-3">
          {operative.rules.map((rule) => (
            <div key={rule.name} className="rounded bg-[var(--bg)] p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wide text-[var(--accent-text)]">
                  {rule.name}
                </span>
                {typeof rule.apCost === "number" ? (
                  <span className="tabular-nums rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--amber)]">
                    {rule.apCost} PA
                  </span>
                ) : null}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--dim)]">{rule.description}</p>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function FactionLibrary({
  factions = FACTIONS,
  initialFactionId = null,
  title = "Biblioteca de Facciones",
  onClose,
  onSelectFaction,
}: FactionLibraryProps) {
  const [search, setSearch] = useState("");
  const [allegiance, setAllegiance] = useState<AllegianceFilter>("Todas");
  const [onlyFull, setOnlyFull] = useState(false);

  const [selectedFactionId, setSelectedFactionId] = useState<string | null>(initialFactionId);
  const [detailTab, setDetailTab] = useState<DetailTab>("operatives");
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const [activeRuleHint, setActiveRuleHint] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (initialFactionId) {
      setSelectedFactionId(initialFactionId);
      setDetailTab("operatives");
    }
  }, [initialFactionId]);

  const filteredFactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return factions.filter((f) => {
      if (allegiance !== "Todas" && f.allegiance !== allegiance) return false;
      if (onlyFull && !f.hasFullDatasheets) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.englishName.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q)
      );
    });
  }, [factions, search, allegiance, onlyFull]);

  const selectedFaction = useMemo(
    () => factions.find((f) => f.id === selectedFactionId) ?? null,
    [factions, selectedFactionId]
  );

  const factionUsedRuleKeys = useMemo(() => {
    if (!selectedFaction) return new Set<string>();
    const keys = new Set<string>();
    for (const op of selectedFaction.operatives) {
      for (const w of op.weapons) {
        for (const r of w.rules) {
          const found = lookupWeaponRule(r);
          if (found) keys.add(found.entry.key);
        }
      }
    }
    return keys;
  }, [selectedFaction]);

  const glossaryEntries = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    const all = Object.values(WEAPON_RULE_GLOSSARY);
    const filtered = q
      ? all.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.shortSummary.toLowerCase().includes(q) ||
            item.officialRule.toLowerCase().includes(q)
        )
      : all;

    return filtered.sort((a, b) => {
      const aUsed = factionUsedRuleKeys.has(a.key) ? 0 : 1;
      const bUsed = factionUsedRuleKeys.has(b.key) ? 0 : 1;
      if (aUsed !== bUsed) return aUsed - bUsed;
      return a.name.localeCompare(b.name, "es");
    });
  }, [glossaryQuery, factionUsedRuleKeys]);

  const activeRuleMatch = activeRuleHint ? lookupWeaponRule(activeRuleHint) : null;

  if (selectedFaction) {
    const strategyPloys = selectedFaction.ploys.filter((p) => p.kind === "strategy");
    const firefightPloys = selectedFaction.ploys.filter((p) => p.kind === "firefight");

    return (
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedFactionId(null);
                setActiveRuleHint(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Facciones</span>
            </button>

            <FactionEmblem svg={selectedFaction.iconSvg} name={selectedFaction.name} />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-sheet truncate text-xl font-black uppercase tracking-wide text-[var(--text)] sm:text-2xl">
                  {selectedFaction.name}
                </h1>
                <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-bold uppercase text-[var(--dim)]">
                  {selectedFaction.allegiance}
                </span>
              </div>
              <p className="text-xs text-[var(--dim)]">
                {selectedFaction.englishName} · Escuadra de {selectedFaction.teamSize} agentes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSelectFaction ? (
              <button
                type="button"
                onClick={() => onSelectFaction(selectedFaction.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--accent)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Elegir Faccion</span>
              </button>
            ) : null}
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar biblioteca"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]"
              >
                <X className="h-5 w-5" />
              </button>
            ) : null}
          </div>
        </header>

        <p className="rounded border border-[var(--border)] bg-[var(--surface)] p-3.5 text-sm leading-relaxed text-[var(--dim)]">
          {selectedFaction.summary}
        </p>

        <div
          role="tablist"
          aria-label="Secciones de faccion"
          className="grid grid-cols-2 gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] p-1.5 sm:grid-cols-4"
        >
          {(
            [
              { id: "operatives", label: `Agentes (${selectedFaction.operatives.length})`, icon: Shield },
              { id: "gallery", label: `Galeria (${selectedFaction.heroImages.length})`, icon: Images },
              { id: "ploys", label: "Ardides y Reglas", icon: Sparkles },
              { id: "glossary", label: "Glosario Armas", icon: BookOpen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = detailTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDetailTab(tab.id)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded px-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeRuleMatch && detailTab === "operatives" ? (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded border border-[var(--amber)] bg-[#221a0f] p-3.5 text-xs"
          >
            <div>
              <p className="font-bold uppercase tracking-wider text-[var(--amber)]">
                {activeRuleMatch.label} ({activeRuleMatch.entry.patternHint})
              </p>
              <p className="mt-1 leading-relaxed text-[var(--text)]">
                {activeRuleMatch.entry.officialRule}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRuleHint(null)}
              aria-label="Cerrar detalle de regla"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {detailTab === "operatives" ? (
          selectedFaction.operatives.length > 0 ? (
            <div className="flex flex-col gap-3">
              {selectedFaction.operatives.map((op) => (
                <OperativeCard
                  key={op.id}
                  operative={op}
                  activeRuleKey={activeRuleHint}
                  onToggleRule={(rule) =>
                    setActiveRuleHint((prev) => (prev === rule ? null : rule))
                  }
                />
              ))}
            </div>
          ) : (
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
              Esta faccion cuenta con ficha tactica resumida. Consulta la pestana de Ardides y
              Galeria para su referencia visual.
            </div>
          )
        ) : null}

        {detailTab === "gallery" ? (
          selectedFaction.heroImages.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {selectedFaction.heroImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxImage(src)}
                  className="group relative overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)] text-left focus:border-[var(--accent)]"
                >
                  <img
                    src={src}
                    alt={`${selectedFaction.name} referencia ${idx + 1}`}
                    loading="lazy"
                    className="h-64 w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-2 right-2 rounded bg-[#070606]/85 px-2 py-1 text-[11px] font-bold uppercase text-[var(--text)]">
                    Lamina {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
              Sin laminas de galeria cargadas para esta faccion.
            </div>
          )
        ) : null}

        {detailTab === "ploys" ? (
          <div className="flex flex-col gap-4">
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--accent-text)]">
                Reglas de Faccion
              </h2>
              {selectedFaction.factionRules.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {selectedFaction.factionRules.map((rule) => (
                    <article key={rule.name} className="rounded bg-[var(--bg)] p-3">
                      <h3 className="text-sm font-bold uppercase text-[var(--text)]">{rule.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                        {rule.description}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--dim)]">Sin reglas especiales registradas.</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--amber)]">
                  Ardides Estrategicos
                </h2>
                {strategyPloys.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {strategyPloys.map((ploy) => (
                      <article key={ploy.id} className="rounded bg-[var(--bg)] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold uppercase text-[var(--text)]">
                            {ploy.name}
                          </h3>
                          <span className="tabular-nums rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-black text-[var(--amber)]">
                            {ploy.cpCost} PC
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--dim)]">Sin ardides estrategicos registrados.</p>
                )}
              </div>

              <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--danger-text)]">
                  Ardides de Tiroteo
                </h2>
                {firefightPloys.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {firefightPloys.map((ploy) => (
                      <article key={ploy.id} className="rounded bg-[var(--bg)] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold uppercase text-[var(--text)]">
                            {ploy.name}
                          </h3>
                          <span className="tabular-nums rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-black text-[var(--amber)]">
                            {ploy.cpCost} PC
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--dim)]">Sin ardides de tiroteo registrados.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {detailTab === "glossary" ? (
          <div className="flex flex-col gap-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Filtrar regla de arma (ej. Letal, Penetracion, Calor)..."
                className="w-full rounded border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-2">
              {glossaryEntries.map((item) => {
                const usedByFaction = factionUsedRuleKeys.has(item.key);
                return (
                  <details
                    key={item.key}
                    open={usedByFaction}
                    className="group rounded border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--text)]">{item.name}</span>
                        <span className="rounded bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--dim)]">
                          {item.patternHint}
                        </span>
                        {usedByFaction ? (
                          <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--on-accent)]">
                            En esta faccion
                          </span>
                        ) : null}
                      </div>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-[var(--border)] px-4 py-3 text-xs leading-relaxed">
                      <p className="font-semibold text-[var(--amber)]">{item.shortSummary}</p>
                      <p className="mt-1.5 text-[var(--dim)]">{item.officialRule}</p>
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        ) : null}

        {lightboxImage ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vista ampliada de lamina"
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#070606]/90 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90dvh] max-w-3xl overflow-hidden rounded border border-[var(--border)] bg-[var(--surface)]"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Cerrar imagen ampliada"
                className="absolute right-2 top-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded bg-[#070606]/85 text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={lightboxImage}
                alt={selectedFaction.name}
                className="max-h-[88dvh] w-auto object-contain"
              />
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent-text)]">
            Codex Kill Team
          </p>
          <h1 className="font-sheet text-2xl font-black uppercase tracking-wide text-[var(--text)] sm:text-3xl">
            {title} ({filteredFactions.length}/{factions.length})
          </h1>
        </div>

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar biblioteca"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
          >
            <X className="h-4 w-4" />
            <span>Cerrar</span>
          </button>
        ) : null}
      </header>

      <div className="flex flex-col gap-3 rounded border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar faccion por nombre (ej. Komandos, Angeles de la Muerte, Corsarios)..."
            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-9 pr-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Filtrar por bando" className="flex flex-wrap gap-1.5">
            {(["Todas", "Imperium", "Caos", "Xenos"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={allegiance === item}
                onClick={() => setAllegiance(item)}
                className={`min-h-[44px] rounded border px-3.5 text-xs font-black uppercase tracking-wider ${
                  allegiance === item
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)] hover:text-[var(--text)]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold uppercase tracking-wider text-[var(--text)]">
            <input
              type="checkbox"
              checked={onlyFull}
              onChange={(e) => setOnlyFull(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Con hojas completas</span>
          </label>
        </div>
      </div>

      {filteredFactions.length === 0 ? (
        <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--dim)]">
          No hay facciones que coincidan con el filtro actual.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFactions.map((faction) => {
            const hero = faction.heroImages[0];
            return (
              <button
                key={faction.id}
                type="button"
                onClick={() => {
                  setSelectedFactionId(faction.id);
                  setDetailTab("operatives");
                }}
                className="clip-corner group flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)] text-left transition-colors hover:border-[var(--accent)] focus:border-[var(--accent)] focus:outline-none"
              >
                <div className="relative h-48 w-full overflow-hidden bg-[var(--bg)]">
                  {hero ? (
                    <img
                      src={hero}
                      alt={faction.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--dim)]">
                      <Shield className="h-10 w-10 opacity-40" />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#141110] to-transparent"
                  />
                  <span
                    className={`absolute right-2.5 top-2.5 rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                      faction.hasFullDatasheets
                        ? "bg-[#19321b]/95 text-[var(--life)]"
                        : "bg-[#070606]/90 text-[var(--dim)]"
                    }`}
                  >
                    {faction.hasFullDatasheets ? "Hojas completas" : "Resumen"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="flex items-start gap-2.5">
                    <FactionEmblem svg={faction.iconSvg} name={faction.name} size="sm" />
                    <div className="min-w-0">
                      <h2 className="font-sheet truncate text-lg font-black uppercase tracking-wide text-[var(--text)]">
                        {faction.name}
                      </h2>
                      <p className="text-xs text-[var(--dim)]">
                        {faction.allegiance} · {faction.teamSize} agentes
                      </p>
                    </div>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--dim)]">
                    {faction.summary}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
