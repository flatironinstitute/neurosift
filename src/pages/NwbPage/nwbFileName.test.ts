import { describe, expect, it } from "vitest";
import { fileNameFromUrl, parseDandiAssetDownloadUrl } from "./nwbFileName";

describe("parseDandiAssetDownloadUrl", () => {
  it("parses a DANDI asset download url", () => {
    expect(
      parseDandiAssetDownloadUrl(
        "https://api.dandiarchive.org/api/assets/62a03529-8327-4aba-87e9-91ddba0f9fc5/download/",
      ),
    ).toEqual({
      apiBaseUrl: "https://api.dandiarchive.org",
      assetId: "62a03529-8327-4aba-87e9-91ddba0f9fc5",
    });
  });

  it("parses an Ember asset download url", () => {
    expect(
      parseDandiAssetDownloadUrl(
        "https://api-dandi.emberarchive.org/api/assets/abc/download/",
      ),
    ).toEqual({
      apiBaseUrl: "https://api-dandi.emberarchive.org",
      assetId: "abc",
    });
  });

  it("returns null for other urls", () => {
    expect(
      parseDandiAssetDownloadUrl("https://example.com/data/file.nwb"),
    ).toBeNull();
    expect(
      parseDandiAssetDownloadUrl(
        "https://api.dandiarchive.org/api/assets/abc/",
      ),
    ).toBeNull();
  });
});

describe("fileNameFromUrl", () => {
  it("returns the last path segment, ignoring the query string", () => {
    expect(
      fileNameFromUrl("https://example.com/data/session%201.nwb?x=1"),
    ).toBe("session 1.nwb");
  });

  it("returns an empty string for an invalid url", () => {
    expect(fileNameFromUrl("not a url")).toBe("");
  });
});
