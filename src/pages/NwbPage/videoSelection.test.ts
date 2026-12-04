import { describe, expect, it } from "vitest";
import {
  clockLeader,
  compatibilityProblem,
  defaultSelection,
  hasKnownLength,
  sessionWindowOf,
} from "./videoSelection";

const video = (name: string, startTime: number, endTime: number) => ({
  path: `/acquisition/${name}`,
  name,
  externalFile: `${name}.mp4`,
  startTime,
  endTime,
});

// 002047 sub-F01 CPFE S1: an AVI with no frame times and a timed video.
const behavior = video("BehaviorVideo", 0, 0);
const motion = video("MotionCorrectedVideo", 0, 299.93);
// 002047 sub-F01 OF S1: two timed videos.
const left = video("left", 0.07, 719.62);
const right = video("right", 0, 719.66);

describe("hasKnownLength", () => {
  it("is false until a video with no frame times loads", () => {
    expect(hasKnownLength(behavior)).toBe(false);
    expect(hasKnownLength(motion)).toBe(true);
  });
});

describe("compatibilityProblem", () => {
  it("never lets a video of unknown length block another", () => {
    expect(compatibilityProblem(motion, [behavior])).toBeUndefined();
    expect(compatibilityProblem(behavior, [motion])).toBeUndefined();
  });

  it("still checks the start time of a video of unknown length", () => {
    expect(compatibilityProblem(video("late", 5, 5), [motion])).toBe(
      "Start time differs by more than 0.25 s",
    );
  });

  it("keeps timed videos that overlap together", () => {
    expect(compatibilityProblem(right, [left])).toBeUndefined();
  });

  it("blocks timed videos that don't overlap", () => {
    expect(
      compatibilityProblem(video("short", 0.1, 0.1001), [video("a", 0.2, 9)]),
    ).toBe("No overlapping session-time range");
  });
});

describe("sessionWindowOf", () => {
  it("leaves out videos of unknown length", () => {
    expect(sessionWindowOf([behavior, motion])).toEqual({
      start: 0,
      end: 299.93,
    });
  });

  it("spans what every timed video covers", () => {
    expect(sessionWindowOf([left, right])).toEqual({
      start: 0.07,
      end: 719.62,
    });
  });

  it("uses a lone video of unknown length until it loads", () => {
    expect(sessionWindowOf([behavior])).toEqual({ start: 0, end: 0 });
  });

  it("is undefined with nothing shown", () => {
    expect(sessionWindowOf([])).toBeUndefined();
  });
});

describe("clockLeader", () => {
  it("lets the first video with a length drive the clock", () => {
    expect(clockLeader([behavior, motion])).toBe(motion);
    expect(clockLeader([left, right])).toBe(left);
  });

  it("falls back to the first video", () => {
    expect(clockLeader([behavior])).toBe(behavior);
    expect(clockLeader([])).toBeUndefined();
  });
});

describe("defaultSelection", () => {
  it("opens on a video with frame times", () => {
    expect(defaultSelection([behavior, motion])).toEqual([motion.path]);
  });

  it("opens on the first video when none has frame times", () => {
    expect(defaultSelection([behavior])).toEqual([behavior.path]);
    expect(defaultSelection([])).toEqual([]);
  });
});
