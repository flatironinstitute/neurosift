import { describe, expect, it } from "vitest";
import { clampWidth, dragWidth, keyWidth } from "./resize";

describe("clampWidth", () => {
  it("keeps a width between min and max", () => {
    expect(clampWidth(200, 360, 638)).toBe(360);
    expect(clampWidth(500, 360, 638)).toBe(500);
    expect(clampWidth(900, 360, 638)).toBe(638);
  });

  it("lets min win when there's less room than min", () => {
    expect(clampWidth(500, 360, 300)).toBe(360);
  });
});

describe("keyWidth", () => {
  it("moves the line 16px: left widens a panel after it, right narrows it", () => {
    expect(keyWidth("ArrowLeft", 400, 360, 638, "after")).toBe(416);
    expect(keyWidth("ArrowRight", 400, 360, 638, "after")).toBe(384);
  });

  it("moves the line 16px: right widens a panel before it, left narrows it", () => {
    expect(keyWidth("ArrowRight", 320, 240, 480, "before")).toBe(336);
    expect(keyWidth("ArrowLeft", 320, 240, 480, "before")).toBe(304);
  });

  it("jumps to the narrowest with Home and the widest with End", () => {
    expect(keyWidth("Home", 500, 360, 638, "after")).toBe(360);
    expect(keyWidth("End", 500, 360, 638, "after")).toBe(638);
  });

  it("stops at the limits", () => {
    expect(keyWidth("ArrowRight", 368, 360, 638, "after")).toBe(360);
    expect(keyWidth("ArrowLeft", 630, 360, 638, "after")).toBe(638);
  });

  it("ignores other keys", () => {
    expect(keyWidth("Enter", 400, 360, 638, "after")).toBeUndefined();
  });
});

describe("dragWidth", () => {
  it("grows the panel on the side the line moves away from", () => {
    expect(dragWidth(360, 1000, 800, "after")).toBe(560);
    expect(dragWidth(320, 320, 400, "before")).toBe(400);
  });
});
