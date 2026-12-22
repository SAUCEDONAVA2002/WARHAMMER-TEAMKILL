import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Crosshair, Flag, Footprints, Shield } from "lucide-react";
import { HudButton, OrderIcon } from "./hud";
import { ChipStrip, type ChipOption } from "./library/ChipStrip";
import { Disclosure } from "./library/Disclosure";
import { RULE_ENTRIES, searchableText, TOPICS, type RuleEntry, type TopicId } from "./library/ruleEntries";
import { RuleRow } from "./library/RuleRow";
import { SearchHeader } from "./library/SearchHeader";
import { matchesAll, queryTokens } from "./library/text";
import "../styles/library.css";

type TopicFilter = "todas" | TopicId;

const TOPIC_ICON: Record<TopicId, ReactNode> = {
  turno: <Flag aria-hidden="true" className="h-5 w-5" />,
  ordenes: <OrderIcon order="engage" className="h-6 w-6" />,
  acciones: <Footprints aria-hidden="true" className="h-5 w-5" />,
  armas: <Crosshair aria-hidden="true" className="h-5 w-5" />,
  estado: <Shield aria-hidden="true" className="h-5 w-5" />,
};

const SUGGESTIONS = ["letal", "herido", "cargar"];

export function QuickRulesPanel() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TopicFilter>("todas");
  const [openTopics, setOpenTopics] = useState<Partial<Record<TopicId, boolean>>>({});
  const [openRules, setOpenRules] = useState<Record<string, boolean>>({});

  const tokens = useMemo(() => queryTokens(query), [query]);
  const searching = tokens.length > 0;
  const found = useMemo(
    () => (tokens.length ? RULE_ENTRIES.filter((entry) => matchesAll(searchableText(entry), tokens)) : RULE_ENTRIES),
    [tokens],
  );

  const chips = useMemo<ChipOption<TopicFilter>[]>(
    () => [
      { id: "todas", label: "Todas", count: found.length },
      ...TOPICS.map((topic) => ({
        id: topic.id,
        label: topic.chip,
        count: found.filter((entry) => entry.topic === topic.id).length,
      })),
    ],
    [found],
  );

  const shown = filter === "todas" ? found : found.filter((entry) => entry.topic === filter);
  const groups = TOPICS.map((topic) => ({ ...topic, entries: shown.filter((entry) => entry.topic === topic.id) }))
    .filter((group) => group.entries.length > 0);

  const rows = (entries: RuleEntry[], animate: boolean) => (
    <ul className="grid items-start gap-1.5 @min-[44rem]:grid-cols-2">
      {entries.map((entry, index) => {
        const open = openRules[entry.id] ?? (searching && shown.length === 1);
        return (
          <li key={entry.id} className={`min-w-0 ${animate ? "fx-rise" : ""}`} style={{ "--i": index } as CSSProperties}>
            <RuleRow
              entry={entry}
              tokens={tokens}
              open={open}
              onToggle={() => setOpenRules((current) => ({ ...current, [entry.id]: !open }))}
            />
          </li>
        );
      })}
    </ul>
  );

  const heading = (group: (typeof groups)[number]) => (
    <h4 className="mb-1.5 flex items-center gap-2 text-xl font-bold uppercase leading-tight">
      <span className="text-[var(--accent-text)]">{TOPIC_ICON[group.id]}</span>
      {group.title}
      <span className="text-base tabular-nums text-[var(--accent-text)]">{group.entries.length}</span>
    </h4>
  );

  return (
    <div className="@container flex min-w-0 flex-col gap-2.5">
      <SearchHeader
        open={searchOpen}
        query={query}
        onOpen={() => {
          setSearchOpen(true);
          setFilter("todas");
        }}
        onClose={() => {
          setSearchOpen(false);
          setQuery("");
        }}
        onQuery={(value) => {
          setQuery(value);
          setOpenRules({});
        }}
        label="Buscar regla"
        placeholder="letal, herido, cargar"
      >
        <h3 className="text-2xl font-bold uppercase leading-tight">Reglas en español</h3>
      </SearchHeader>

      <ChipStrip label="Temas de reglas" options={chips} value={filter} onChange={setFilter} />

      <p role="status" className={searching ? "text-[13px] text-[var(--dim)]" : "sr-only"}>
        {searching ? `${shown.length} ${shown.length === 1 ? "resultado" : "resultados"} para «${query.trim()}»` : ""}
      </p>

      {shown.length === 0 ? (
        <div className="hud-panel fx-fade p-4 text-center">
          <p className="font-sheet text-xl font-bold uppercase">Sin reglas para «{query.trim()}»</p>
          <p className="mt-1 text-sm text-[var(--dim)]">Revisa la palabra o prueba una de estas.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((word) => (
              <HudButton
                key={word}
                onClick={() => {
                  setSearchOpen(true);
                  setFilter("todas");
                  setQuery(word);
                }}
              >
                {word}
              </HudButton>
            ))}
          </div>
        </div>
      ) : searching ? (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.id}>
              {heading(group)}
              {rows(group.entries, false)}
            </section>
          ))}
        </div>
      ) : filter === "todas" ? (
        <ul className="grid gap-2">
          {groups.map((group, index) => {
            const open = openTopics[group.id] ?? false;
            return (
              <li key={group.id} className="fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
                <Disclosure
                  sign="chevron"
                  open={open}
                  onToggle={() => setOpenTopics((current) => ({ ...current, [group.id]: !open }))}
                  header={
                    <>
                      <span className="hud-octagon flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--accent-text)]">
                        {TOPIC_ICON[group.id]}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="font-sheet text-lg font-bold uppercase leading-tight">{group.title}</span>
                        <span className="text-[13px] leading-snug text-[var(--dim)]">{group.hint}</span>
                      </span>
                      <span className="font-sheet shrink-0 text-2xl font-bold tabular-nums text-[var(--accent-text)]">
                        {group.entries.length}
                      </span>
                    </>
                  }
                >
                  <div className="px-1.5 pb-1.5">{rows(group.entries, false)}</div>
                </Disclosure>
              </li>
            );
          })}
        </ul>
      ) : (
        groups.map((group) => (
          <section key={group.id}>
            {heading(group)}
            {rows(group.entries, true)}
          </section>
        ))
      )}
    </div>
  );
}
