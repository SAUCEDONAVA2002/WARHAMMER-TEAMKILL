import { useMemo, useState } from "react";
import { lookupWeaponRule, WEAPON_RULE_GLOSSARY } from "../../data/glossary";
import type { FactionData } from "../../types/game";
import { HudButton } from "../hud";
import { weaponEntry } from "./ruleEntries";
import { RuleRow } from "./RuleRow";
import { SearchHeader } from "./SearchHeader";
import { matchesAll, queryTokens } from "./text";

export function GlossaryTab({ faction }: { faction: FactionData }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openRules, setOpenRules] = useState<Record<string, boolean>>({});

  const used = useMemo(
    () =>
      new Set(
        faction.operatives
          .flatMap((op) => op.weapons.flatMap((weapon) => weapon.rules))
          .flatMap((label) => {
            const match = lookupWeaponRule(label);
            return match ? [match.entry.key] : [];
          }),
      ),
    [faction],
  );

  const sorted = useMemo(
    () =>
      Object.values(WEAPON_RULE_GLOSSARY).sort(
        (a, b) => Number(used.has(b.key)) - Number(used.has(a.key)) || a.name.localeCompare(b.name, "es"),
      ),
    [used],
  );

  const tokens = queryTokens(query);
  const shown = tokens.length
    ? sorted.filter((rule) => matchesAll(`${rule.name} ${rule.patternHint} ${rule.shortSummary} ${rule.officialRule}`, tokens))
    : sorted;

  return (
    <div className="flex flex-col gap-2.5">
      <SearchHeader
        open={searchOpen}
        query={query}
        onOpen={() => setSearchOpen(true)}
        onClose={() => {
          setSearchOpen(false);
          setQuery("");
        }}
        onQuery={(value) => {
          setQuery(value);
          setOpenRules({});
        }}
        label="Buscar en el glosario"
        placeholder="letal, ráfaga, pesada"
      >
        <p className="text-sm text-[var(--dim)]">
          Reglas de armas: <strong className="text-[var(--text)]">{used.size}</strong> en este comando
        </p>
      </SearchHeader>

      {shown.length === 0 ? (
        <div className="hud-panel p-4 text-center">
          <p className="font-sheet text-lg font-bold uppercase">Sin reglas para «{query.trim()}»</p>
          <HudButton className="mt-3" onClick={() => setQuery("")}>
            Borrar búsqueda
          </HudButton>
        </div>
      ) : (
        <ul className="grid items-start gap-1.5 @min-[44rem]:grid-cols-2">
          {shown.map((rule) => {
            const entry = weaponEntry(rule);
            const open = openRules[entry.id] ?? (tokens.length > 0 && shown.length === 1);
            return (
              <li key={rule.key} className="min-w-0">
                <RuleRow
                  entry={entry}
                  tokens={tokens}
                  flag={used.has(rule.key) ? "En esta facción" : undefined}
                  open={open}
                  onToggle={() => setOpenRules((current) => ({ ...current, [entry.id]: !open }))}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
