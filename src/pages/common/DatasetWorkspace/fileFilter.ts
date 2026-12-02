/** BIDS entities, in the order the specification lists them, with the words people know them by. */
export const BIDS_ENTITIES: [key: string, label: string][] = [
  ["sub", "Subject"],
  ["ses", "Session"],
  ["sample", "Sample"],
  ["task", "Task"],
  ["tracksys", "Tracking system"],
  ["acq", "Acquisition"],
  ["nuc", "Nucleus"],
  ["voi", "Volume of interest"],
  ["ce", "Contrast agent"],
  ["trc", "Tracer"],
  ["stain", "Stain"],
  ["rec", "Reconstruction"],
  ["dir", "Phase-encoding direction"],
  ["run", "Run"],
  ["mod", "Corresponding modality"],
  ["echo", "Echo"],
  ["flip", "Flip angle"],
  ["inv", "Inversion time"],
  ["mt", "Magnetization transfer"],
  ["part", "Part"],
  ["proc", "Processing"],
  ["hemi", "Hemisphere"],
  ["space", "Space"],
  ["split", "Split"],
  ["recording", "Recording"],
  ["chunk", "Chunk"],
  ["seg", "Segmentation"],
  ["res", "Resolution"],
  ["den", "Density"],
  ["label", "Label"],
  ["desc", "Description"],
];

/** BIDS data type folders, the values of modality:. */
export const BIDS_DATATYPES = [
  "anat",
  "beh",
  "dwi",
  "ecephys",
  "eeg",
  "fmap",
  "func",
  "icephys",
  "ieeg",
  "meg",
  "micr",
  "motion",
  "mrs",
  "nirs",
  "perf",
  "pet",
];

export const MODALITY = "modality";
export const SUFFIX = "suffix";
const ENTITY_KEYS = new Set(BIDS_ENTITIES.map(([key]) => key));

export const isFilterKey = (key: string) =>
  ENTITY_KEYS.has(key) || key === MODALITY || key === SUFFIX;

/** One part of a filter: a key with its value, or a plain word when key is undefined. */
export type FilterTerm = { key?: string; value: string };

/** Splits a filter into terms; key:value only counts for known keys, anything else is a word. */
export const parseFilter = (text: string): FilterTerm[] =>
  text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      const colon = part.indexOf(":");
      const key = part.slice(0, colon).toLowerCase();
      return colon > 0 && isFilterKey(key)
        ? { key, value: part.slice(colon + 1) }
        : { value: part };
    });

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Where a term shows in a path or a name; null for a term that can't match there.
const termPattern = ({ key, value }: FilterTerm): RegExp => {
  const v = escape(value);
  if (key === undefined) return new RegExp(v, "gi");
  if (key === MODALITY) return new RegExp(`(?<=^|/)${v}(?=/)`, "gi");
  if (key === SUFFIX)
    return value.startsWith(".")
      ? new RegExp(`${v}$`, "gi")
      : new RegExp(`(?<=_)${v}(?=\\.|$)`, "gi");
  return new RegExp(
    `(?<=^|[/_])${key}-${v}${value ? "(?=$|[/_.])" : ""}`,
    "gi",
  );
};

const suffixOnly = (term: FilterTerm) => term.key === SUFFIX;

/** Whether a file's path satisfies every term. */
export const matchesPath = (path: string, terms: FilterTerm[]) =>
  terms.every((term) => termPattern(term).test(path));

/** Whether everything under a folder matches, so the folder can stand for its files. */
export const folderMatches = (folderPath: string, terms: FilterTerm[]) =>
  terms.length > 0 &&
  !terms.some(suffixOnly) &&
  matchesPath(`${folderPath}/`, terms);

/** The parts of a file or folder name that match, as [start, end) pairs, for bold. */
export const matchRanges = (
  name: string,
  terms: FilterTerm[],
  folder: boolean,
): [number, number][] => {
  const ranges: [number, number][] = [];
  for (const term of terms) {
    if (!term.value && term.key === undefined) continue;
    if (folder && suffixOnly(term)) continue;
    // A folder name is followed by "/" in its path, which modality: and key- values look for.
    const text = folder ? `${name}/` : name;
    for (const match of text.matchAll(termPattern(term))) {
      const end = Math.min(match.index + match[0].length, name.length);
      if (end > match.index) ranges.push([match.index, end]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  return ranges.reduce<[number, number][]>((merged, range) => {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
    return merged;
  }, []);
};

const globValue = (value: string) => value.replace(/[*?[\]]/g, "");

/** A pattern for the archive to narrow the search with; the terms are then checked on each path. */
export const searchGlob = (terms: FilterTerm[]) => {
  const rank = ({ key, value }: FilterTerm) =>
    key === undefined ? 3 : !value ? 5 : key === MODALITY ? 2 : 1;
  const [best] = [...terms].sort((a, b) => rank(a) - rank(b));
  if (!best) return undefined;
  const v = globValue(best.value);
  if (best.key === undefined) return `*${v}*`;
  if (best.key === MODALITY) return `*${v}/*`;
  if (best.key === SUFFIX) return v.startsWith(".") ? `*${v}` : `*_${v}*`;
  return `*${best.key}-${v}*`;
};

/** The glob that finds the files that use a key at all. */
export const keyGlob = (key: string) =>
  key === MODALITY ? undefined : `*${key}-*`;

/** A key's values in a path: "SPIM" for ses: in ".../ses-SPIM/...". */
export const valuesIn = (path: string, key: string): string[] => {
  if (key === MODALITY)
    return path
      .split("/")
      .slice(0, -1)
      .filter((part) => BIDS_DATATYPES.includes(part));
  const found = path.matchAll(new RegExp(`(?<=^|[/_])${key}-([^/_.]+)`, "g"));
  return [...new Set([...found].map((m) => m[1]))];
};

/** The term the cursor is in, when it's a key being given a value: "ses:SP" → ses, "SP". */
export const typingValue = (text: string) => {
  const last = text.split(/\s+/).pop() ?? "";
  const colon = last.indexOf(":");
  if (colon <= 0) return undefined;
  const key = last.slice(0, colon).toLowerCase();
  return isFilterKey(key) ? { key, value: last.slice(colon + 1) } : undefined;
};
