import type { Mode } from "./useCatalog";

/** Set when people pick Keywords themselves, so an empty keyword search stays put. */
export const KEYWORDS_ONLY = "keywords";

/** Set on the Meaning search that an empty keyword search switched to, so the page can say why. */
export const FROM_KEYWORDS = "keywords";

/** Whether an empty keyword search should switch to Meaning: only across every archive, after all answered. */
export function fallsBackToMeaning(search: {
  mode: Mode;
  query: string;
  loading: boolean;
  found: number;
  failed: number;
  allArchives: boolean;
  keywordsOnly: boolean;
}): boolean {
  return (
    search.mode === "basic" &&
    search.query.trim() !== "" &&
    !search.loading &&
    search.found === 0 &&
    search.failed === 0 &&
    search.allArchives &&
    !search.keywordsOnly
  );
}
