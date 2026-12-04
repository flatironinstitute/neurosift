import type { PlaneTransform } from "../ImageSegmentation/ImageSegmentationItemView/planeTransform";

export type Orientation = PlaneTransform;

const PARTS: [keyof Orientation, string][] = [
  ["xyswap", "swap"],
  ["xflip", "flipx"],
  ["yflip", "flipy"],
];

/** The link's orient= value, such as "swap,flipy"; empty when nothing is turned. */
export const encodeOrientation = (o: Orientation): string =>
  PARTS.filter(([key]) => o[key])
    .map(([, word]) => word)
    .join(",");

/** Reads orient= back; unknown words are ignored. */
export const decodeOrientation = (value: string | null): Orientation => {
  const words = new Set((value ?? "").split(","));
  return {
    xyswap: words.has("swap"),
    xflip: words.has("flipx"),
    yflip: words.has("flipy"),
  };
};

/** The drawn size of a W × H image: swapping x and y swaps the two. */
export const orientedSize = (W: number, H: number, o: Orientation) =>
  o.xyswap ? { width: H, height: W } : { width: W, height: H };

/**
 * The source pixel (index into a W-wide, row-major image) drawn at (x, y) in
 * the oriented image. Flips apply to the drawn image, after the swap.
 */
export const sourcePixel = (
  x: number,
  y: number,
  W: number,
  H: number,
  o: Orientation,
): number => {
  const { width, height } = orientedSize(W, H, o);
  const ox = o.xflip ? width - 1 - x : x;
  const oy = o.yflip ? height - 1 - y : y;
  const [sx, sy] = o.xyswap ? [oy, ox] : [ox, oy];
  return sx + sy * W;
};
