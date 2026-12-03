import { describe, expect, it } from "vitest";
import { channelsSummary } from "./channelsSummary";

describe("channelsSummary", () => {
  it("counts only the picks while the channel count is unknown", () => {
    expect(channelsSummary(2, undefined)).toBe("2 picked");
  });

  it("counts the picks against the total once it is known", () => {
    expect(channelsSummary(2, 96)).toBe("2 of 96");
  });
});
