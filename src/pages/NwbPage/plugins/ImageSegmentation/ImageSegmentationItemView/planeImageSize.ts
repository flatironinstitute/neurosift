/** Image size as [x, y], the order pixel_mask uses for its points. */
export type PlaneImageSize = [number, number];

/** An Image dataset: (x, y) grayscale, or (x, y, 3|4) color. */
export const sizeFromImageShape = (
  shape: number[],
): PlaneImageSize | undefined => {
  if (shape.length === 2) return [shape[0], shape[1]];
  if (shape.length === 3 && (shape[2] === 3 || shape[2] === 4))
    return [shape[0], shape[1]];
  return undefined;
};

/** An ImageSeries data dataset: (frames, x, y) or (frames, x, y, z). */
export const sizeFromImageSeriesShape = (
  shape: number[],
): PlaneImageSize | undefined => {
  if (shape.length === 3 || shape.length === 4) return [shape[1], shape[2]];
  return undefined;
};

/** Smallest image holding every (x, y, weight) point of a pixel_mask. */
export const sizeFromPixelMask = (
  points: ArrayLike<ArrayLike<number>>,
): PlaneImageSize | undefined => {
  if (points.length === 0) return undefined;
  let maxX = 0;
  let maxY = 0;
  for (let i = 0; i < points.length; i++) {
    maxX = Math.max(maxX, points[i][0]);
    maxY = Math.max(maxY, points[i][1]);
  }
  return [maxX + 1, maxY + 1];
};
