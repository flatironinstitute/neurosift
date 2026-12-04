import { describe, expect, it } from "vitest";
import {
  sizeFromImageSeriesShape,
  sizeFromImageShape,
  sizeFromPixelMask,
} from "./planeImageSize";

describe("sizeFromImageShape", () => {
  it("reads a grayscale image", () => {
    expect(sizeFromImageShape([512, 256])).toEqual([512, 256]);
  });
  it("reads a color image", () => {
    expect(sizeFromImageShape([512, 256, 3])).toEqual([512, 256]);
    expect(sizeFromImageShape([512, 256, 4])).toEqual([512, 256]);
  });
  it("rejects other shapes", () => {
    expect(sizeFromImageShape([512])).toBeUndefined();
    expect(sizeFromImageShape([10, 512, 256])).toBeUndefined();
  });
});

describe("sizeFromImageSeriesShape", () => {
  it("skips the frame axis", () => {
    expect(sizeFromImageSeriesShape([1, 512, 256])).toEqual([512, 256]);
    expect(sizeFromImageSeriesShape([1, 512, 256, 30])).toEqual([512, 256]);
  });
  it("rejects shapes without image axes", () => {
    expect(sizeFromImageSeriesShape([100])).toBeUndefined();
    expect(sizeFromImageSeriesShape([100, 2])).toBeUndefined();
  });
});

describe("sizeFromPixelMask", () => {
  it("fits the largest x and y", () => {
    expect(
      sizeFromPixelMask([
        [31, 50, 0.1],
        [510, 2, 0.5],
        [0, 300, 1],
      ]),
    ).toEqual([511, 301]);
  });
  it("is undefined without points", () => {
    expect(sizeFromPixelMask([])).toBeUndefined();
  });
});
