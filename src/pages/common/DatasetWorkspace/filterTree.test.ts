import { describe, expect, it } from "vitest";
import { parseFilter } from "./fileFilter";
import { filterItems, openFolders } from "./filterTree";
import { DatasetFile } from "./plugins/pluginInterface";

const file = (filepath: string, size = 10): DatasetFile => ({
  id: filepath,
  key: filepath,
  filename: filepath.split("/").pop()!,
  filepath,
  parentId: "",
  size,
  directory: false,
  urls: [],
});

describe("filterItems", () => {
  it("gathers files under the first folder that matches, in path order", () => {
    const items = filterItems(
      [
        file("sub-2/ses-SPIM/b.tif"),
        file("sub-10/ses-SPIM/a.tif"),
        file("sub-2/ses-SPIM/micr/c.tif"),
        file("sub-1/sub-1_ses-SPIM.nwb"),
      ],
      parseFilter("ses:SPIM"),
    );
    expect(items).toEqual([
      {
        type: "file",
        file: expect.objectContaining({ filepath: "sub-1/sub-1_ses-SPIM.nwb" }),
      },
      { type: "folder", path: "sub-2/ses-SPIM", files: 2, size: 20 },
      { type: "folder", path: "sub-10/ses-SPIM", files: 1, size: 10 },
    ]);
    expect(openFolders(items)).toEqual(["sub-1", "sub-2", "sub-10"]);
  });
});
