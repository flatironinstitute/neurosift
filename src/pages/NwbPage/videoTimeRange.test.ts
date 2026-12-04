import { describe, expect, it } from "vitest";
import { uniformEndTime, withVideoLength } from "./videoTimeRange";

const video = {
  path: "/acquisition/behavioral video",
  name: "behavioral video",
  externalFile: "video.mkv",
  startTime: 0,
  endTime: 0,
};

describe("uniformEndTime", () => {
  it("times the last frame from the start and rate", () => {
    expect(uniformEndTime(10, 100, 101)).toBe(11);
  });

  it("never ends before the start when the file stores no frames", () => {
    expect(uniformEndTime(0, 100, 0)).toBe(0);
    expect(uniformEndTime(5, 30, 1)).toBe(5);
  });
});

describe("withVideoLength", () => {
  it("runs a video with no frame times for its own length", () => {
    expect(withVideoLength(video, 25180)).toEqual({
      ...video,
      endTime: 25180,
      lengthFromVideo: true,
    });
  });

  it("keeps the file's times when it has them", () => {
    const timed = { ...video, startTime: 2, endTime: 600 };
    expect(withVideoLength(timed, 25180)).toBe(timed);
  });

  it("waits for a usable length", () => {
    expect(withVideoLength(video, NaN)).toBe(video);
    expect(withVideoLength(video, Infinity)).toBe(video);
    expect(withVideoLength(video, 0)).toBe(video);
  });
});
