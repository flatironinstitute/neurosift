import { useEffect, useMemo, useState } from "react";
import { DatasetFile } from "./plugins/pluginInterface";
import { FileSearch } from "./fileSearch";
import { matchesPath, parseFilter, searchGlob } from "./fileFilter";

export type FilterResults = {
  status: "searching" | "done" | "error";
  files: DatasetFile[];
  /** Paths the archive sent so far, and how many it will send. */
  checked: number;
  total: number;
};

/** Every file that matches the filter, gathered a page at a time; undefined when there's no filter. */
export const useFilterResults = (
  search: FileSearch | undefined,
  filter: string,
  attempt: number,
) => {
  const terms = useMemo(() => parseFilter(filter), [filter]);
  const glob = searchGlob(terms);
  const [results, setResults] = useState<FilterResults>();

  useEffect(() => {
    if (!search || !glob) return setResults(undefined);
    const controller = new AbortController();
    const files: DatasetFile[] = [];
    let checked = 0;
    setResults({ status: "searching", files: [], checked: 0, total: 0 });
    search
      .search(
        glob,
        (page, total) => {
          checked += page.length;
          files.push(...page.filter((f) => matchesPath(f.filepath, terms)));
          setResults({
            status: "searching",
            files: [...files],
            checked,
            total,
          });
        },
        controller.signal,
      )
      .then(() =>
        setResults((r) => r && { ...r, files: [...files], status: "done" }),
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setResults((r) => r && { ...r, status: "error" });
      });
    return () => controller.abort();
  }, [search, glob, terms, attempt]);

  return { terms, results: glob && search ? results : undefined };
};
