import { Fragment, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  Images,
  ScrollText,
  Search,
  Shield,
  Swords,
  X,
} from "lucide-react";
import { FACTIONS } from "../data/factions";
import { StatIcon } from "./OperativeCard";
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
type DetailTab = "operatives" | "ploys" | "miniatures" | "glossary";

function isCleanMiniatureUrl(src: string | undefined | null): src is string {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.includes("/factions/") || trimmed.includes("reglas-breves")) {
    return false;
  }
  return (
    trimmed.startsWith("/operatives/") || trimmed.startsWith("/deathwatch/")
  );
}

function getCleanMiniatures(faction: FactionData): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const op of faction.operatives) {
    if (isCleanMiniatureUrl(op.portraitUrl) && !seen.has(op.portraitUrl)) {
      seen.add(op.portraitUrl);
      result.push(op.portraitUrl);
    }
  }

  for (const img of faction.heroImages) {
    if (isCleanMiniatureUrl(img) && !seen.has(img)) {
      seen.add(img);
      result.push(img);
    }
  }

  return result;
}

function getLeadMiniature(faction: FactionData): string | null {
  const opPortrait = faction.operatives
    .map((op) => op.portraitUrl)
    .find(isCleanMiniatureUrl);
  if (opPortrait) return opPortrait;
  const heroClean = faction.heroImages.find(isCleanMiniatureUrl);
  return heroClean ?? null;
}

function FactionEmblem({
  svg,
  name,
  size = "md",
}: {
  svg?: string;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const box =
    size === "lg"
      ? "h-20 w-20 p-3 border-[var(--border-subtle)] bg-[#141110]"
      : size === "sm"
        ? "h-8 w-8 p-1 border-[var(--border)] bg-[var(--bg)]"
        : "h-10 w-10 p-1.5 border-[var(--border)] bg-[var(--bg)]";

  const iconSize =
    size === "lg" ? "h-11 w-11" : size === "sm" ? "h-4 w-4" : "h-5 w-5";

  if (!svg) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded border text-[var(--accent-text)] ${box}`}
      >
        <Shield className={iconSize} />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded border text-[var(--accent-text)] [&>svg]:h-full [&>svg]:w-full ${box}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

function FactionGridCard({
  faction,
  onSelect,
}: {
  faction: FactionData;
  onSelect: () => void;
}) {
  const hero = getLeadMiniature(faction);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [hero]);

  const showHero = Boolean(hero) && !imgError;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="clip-corner group flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)] text-left transition-colors hover:border-[var(--accent)] focus:border-[var(--accent)]"
    >
      <div className="relative flex h-52 w-full items-center justify-center overflow-hidden border-b border-[var(--border-subtle)] bg-[#121519] p-2">
        {showHero && hero ? (
          <img
            src={hero}
            alt=""
            onError={() => setImgError(true)}
            onLoad={(e) => {
              if (e.currentTarget.naturalWidth === 0) {
                setImgError(true);
              }
            }}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <FactionEmblem svg={faction.iconSvg} name={faction.name} size="lg" />
        )}

        <span
          className={`absolute right-2.5 top-2.5 rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
            faction.hasFullDatasheets
              ? "border-[var(--life)]/50 bg-[#19321b]/95 text-[var(--life)]"
              : "border-[var(--border-subtle)] bg-[#070606]/90 text-[var(--dim)]"
          }`}
        >
          {faction.hasFullDatasheets ? "Hojas completas" : "Ficha táctica"}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex items-start gap-2.5">
          <FactionEmblem svg={faction.iconSvg} name={faction.name} size="sm" />
          <div className="min-w-0">
            <h2 className="font-sheet break-words text-lg font-black uppercase leading-tight tracking-wide text-[var(--text)]">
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
}

function LibraryOperativeSheet({
  operative,
  factionIconSvg,
  factionName,
}: {
  operative: OperativeTemplate;
  factionIconSvg?: string;
  factionName: string;
}) {
  const cleanPortrait = isCleanMiniatureUrl(operative.portraitUrl)
    ? operative.portraitUrl
    : null;
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [cleanPortrait]);

  const showPortrait = Boolean(cleanPortrait) && !imgError;
  const glossaryItems = Array.from(
    new Set(operative.weapons.flatMap((weapon) => weapon.rules)),
  ).flatMap((label) => {
    const match = lookupWeaponRule(label);
    return match ? [{ label, entry: match.entry }] : [];
  });

  return (
    <article className="clip-corner overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
      <header className="bg-[var(--accent)] px-3.5 py-2.5 text-[var(--on-accent)]">
        <h3 className="font-sheet text-xl font-black uppercase leading-tight tracking-wide">
          {operative.name}
        </h3>
        <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[var(--on-accent)]/90">
          {operative.role} · Peana {operative.baseMm} mm
        </p>
      </header>

      <div className="grid grid-cols-[42%_1fr] items-stretch border-b border-[var(--border)] sm:grid-cols-[176px_1fr]">
        <div className="relative flex aspect-[4/5] items-center justify-center self-start overflow-hidden border-r border-[var(--border-subtle)] bg-[#121519]">
          {showPortrait && cleanPortrait ? (
            <img
              src={cleanPortrait}
              alt=""
              onError={() => setImgError(true)}
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth === 0) {
                  setImgError(true);
                }
              }}
              className="absolute inset-0 h-full w-full object-contain"
            />
          ) : (
            <FactionEmblem svg={factionIconSvg} name={factionName} size="lg" />
          )}
        </div>

        <dl className="tabular-nums grid grid-cols-2 gap-2 p-3 text-center">
          <div className="flex flex-col justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-2">
            <dt className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
              <StatIcon kind="lpa" />
              <span>LPA</span>
            </dt>
            <dd className="font-sheet mt-0.5 text-2xl font-black text-[var(--amber)]">
              {operative.apl}
            </dd>
          </div>
          <div className="flex flex-col justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-2">
            <dt className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
              <StatIcon kind="mov" />
              <span>MOV.</span>
            </dt>
            <dd className="font-sheet mt-0.5 text-2xl font-black text-[var(--text)]">
              {operative.mov}&quot;
            </dd>
          </div>
          <div className="flex flex-col justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-2">
            <dt className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
              <StatIcon kind="salv" />
              <span>SALV.</span>
            </dt>
            <dd className="font-sheet mt-0.5 text-2xl font-black text-[var(--text)]">
              {operative.save}+
            </dd>
          </div>
          <div className="flex flex-col justify-center rounded border border-[var(--border-subtle)] bg-[var(--surface-2)] px-2 py-2">
            <dt className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
              <StatIcon kind="heridas" />
              <span>HERIDAS</span>
            </dt>
            <dd className="font-sheet mt-0.5 text-2xl font-black text-[var(--life)]">
              {operative.wounds}
            </dd>
          </div>
        </dl>
      </div>

      {operative.weapons.length > 0 ? (
        <div className="px-3 py-2.5 sm:px-4">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
                <th className="py-2 pr-2 font-bold">Arma</th>
                <th className="w-10 px-1 py-2 text-center font-bold">ATAQ.</th>
                <th className="w-11 px-1 py-2 text-center font-bold">IMP.</th>
                <th className="w-12 py-2 pl-1 text-center font-bold">Daño</th>
              </tr>
            </thead>
            <tbody>
              {operative.weapons.map((weapon) => (
                <Fragment key={weapon.id}>
                  <tr
                    className={
                      weapon.rules.length === 0
                        ? "border-b border-[var(--border-subtle)]"
                        : ""
                    }
                  >
                    <td className="py-2.5 pr-2 font-semibold text-[var(--text)]">
                      <span className="inline-flex items-start gap-1.5">
                        {weapon.kind === "ranged" ? (
                          <Crosshair className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
                        ) : (
                          <Swords className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                        )}
                        <span className="break-words leading-snug">
                          {weapon.name}
                        </span>
                      </span>
                    </td>
                    <td className="tabular-nums px-1 py-2.5 text-center font-bold text-[var(--text)]">
                      {weapon.atk}
                    </td>
                    <td className="tabular-nums px-1 py-2.5 text-center font-bold text-[var(--text)]">
                      {weapon.hit}+
                    </td>
                    <td className="tabular-nums py-2.5 pl-1 text-center font-bold text-[var(--accent-text)]">
                      {weapon.dmgNormal}/{weapon.dmgCrit}
                    </td>
                  </tr>
                  {weapon.rules.length > 0 ? (
                    <tr className="border-b border-[var(--border-subtle)]">
                      <td colSpan={4} className="pb-2.5 text-xs leading-snug text-[var(--dim)]">
                        <span className="font-bold uppercase tracking-wide text-[var(--accent-text)]">
                          Reglas:{" "}
                        </span>
                        {weapon.rules.join(", ")}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {glossaryItems.length > 0 ? (
        <details className="group mx-3 border-t border-dashed border-[var(--border)]">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
            <span className="font-sheet flex-1 text-sm font-bold uppercase tracking-wider text-[var(--accent-text)]">
              Qué significan sus reglas de armas
            </span>
            <span className="text-xs font-semibold text-[var(--dim)] group-open:hidden">
              Ver
            </span>
            <span className="hidden text-xs font-semibold text-[var(--dim)] group-open:inline">
              Ocultar
            </span>
          </summary>
          <dl className="space-y-1.5 pb-2.5 text-[13px] leading-snug">
            {glossaryItems.map(({ label, entry }) => (
              <div key={label} className="flex flex-wrap gap-x-2">
                <dt className="shrink-0 font-bold text-[var(--text)]">{label}:</dt>
                <dd className="min-w-0 flex-1 text-[var(--dim)]">
                  {entry.shortSummary}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ) : null}

      {operative.rules.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] p-3 sm:px-4">
          {operative.rules.map((rule) => (
            <div
              key={rule.name}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wide text-[var(--accent-text)]">
                  {rule.name}
                </span>
                {typeof rule.apCost === "number" ? (
                  <span className="tabular-nums shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--amber)]">
                    {rule.apCost} PA
                  </span>
                ) : null}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--dim)]">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function MiniatureGalleryTile({
  src,
  index,
  onOpen,
}: {
  src: string;
  index: number;
  onOpen: (src: string) => void;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (imgError) return null;

  return (
    <button
      type="button"
      onClick={() => onOpen(src)}
      className="group relative flex flex-col overflow-hidden rounded border border-[var(--border)] bg-[#0a0807] text-left hover:border-[var(--accent)] focus:border-[var(--accent)]"
    >
      <div className="flex h-60 w-full items-center justify-center p-3">
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setImgError(true)}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth === 0) {
              setImgError(true);
            }
          }}
          className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </div>
      <span className="w-full border-t border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
        Miniatura {index + 1}
      </span>
    </button>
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

  const [selectedFactionId, setSelectedFactionId] = useState<string | null>(
    initialFactionId,
  );
  const [detailTab, setDetailTab] = useState<DetailTab>("operatives");
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (initialFactionId) {
      setSelectedFactionId(initialFactionId);
      setDetailTab("operatives");
    }
  }, [initialFactionId]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (lightboxImage) {
        setLightboxImage(null);
        return;
      }
      if (onClose) {
        onClose();
        return;
      }
      if (selectedFactionId) {
        setSelectedFactionId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage, onClose, selectedFactionId]);

  const filteredFactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return factions.filter((f) => {
      if (allegiance !== "Todas" && f.allegiance !== allegiance) return false;
      if (onlyFull && !f.hasFullDatasheets) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.allegiance.toLowerCase().includes(q)
      );
    });
  }, [factions, search, allegiance, onlyFull]);

  const selectedFaction = useMemo(
    () => factions.find((f) => f.id === selectedFactionId) ?? null,
    [factions, selectedFactionId],
  );

  const cleanMiniatures = useMemo(
    () => (selectedFaction ? getCleanMiniatures(selectedFaction) : []),
    [selectedFaction],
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
            item.officialRule.toLowerCase().includes(q),
        )
      : all;

    return filtered.sort((a, b) => {
      const aUsed = factionUsedRuleKeys.has(a.key) ? 0 : 1;
      const bUsed = factionUsedRuleKeys.has(b.key) ? 0 : 1;
      if (aUsed !== bUsed) return aUsed - bUsed;
      return a.name.localeCompare(b.name, "es");
    });
  }, [glossaryQuery, factionUsedRuleKeys]);

  if (selectedFaction) {
    const strategyPloys = selectedFaction.ploys.filter(
      (p) => p.kind === "strategy",
    );
    const firefightPloys = selectedFaction.ploys.filter(
      (p) => p.kind === "firefight",
    );

    return (
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 py-4 sm:px-6">
        <header className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-[var(--border)] pb-3">
          <div className="contents">
            <button
              type="button"
              onClick={() => {
                setSelectedFactionId(null);
              }}
              className="inline-flex min-h-[44px] items-center justify-self-start gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Facciones</span>
            </button>

            <div className="col-span-2 row-start-2 flex min-w-0 items-center gap-2.5">
            <FactionEmblem
              svg={selectedFaction.iconSvg}
              name={selectedFaction.name}
            />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-sheet break-words text-xl font-black uppercase leading-tight tracking-wide text-[var(--text)] sm:text-2xl">
                  {selectedFaction.name}
                </h1>
                <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-bold uppercase text-[var(--dim)]">
                  {selectedFaction.allegiance}
                </span>
              </div>
              <p className="text-xs text-[var(--dim)]">
                Comando de {selectedFaction.teamSize} agentes
              </p>
            </div>
            </div>
          </div>

          <div className="col-start-2 row-start-1 flex items-center gap-2">
            {onSelectFaction ? (
              <button
                type="button"
                onClick={() => onSelectFaction(selectedFaction.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-[var(--accent)] px-4 text-xs font-black uppercase tracking-wider text-[var(--on-accent)]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Elegir Facción</span>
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
          aria-label="Secciones de facción"
          className="grid grid-cols-2 gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] p-1.5 sm:grid-cols-4"
        >
          {(
            [
              {
                id: "operatives",
                label: `Agentes (${selectedFaction.operatives.length})`,
                icon: Shield,
              },
              {
                id: "ploys",
                label: "Ardides y Reglas",
                icon: ScrollText,
              },
              {
                id: "miniatures",
                label: `Miniaturas (${cleanMiniatures.length})`,
                icon: Images,
              },
              {
                id: "glossary",
                label: "Glosario",
                icon: BookOpen,
              },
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
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded px-2 text-xs font-black uppercase tracking-wider transition-colors ${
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

        {detailTab === "operatives" ? (
          selectedFaction.operatives.length > 0 ? (
            <div className="flex flex-col gap-3.5">
              {selectedFaction.operatives.map((op) => (
                <LibraryOperativeSheet
                  key={op.id}
                  operative={op}
                  factionIconSvg={selectedFaction.iconSvg}
                  factionName={selectedFaction.name}
                />
              ))}
            </div>
          ) : (
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
              Esta facción cuenta con ficha táctica resumida. Consulta las
              pestañas de Ardides y Miniaturas.
            </div>
          )
        ) : null}

        {detailTab === "ploys" ? (
          <div className="flex flex-col gap-4">
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--accent-text)]">
                Reglas de Facción
              </h2>
              {selectedFaction.factionRules.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                  {selectedFaction.factionRules.map((rule) => (
                    <article
                      key={rule.name}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] p-3"
                    >
                      <h3 className="text-sm font-bold uppercase text-[var(--text)]">
                        {rule.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                        {rule.description}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--dim)]">
                  Sin reglas especiales registradas.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--amber)]">
                  Ardides Estratégicos
                </h2>
                {strategyPloys.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {strategyPloys.map((ploy) => (
                      <article
                        key={ploy.id}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold uppercase text-[var(--text)]">
                            {ploy.name}
                          </h3>
                          <span className="tabular-nums shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-black text-[var(--amber)]">
                            {ploy.cpCost} PM
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--dim)]">
                    Sin ardides estratégicos registrados.
                  </p>
                )}
              </div>

              <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-4">
                <h2 className="font-sheet mb-3 text-lg font-black uppercase tracking-wider text-[var(--danger-text)]">
                  Ardides de Tiroteo
                </h2>
                {firefightPloys.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {firefightPloys.map((ploy) => (
                      <article
                        key={ploy.id}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold uppercase text-[var(--text)]">
                            {ploy.name}
                          </h3>
                          <span className="tabular-nums shrink-0 rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-black text-[var(--amber)]">
                            {ploy.cpCost} PM
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                          {ploy.description}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--dim)]">
                    Sin ardides de tiroteo registrados.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {detailTab === "miniatures" ? (
          cleanMiniatures.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cleanMiniatures.map((src, idx) => (
                <MiniatureGalleryTile
                  key={`${src}-${idx}`}
                  src={src}
                  index={idx}
                  onOpen={setLightboxImage}
                />
              ))}
            </div>
          ) : (
            <div className="rounded border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--dim)]">
              Sin recortes de miniaturas cargados para esta facción.
            </div>
          )
        ) : null}

        {detailTab === "glossary" ? (
          <div className="flex flex-col gap-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
              <input
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Buscar regla..."
                className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--text)] focus:border-[var(--accent)]"
              />
            </label>

            <div className="flex flex-col gap-2">
              {glossaryEntries.map((item) => {
                const usedByFaction = factionUsedRuleKeys.has(item.key);
                return (
                  <details
                    key={item.key}
                    className="group rounded border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--text)]">
                          {item.name}
                        </span>
                        <span className="rounded bg-[var(--bg)] px-2 py-0.5 text-xs text-[var(--dim)]">
                          {item.patternHint}
                        </span>
                        {usedByFaction ? (
                          <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold uppercase text-[var(--on-accent)]">
                            En esta facción
                          </span>
                        ) : null}
                      </div>
                      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--dim)] transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-[var(--border)] px-4 py-3 text-xs leading-relaxed">
                      <p className="font-semibold text-[var(--amber)]">
                        {item.shortSummary}
                      </p>
                      <p className="mt-1.5 text-[var(--dim)]">
                        {item.officialRule}
                      </p>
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
            aria-label="Vista ampliada de miniatura"
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#070606]/90 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90dvh] max-w-3xl overflow-hidden rounded border border-[var(--border)] bg-[#0a0807] p-2"
            >
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Cerrar imagen ampliada"
                className="absolute right-2 top-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[#070606]/90 text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
              <img
                src={lightboxImage}
                alt=""
                onError={() => setLightboxImage(null)}
                className="max-h-[84dvh] w-auto object-contain"
              />
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div>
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
            placeholder="Buscar facción..."
            className="min-h-[44px] w-full rounded border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-9 pr-3 text-sm text-[var(--text)] focus:border-[var(--accent)]"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filtrar por bando"
            className="flex flex-wrap gap-1.5"
          >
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
          {filteredFactions.map((faction) => (
            <FactionGridCard
              key={faction.id}
              faction={faction}
              onSelect={() => {
                setSelectedFactionId(faction.id);
                setDetailTab("operatives");
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
