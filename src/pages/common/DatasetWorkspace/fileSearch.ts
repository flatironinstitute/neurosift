import { DatasetFile } from "./plugins/pluginInterface";

/** Finds a dataset's files by a glob over their whole paths; DANDI and EMBER do it on the server. */
export type FileSearch = {
  /** Calls onPage with each page of matching files and the total the archive counts. */
  search: (
    glob: string,
    onPage: (files: DatasetFile[], total: number) => void,
    signal: AbortSignal,
  ) => Promise<void>;
};

const escape = (text: string) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/** A glob as DANDI reads it: * is any run of characters, slashes included, and case doesn't matter. */
export const globToRegExp = (glob: string) =>
  new RegExp(`^${glob.split("*").map(escape).join(".*")}$`, "i");

/** A search over a dataset's whole file list, read once, for archives that list everything in one request. */
export const listedFileSearch = (
  listAll: () => Promise<DatasetFile[]>,
): FileSearch => {
  let all: Promise<DatasetFile[]> | undefined;
  return {
    search: async (glob, onPage, signal) => {
      all ??= listAll().catch((error) => {
        all = undefined;
        throw error;
      });
      const files = await all;
      signal.throwIfAborted();
      const pattern = globToRegExp(glob);
      const matches = files.filter((file) => pattern.test(file.filepath));
      onPage(matches, matches.length);
    },
  };
};
