import { describe, expect, it } from "vitest";
import {
  RoiHitMap,
  parseHexColor,
  pointerToPixel,
  selectionOverlay,
} from "./roiSelection";

const box = { left: 100, top: 50, width: 200, height: 100 };

describe("pointerToPixel", () => {
  it("maps a pointer through the canvas's drawn box", () => {
    // A 20 × 10 canvas drawn at 10× scale.
    expect(pointerToPixel(100, 50, box, 20, 10)).toEqual({ x: 0, y: 0 });
    expect(pointerToPixel(155, 75, box, 20, 10)).toEqual({ x: 5, y: 2 });
    expect(pointerToPixel(299.9, 149.9, box, 20, 10)).toEqual({ x: 19, y: 9 });
  });

  it("follows zoom and pan, which only move and scale the box", () => {
    const zoomed = { left: -400, top: -300, width: 2000, height: 1000 };
    expect(pointerToPixel(0, 0, zoomed, 20, 10)).toEqual({ x: 4, y: 3 });
  });

  it("is nothing outside the picture", () => {
    expect(pointerToPixel(99, 60, box, 20, 10)).toBeUndefined();
    expect(pointerToPixel(300, 60, box, 20, 10)).toBeUndefined();
    expect(pointerToPixel(150, 150, box, 20, 10)).toBeUndefined();
    expect(pointerToPixel(0, 0, { ...box, width: 0 }, 20, 10)).toBeUndefined();
  });
});

describe("RoiHitMap", () => {
  const map = new RoiHitMap(4, 3);
  // ROI 0: a 2 × 2 square; ROI 1 overlaps its corner and draws on top.
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ])
    map.add(0, x, y, x + 10, y + 20);
  map.add(1, 1, 1, 11, 21);
  map.add(1, 2, 1, 12, 21);

  it("finds the topmost ROI at a pixel", () => {
    expect(map.roiAt(0, 0)).toBe(0);
    expect(map.roiAt(1, 1)).toBe(1);
    expect(map.roiAt(2, 1)).toBe(1);
  });

  it("is nothing on the background or off the canvas", () => {
    expect(map.roiAt(3, 2)).toBeUndefined();
    expect(map.roiAt(-1, 0)).toBeUndefined();
    expect(map.roiAt(4, 0)).toBeUndefined();
  });

  it("counts pixels and finds the center in image pixels", () => {
    expect(map.stats(0)).toEqual({ pixels: 4, x: 10.5, y: 20.5 });
    expect(map.stats(1)).toEqual({ pixels: 2, x: 11.5, y: 21 });
    expect(map.stats(2)).toBeUndefined();
  });

  it("counts pixels drawn off the canvas but can't hit them", () => {
    const edge = new RoiHitMap(2, 2);
    edge.add(0, 1, 1, 1, 1);
    edge.add(0, 2, 1, 2, 1);
    expect(edge.stats(0)).toEqual({ pixels: 2, x: 1.5, y: 1 });
    expect(edge.pixelsOf(0)).toEqual([3]);
  });
});

describe("parseHexColor", () => {
  it("reads token colors with and without alpha", () => {
    expect(parseHexColor(" #ffffff")).toEqual([255, 255, 255, 255]);
    expect(parseHexColor("#00000099")).toEqual([0, 0, 0, 153]);
  });

  it("is transparent for anything else", () => {
    expect(parseHexColor("")).toEqual([0, 0, 0, 0]);
    expect(parseHexColor("rgb(0 0 0)")).toEqual([0, 0, 0, 0]);
  });
});

describe("selectionOverlay", () => {
  it("dims everything but the mask and rings it", () => {
    const map = new RoiHitMap(5, 5);
    map.add(7, 2, 2, 2, 2);
    const dim = [0, 0, 0, 153] as const;
    const ring = [255, 255, 255, 255] as const;
    const out = selectionOverlay(map, 7, [...dim], [...ring], 1);
    const at = (x: number, y: number) =>
      Array.from(out.slice((y * 5 + x) * 4, (y * 5 + x) * 4 + 4));
    expect(at(2, 2)).toEqual([0, 0, 0, 0]);
    expect(at(1, 1)).toEqual([...ring]);
    expect(at(3, 2)).toEqual([...ring]);
    expect(at(0, 0)).toEqual([...dim]);
    expect(at(4, 2)).toEqual([...dim]);
  });
});
