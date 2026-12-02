/** Queries this long read as a description, so they search by meaning. */
export const MEANING_MIN_WORDS = 5;

/** Where the home search sends a query: keywords across every archive, or meaning for a described need. */
export function searchPath(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "/search?sort=newest";
  const query = words.join(" ");
  const params = new URLSearchParams({ q: query });
  if (words.length >= MEANING_MIN_WORDS) params.set("mode", "semantic");
  return `/search?${params}`;
}
