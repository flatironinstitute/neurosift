import { describe, expect, it } from "vitest";
import { fallsBackToMeaning } from "./meaningFallback";

const empty = {
  mode: "basic" as const,
  query: "sleep spindles in human EEG",
  loading: false,
  found: 0,
  failed: 0,
  allArchives: true,
  keywordsOnly: false,
};

describe("fallsBackToMeaning", () => {
  it("switches an empty keyword search across every archive to Meaning", () => {
    expect(fallsBackToMeaning(empty)).toBe(true);
  });

  it("waits for results, and keeps any keyword match", () => {
    expect(fallsBackToMeaning({ ...empty, loading: true })).toBe(false);
    expect(fallsBackToMeaning({ ...empty, found: 1 })).toBe(false);
  });

  it("stays on Keywords when an archive failed, filters are on, or people chose Keywords", () => {
    expect(fallsBackToMeaning({ ...empty, failed: 1 })).toBe(false);
    expect(fallsBackToMeaning({ ...empty, allArchives: false })).toBe(false);
    expect(fallsBackToMeaning({ ...empty, keywordsOnly: true })).toBe(false);
  });

  it("never runs for an empty query or the other modes", () => {
    expect(fallsBackToMeaning({ ...empty, query: "  " })).toBe(false);
    expect(fallsBackToMeaning({ ...empty, mode: "semantic" })).toBe(false);
    expect(fallsBackToMeaning({ ...empty, mode: "types" })).toBe(false);
  });
});
