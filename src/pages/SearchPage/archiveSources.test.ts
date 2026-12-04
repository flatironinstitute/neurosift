import { describe, expect, it } from "vitest";
import { dandiOrdering, dandisetItem } from "./archiveSources";

describe("dandiOrdering", () => {
  it("asks DANDI for the newest Dandisets by ID", () => {
    expect(dandiOrdering("newest")).toBe("-id");
  });

  it("keeps recently modified and best match on -modified", () => {
    expect(dandiOrdering("modified")).toBe("-modified");
    expect(dandiOrdering("best")).toBe("-modified");
  });
});

describe("dandisetItem", () => {
  const version = (modified: string) => ({
    version: "draft",
    name: "A Dandiset",
    asset_count: 3,
    size: 100,
    status: "Valid",
    created: "2024-01-01T00:00:00Z",
    modified,
  });
  const dandiset = {
    identifier: "000620",
    created: "2023-05-01T00:00:00Z",
    modified: "2024-09-04T00:00:00Z",
    contact_person: "",
    embargo_status: "OPEN",
  };

  it("dates a published Dandiset by its latest published version", () => {
    const item = dandisetItem("DANDI", {
      ...dandiset,
      most_recent_published_version: {
        ...version("2026-12-03T00:00:00Z"),
        version: "0.261203.0000",
      },
      draft_version: version("2026-12-04T00:00:00Z"),
    });
    expect(item.modified).toBe("2026-12-03T00:00:00Z");
  });

  it("dates an unpublished Dandiset by its draft", () => {
    const item = dandisetItem("DANDI", {
      ...dandiset,
      draft_version: version("2026-12-04T00:00:00Z"),
    });
    expect(item.modified).toBe("2026-12-04T00:00:00Z");
  });

  it("falls back to the Dandiset's date with no version", () => {
    expect(dandisetItem("DANDI", dandiset).modified).toBe(
      "2024-09-04T00:00:00Z",
    );
  });
});
