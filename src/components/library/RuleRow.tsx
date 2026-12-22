import { OrderIcon } from "../hud";
import { Disclosure } from "./Disclosure";
import { CP_ROWS, ORDER_ROWS, type RuleBody, type RuleEntry } from "./ruleEntries";
import { Highlight, matchesAll, snippet } from "./text";

function Body({ body, tokens }: { body: RuleBody; tokens: string[] }) {
  const mark = (text: string) => <Highlight text={text} tokens={tokens} />;

  switch (body.kind) {
    case "weapon":
      return <p>{mark(body.text)}</p>;
    case "action":
      return (
        <>
          <p>{mark(body.summary)}</p>
          <ul className="mt-2 space-y-1.5">
            {body.restrictions.map((restriction) => (
              <li key={restriction} className="flex gap-2 text-[var(--dim)]">
                <span aria-hidden="true" className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--danger-text)]" />
                <span className="min-w-0">{mark(restriction)}</span>
              </li>
            ))}
          </ul>
        </>
      );
    case "blocks":
      return (
        <div className="space-y-3">
          {body.blocks.map((block, index) => (
            <div key={index} className="space-y-1.5">
              {block.heading ? (
                <p className="font-sheet text-base font-bold uppercase text-[var(--accent-text)]">{mark(block.heading)}</p>
              ) : null}
              {block.paragraphs.map((paragraph) => (
                <p key={paragraph}>{mark(paragraph)}</p>
              ))}
              {block.bullets ? (
                <ul className="space-y-1.5">
                  {block.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-2">
                      <span aria-hidden="true" className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--accent)]" />
                      <span className="min-w-0">{mark(bullet)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      );
    case "orders":
      return (
        <table className="w-full border-collapse text-left text-[13px] leading-snug">
          <thead>
            <tr className="border-b-2 border-[var(--border)]">
              <th scope="col" className="py-1.5 pr-2 text-xs font-bold uppercase text-[var(--dim)]">Regla</th>
              <th scope="col" className="px-1.5 py-1.5 font-bold text-[var(--accent-text)]">
                <span className="flex items-center gap-1"><OrderIcon order="engage" className="h-4 w-4" />En guardia</span>
              </th>
              <th scope="col" className="py-1.5 pl-1.5 font-bold text-[var(--conceal)]">
                <span className="flex items-center gap-1"><OrderIcon order="conceal" className="h-4 w-4" />Oculto</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {ORDER_ROWS.map((row) => (
              <tr key={row.aspect} className="border-b border-[var(--border-subtle)] align-top">
                <th scope="row" className="py-2 pr-2 font-bold">{mark(row.aspect)}</th>
                <td className="px-1.5 py-2">{mark(row.engage)}</td>
                <td className="py-2 pl-1.5">{mark(row.conceal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "cp":
      return (
        <dl>
          {CP_ROWS.map((row) => (
            <div key={row.phase} className="border-b border-[var(--border-subtle)] py-2 last:border-b-0">
              <dt className="text-xs font-bold uppercase text-[var(--amber)]">{mark(row.phase)}</dt>
              <dd className="mt-0.5">{mark(row.amount)}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

interface RuleRowProps {
  entry: RuleEntry;
  open: boolean;
  onToggle: () => void;
  tokens?: string[];
  flag?: string;
}

export function RuleRow({ entry, open, onToggle, tokens = [], flag }: RuleRowProps) {
  const visible = `${entry.title} ${entry.summary ?? ""}`;
  const found = tokens.length > 0 && !matchesAll(visible, tokens) ? snippet(entry.lines, tokens) : null;

  return (
    <Disclosure
      open={open}
      onToggle={onToggle}
      header={
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-base font-bold leading-snug">
              <Highlight text={entry.title} tokens={tokens} />
            </span>
            {entry.tag ? (
              <span className="font-sheet border border-[var(--border)] px-1.5 text-xs font-bold uppercase leading-5 text-[var(--accent-text)]">
                {entry.tag}
              </span>
            ) : null}
            {flag ? (
              <span className="font-sheet bg-[var(--surface-2)] px-1.5 text-xs font-bold uppercase leading-5 text-[var(--amber)] shadow-[inset_0_0_0_1px_var(--amber)]">
                {flag}
              </span>
            ) : null}
          </span>
          {entry.summary ? (
            <span className="text-[13px] leading-snug text-[var(--dim)]">
              <Highlight text={entry.summary} tokens={tokens} />
            </span>
          ) : null}
          {found && !open ? (
            <span className="text-[13px] leading-snug text-[var(--dim)]">
              <Highlight text={found} tokens={tokens} />
            </span>
          ) : null}
        </span>
      }
    >
      <div className="border-t border-[var(--border-subtle)] px-3 py-3 text-sm leading-relaxed">
        <Body body={entry.body} tokens={tokens} />
      </div>
    </Disclosure>
  );
}
