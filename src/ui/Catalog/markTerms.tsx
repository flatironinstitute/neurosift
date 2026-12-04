import type { ReactNode } from "react";

/** The words of a keyword search, longest first so a longer word wins where two overlap. */
export const searchTerms = (query: string) =>
  [
    ...new Set(
      query
        .toLowerCase()
        .split(/[\s"“”]+/)
        .filter((word) => word.length >= 2),
    ),
  ].sort((a, b) => b.length - a.length);

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The text with each search word marked, matched case-insensitively. */
export function markTerms(text: string, query: string): ReactNode {
  const terms = searchTerms(query);
  if (terms.length === 0) return text;
  const pattern = new RegExp(`(${terms.map(escape).join("|")})`, "gi");
  const parts = text.split(pattern);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="ns-catalog-match">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
