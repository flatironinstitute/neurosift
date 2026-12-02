import type { TreeNode } from "@ui";
import { DatasetFile } from "./plugins/pluginInterface";
import { FilterTerm, folderMatches, matchRanges } from "./fileFilter";

/** One result: a matching file, or a folder whose own name matches and that stands for its files. */
export type FilterItem =
  | { type: "file"; file: DatasetFile }
  | { type: "folder"; path: string; files: number; size: number };

const parentsOf = (path: string) => {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
};

/** The results in path order, with the files under a matching folder gathered into it. */
export const filterItems = (
  files: DatasetFile[],
  terms: FilterTerm[],
): FilterItem[] => {
  const items: FilterItem[] = [];
  const folders = new Map<string, Extract<FilterItem, { type: "folder" }>>();
  const sorted = [...files].sort((a, b) =>
    a.filepath.localeCompare(b.filepath, undefined, { numeric: true }),
  );
  for (const file of sorted) {
    const folder = parentsOf(file.filepath).find((p) =>
      folderMatches(p, terms),
    );
    if (folder === undefined) {
      items.push({ type: "file", file });
      continue;
    }
    let item = folders.get(folder);
    if (!item) {
      item = { type: "folder", path: folder, files: 0, size: 0 };
      folders.set(folder, item);
      items.push(item);
    }
    item.files += 1;
    item.size += file.size;
  }
  return items;
};

const pathOf = (item: FilterItem) =>
  item.type === "file" ? item.file.filepath : item.path;

/** The folders to open so every shown result is in view. */
export const openFolders = (items: FilterItem[]) => [
  ...new Set(items.flatMap((item) => parentsOf(pathOf(item)))),
];

/** The shown results as tree nodes, inside the folders that lead to them. */
export const filterNodes = (
  items: FilterItem[],
  terms: FilterTerm[],
  describe: (item: FilterItem) => Pick<TreeNode, "kind" | "size">,
  childrenOf: (folderPath: string) => Partial<TreeNode>,
): TreeNode[] => {
  const root: TreeNode[] = [];
  const byPath = new Map<string, TreeNode>();
  const named = (path: string, folder: boolean) => {
    const name = path.split("/").pop() ?? path;
    const match = matchRanges(name, terms, folder);
    return { id: path, name, ...(match.length > 0 && { match }) };
  };
  const listFor = (path: string) => {
    const parent = path.split("/").slice(0, -1).join("/");
    if (!parent) return root;
    let folder = byPath.get(parent);
    if (!folder) {
      folder = { ...named(parent, true), kind: "folder", children: [] };
      byPath.set(parent, folder);
      listFor(parent).push(folder);
    }
    return folder.children!;
  };
  for (const item of items) {
    const path = pathOf(item);
    const node: TreeNode = {
      ...named(path, item.type === "folder"),
      ...describe(item),
      ...(item.type === "folder" && childrenOf(path)),
    };
    listFor(path).push(node);
  }
  return root;
};
