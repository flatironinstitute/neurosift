import { describe, expect, it, vi } from "vitest";
import { globToRegExp, listedFileSearch } from "./fileSearch";
import { DatasetFile } from "./plugins/pluginInterface";

const file = (filepath: string): DatasetFile => ({
  id: filepath,
  key: filepath,
  filename: filepath.split("/").pop()!,
  filepath,
  parentId: "",
  size: 1,
  directory: false,
  urls: [],
});

describe("globToRegExp", () => {
  it("reads * across folders, takes the rest literally and ignores case", () => {
    expect(globToRegExp("*ses-mri*").test("sub-1/ses-MRI/anat/a.nii")).toBe(
      true,
    );
    expect(globToRegExp("*.jpg").test("a.jpg")).toBe(true);
    expect(globToRegExp("*.jpg").test("ajpg")).toBe(false);
    expect(globToRegExp("*(1)*").test("x(1).tsv")).toBe(true);
  });
});

describe("listedFileSearch", () => {
  it("lists once, then answers every search from that list", async () => {
    const listAll = vi.fn(async () => [
      file("sub-1/ses-1/a_bold.nii.gz"),
      file("sub-1/ses-2/b_T1w.nii.gz"),
      file("README"),
    ]);
    const search = listedFileSearch(listAll);
    const found: string[][] = [];
    const onPage = (files: DatasetFile[], total: number) => {
      expect(total).toBe(files.length);
      found.push(files.map((f) => f.filepath));
    };
    const signal = new AbortController().signal;
    await search.search("*ses-1*", onPage, signal);
    await search.search("*", onPage, signal);
    expect(found).toEqual([
      ["sub-1/ses-1/a_bold.nii.gz"],
      ["sub-1/ses-1/a_bold.nii.gz", "sub-1/ses-2/b_T1w.nii.gz", "README"],
    ]);
    expect(listAll).toHaveBeenCalledTimes(1);
  });

  it("tries the list again after it fails", async () => {
    const listAll = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce([file("README")]);
    const search = listedFileSearch(listAll);
    const signal = new AbortController().signal;
    await expect(search.search("*", () => {}, signal)).rejects.toThrow(
      "offline",
    );
    const onPage = vi.fn();
    await search.search("*", onPage, signal);
    expect(onPage).toHaveBeenCalledWith([file("README")], 1);
  });
});
