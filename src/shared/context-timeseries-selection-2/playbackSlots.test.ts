import { describe, expect, it, vi } from "vitest";
import { createPlaybackSlots } from "./playbackSlots";

describe("createPlaybackSlots", () => {
  it("gives Play to the view highest in the tab, whatever order they load in", () => {
    const slots = createPlaybackSlots();
    expect(slots.first()).toBeUndefined();
    const removeSecond = slots.register("spectrogram", 1);
    expect(slots.first()).toBe("spectrogram");
    const removeFirst = slots.register("traces", 0);
    expect(slots.first()).toBe("traces");
    removeFirst();
    expect(slots.first()).toBe("spectrogram");
    removeSecond();
    expect(slots.first()).toBeUndefined();
  });

  it("keeps the earlier of two views at the same place", () => {
    const slots = createPlaybackSlots();
    slots.register("a", 0);
    slots.register("b", 0);
    expect(slots.first()).toBe("a");
  });

  it("tells subscribers only when the first view changes", () => {
    const slots = createPlaybackSlots();
    const listener = vi.fn();
    slots.subscribe(listener);
    slots.register("a", 0);
    slots.register("b", 1);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
