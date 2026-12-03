import { describe, expect, it } from "vitest";
import { MIN_FRAME, frameSize } from "./frameSize";

const video = { imageWidth: 400, imageHeight: 438 };

describe("frameSize", () => {
  it("fills the height when the row is wide", () => {
    const s = frameSize({
      rowWidth: 1000,
      sideWidth: 200,
      maxHeight: 540,
      ...video,
    });
    expect(s.height).toBe(540);
    expect(s.width).toBe(Math.floor((540 * 400) / 438));
  });

  it("fills the width beside Orientation when the row is narrow", () => {
    const s = frameSize({
      rowWidth: 600,
      sideWidth: 200,
      maxHeight: 900,
      ...video,
    });
    expect(s.width).toBe(400);
    expect(s.height).toBe(438);
  });

  it("takes the whole row once Orientation wraps below", () => {
    const s = frameSize({
      rowWidth: 400,
      sideWidth: 200,
      maxHeight: 900,
      ...video,
    });
    expect(s.width).toBe(400);
  });

  it("never drops below the minimum", () => {
    const s = frameSize({
      rowWidth: 1000,
      sideWidth: 200,
      maxHeight: 50,
      ...video,
    });
    expect(s.height).toBe(MIN_FRAME);
  });

  it("is square before the image size is known", () => {
    const s = frameSize({
      rowWidth: 1000,
      sideWidth: 0,
      maxHeight: 500,
      imageWidth: 0,
      imageHeight: 0,
    });
    expect(s).toEqual({ width: 500, height: 500 });
  });
});
