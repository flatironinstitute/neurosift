import { describe, expect, it } from "vitest";
import { videoAlignmentText } from "./videoAlignment";

describe("videoAlignmentText", () => {
  it("names frame times when the video stores them", () => {
    expect(
      videoAlignmentText({
        startTime: 0.07,
        endTime: 719.62,
        timestamps: new Float64Array([0.07, 0.1, 719.62]),
      }),
    ).toBe("aligned by frame times");
  });

  it("names start time and rate when it has a span but no frame times", () => {
    expect(
      videoAlignmentText({ startTime: 0, endTime: 60, timestamps: null }),
    ).toBe("aligned by start time and rate");
  });

  it("says nothing when the video has no times", () => {
    expect(
      videoAlignmentText({ startTime: 0, endTime: 0, timestamps: null }),
    ).toBeNull();
  });
});
