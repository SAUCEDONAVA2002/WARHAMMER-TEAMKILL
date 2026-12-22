import { Fragment } from "react";

/** Minúsculas sin acentos, carácter a carácter para que los índices coincidan con el original. */
export function normalize(text: string): string {
  return Array.from(
    text,
    (char) => char.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase() || char,
  ).join("");
}

export function queryTokens(query: string): string[] {
  return normalize(query).split(/\s+/).filter(Boolean);
}

export function matchesAll(haystack: string, tokens: string[]): boolean {
  const source = normalize(haystack);
  return tokens.every((token) => source.includes(token));
}

export function Highlight({ text, tokens }: { text: string; tokens: string[] }) {
  if (tokens.length === 0) return <>{text}</>;
  const source = normalize(text);
  const marked = new Array<boolean>(source.length).fill(false);
  for (const token of tokens) {
    for (let at = source.indexOf(token); at !== -1; at = source.indexOf(token, at + token.length)) {
      marked.fill(true, at, at + token.length);
    }
  }

  const runs: { text: string; marked: boolean }[] = [];
  Array.from(text).forEach((char, index) => {
    const last = runs[runs.length - 1];
    if (last && last.marked === marked[index]) last.text += char;
    else runs.push({ text: char, marked: marked[index] ?? false });
  });

  return (
    <>
      {runs.map((run, index) =>
        run.marked ? (
          <mark key={index} className="lib-mark">{run.text}</mark>
        ) : (
          <Fragment key={index}>{run.text}</Fragment>
        ),
      )}
    </>
  );
}

const SNIPPET_RADIUS = 42;

/** Fragmento alrededor de la primera coincidencia, cortado entre palabras. */
export function snippet(lines: string[], tokens: string[]): string | null {
  for (const line of lines) {
    const source = normalize(line);
    const at = tokens.map((token) => source.indexOf(token)).find((index) => index !== -1);
    if (at === undefined) continue;
    let from = Math.max(0, at - SNIPPET_RADIUS);
    let to = Math.min(line.length, at + SNIPPET_RADIUS);
    if (from > 0) from = line.indexOf(" ", from) + 1;
    if (to < line.length) to = Math.max(line.lastIndexOf(" ", to), at + 1);
    return `${from > 0 ? "… " : ""}${line.slice(from, to)}${to < line.length ? " …" : ""}`;
  }
  return null;
}
