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
