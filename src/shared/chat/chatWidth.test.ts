import { describe, expect, it } from "vitest";
import {
  CHAT_PANEL_WIDTH,
  PAGE_MIN_WIDTH,
  chatMaxWidth,
  chatWidth,
} from "./chatWidth";

// A 1440px window with the overview at 480px.
const PAGE_MIN = 480 + PAGE_MIN_WIDTH;

describe("chatMaxWidth", () => {
  it("leaves the overview its width and the files list 320px", () => {
    expect(chatMaxWidth(1440, PAGE_MIN)).toBe(640);
  });

  it("never goes under the default width", () => {
    expect(chatMaxWidth(1280, 1000)).toBe(CHAT_PANEL_WIDTH);
  });
});

describe("chatWidth", () => {
  it("keeps the saved width within its limits", () => {
    expect(chatWidth(560, 1440, PAGE_MIN)).toBe(560);
    expect(chatWidth(900, 1440, PAGE_MIN)).toBe(640);
    expect(chatWidth(200, 1440, PAGE_MIN)).toBe(360);
  });

  it("narrows a saved width that no longer fits, such as in a smaller window", () => {
    expect(chatWidth(600, 1280, PAGE_MIN)).toBe(480);
  });

  it("falls back to 360px for anything unreadable", () => {
    for (const saved of [undefined, null, "wide", NaN, Infinity, {}])
      expect(chatWidth(saved, 1440, PAGE_MIN)).toBe(360);
  });
});
