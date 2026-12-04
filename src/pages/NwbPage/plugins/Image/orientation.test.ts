import { describe, expect, it } from "vitest";
import {
  decodeOrientation,
  encodeOrientation,
  orientedSize,
  sourcePixel,
} from "./orientation";

const none = { xyswap: false, xflip: false, yflip: false };

// A 3-wide, 2-tall image whose pixels are numbered 0..5, row by row.
const draw = (o: typeof none) => {
  const { width, height } = orientedSize(3, 2, o);
  const rows: number[][] = [];
  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) row.push(sourcePixel(x, y, 3, 2, o));
    rows.push(row);
  }
  return rows;
};

describe("image orientation", () => {
  it("leaves the image as stored by default", () => {
    expect(draw(none)).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
  });

  it("swaps x and y, so the image turns 3 tall by 2 wide", () => {
    expect(draw({ ...none, xyswap: true })).toEqual([
      [0, 3],
      [1, 4],
      [2, 5],
    ]);
  });

  it("flips each axis of the drawn image", () => {
    expect(draw({ ...none, xflip: true })).toEqual([
      [2, 1, 0],
      [5, 4, 3],
    ]);
    expect(draw({ ...none, yflip: true })).toEqual([
      [3, 4, 5],
      [0, 1, 2],
    ]);
    expect(draw({ xyswap: true, xflip: false, yflip: true })).toEqual([
      [2, 5],
      [1, 4],
      [0, 3],
    ]);
  });

  it("writes and reads the link's orient= value", () => {
    expect(encodeOrientation(none)).toBe("");
    const o = { xyswap: true, xflip: false, yflip: true };
    expect(encodeOrientation(o)).toBe("swap,flipy");
    expect(decodeOrientation("swap,flipy")).toEqual(o);
    expect(decodeOrientation("bogus")).toEqual(none);
    expect(decodeOrientation(null)).toEqual(none);
  });
});
