import type { SearchSuggestion } from "@ui";
import { useEffect, useRef, useState } from "react";
import { FileSearch } from "./fileSearch";
import {
  BIDS_DATATYPES,
  BIDS_ENTITIES,
  MODALITY,
  SUFFIX,
  keyGlob,
  typingValue,
  valuesIn,
} from "./fileFilter";

const LABELS = new Map<string, string>([
  ...BIDS_ENTITIES,
  [MODALITY, "Data type folder, like micr or anat"],
  [SUFFIX, "File ending or BIDS suffix, like .nwb or bold"],
]);
const FIRST = ["sub", "ses", MODALITY, SUFFIX];
/** Pages of paths read to list a key's values; past them, values show without counts. */
const VALUE_PAGES = 5;
/** Pages of paths read to find which keys a dataset uses. */
const KEY_PAGES = 3;

type Counted = { name: string; files: number };

const files = (n: number) => `${n.toLocaleString()} file${n === 1 ? "" : "s"}`;

/** What to suggest for the text in the filter: the keys this dataset uses, or a key's values. */
export const useFilterSuggestions = (
  search: FileSearch | undefined,
  text: string,
  wanted: boolean,
): SearchSuggestion[] | undefined => {
  const [keys, setKeys] = useState<{ keys: Counted[]; types: Counted[] }>();
  const [values, setValues] = useState(
    new Map<string, { values: Counted[]; complete: boolean }>(),
  );
  const asked = useRef(new Set<string>());
  const typing = typingValue(text);

  // Reads the first pages of paths and keeps the keys and data type folders they use.
  useEffect(() => {
    if (!search || !wanted || asked.current.has("")) return;
    asked.current.add("");
    const controller = new AbortController();
    const seen = new Map<string, number>();
    let pages = 0;
    const tally = (names: string[]) =>
      names
        .filter((name) => seen.has(name))
        .map((name) => ({ name, files: seen.get(name)! }))
        .sort((a, b) => b.files - a.files);
    const show = () =>
      setKeys({
        keys: tally(BIDS_ENTITIES.map(([key]) => key)),
        types: tally(BIDS_DATATYPES),
      });
    search
      .search(
        "*",
        (page) => {
          for (const file of page) {
            const names = new Set([
              ...valuesIn(file.filepath, MODALITY),
              ...[...file.filepath.matchAll(/(?<=^|[/_])([a-z]+)-/g)].map(
                (m) => m[1],
              ),
            ]);
            for (const name of names) seen.set(name, (seen.get(name) ?? 0) + 1);
          }
          show();
          if (++pages >= KEY_PAGES) controller.abort();
        },
        controller.signal,
      )
      .catch(() => {});
  }, [search, wanted]);

  const key = typing?.key;
  useEffect(() => {
    if (!search || !key || key === MODALITY || key === SUFFIX) return;
    if (asked.current.has(key)) return;
    asked.current.add(key);
    const controller = new AbortController();
    const found = new Map<string, number>();
    let pages = 0;
    let checked = 0;
    let total = 0;
    const done = (complete: boolean) =>
      setValues((all) =>
        new Map(all).set(key, {
          complete,
          values: [...found]
            .map(([name, n]) => ({ name, files: n }))
            .sort((a, b) => b.files - a.files),
        }),
      );
    search
      .search(
        keyGlob(key)!,
        (page, count) => {
          for (const file of page)
            for (const value of valuesIn(file.filepath, key))
              found.set(value, (found.get(value) ?? 0) + 1);
          checked += page.length;
          total = count;
          done(checked >= total);
          if (++pages >= VALUE_PAGES) controller.abort();
        },
        controller.signal,
      )
      .catch(() => {});
  }, [search, key]);

  if (!search) return undefined;
  if (typing) {
    const prefix = typing.value.toLowerCase();
    const listed =
      typing.key === MODALITY
        ? { values: keys?.types ?? [], complete: true }
        : values.get(typing.key);
    return (listed?.values ?? [])
      .filter((v) => v.name.toLowerCase().startsWith(prefix))
      .slice(0, 50)
      .map((v) => ({
        value: `${typing.key}:${v.name}`,
        label: v.name,
        meta: listed?.complete ? files(v.files) : undefined,
      }));
  }
  const last = text.endsWith(" ") ? "" : (text.split(/\s+/).pop() ?? "");
  if (last.includes(":")) return [];
  const used = keys
    ? [
        ...keys.keys.map((k) => k.name),
        ...(keys.types.length > 0 ? [MODALITY] : []),
        SUFFIX,
      ]
    : FIRST;
  const ordered = [
    ...FIRST.filter((k) => used.includes(k)),
    ...used.filter((k) => !FIRST.includes(k)),
  ];
  return ordered
    .filter((k) => k.startsWith(last.toLowerCase()))
    .map((k) => ({ value: `${k}:`, label: `${k}:`, meta: LABELS.get(k) }));
};
