import { describe, expect, it } from "vitest";
import { searchPath } from "./searchPath";

describe("searchPath", () => {
  it("browses the newest datasets when the search is empty", () => {
    expect(searchPath("   ")).toBe("/search?sort=newest");
  });

  it("searches keywords across every archive for short queries and IDs", () => {
    expect(searchPath("hippocampus")).toBe("/search?q=hippocampus");
    expect(searchPath(" 000673 ")).toBe("/search?q=000673");
    expect(searchPath("mouse visual cortex calcium")).toBe(
      "/search?q=mouse+visual+cortex+calcium",
    );
  });

  it("searches by meaning once the query reads as a description", () => {
    expect(
      searchPath(
        "Neural activity in mice brain to detect early signs of epilepsy",
      ),
    ).toBe(
      "/search?q=Neural+activity+in+mice+brain+to+detect+early+signs+of+epilepsy&mode=semantic",
    );
    expect(searchPath("place cells in  rat hippocampus")).toBe(
      "/search?q=place+cells+in+rat+hippocampus&mode=semantic",
    );
  });
});
