/** Which ROI covers each canvas pixel, as drawn, and each ROI's size and center in image pixels. */
export class RoiHitMap {
  readonly owner: Int32Array;
  #pixels = new Map<number, number[]>();
  #sums = new Map<number, { n: number; x: number; y: number }>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.owner = new Int32Array(width * height).fill(-1);
  }

  /** One mask pixel: where it was drawn on the canvas, and where it is in the image. Later ROIs draw on top. */
  add(roi: number, canvasX: number, canvasY: number, x: number, y: number) {
    const sum = this.#sums.get(roi) ?? { n: 0, x: 0, y: 0 };
    sum.n += 1;
    sum.x += x;
    sum.y += y;
    this.#sums.set(roi, sum);
    if (
      canvasX < 0 ||
      canvasY < 0 ||
      canvasX >= this.width ||
      canvasY >= this.height
    )
      return;
    const index = canvasY * this.width + canvasX;
    this.owner[index] = roi;
    const pixels = this.#pixels.get(roi) ?? [];
    pixels.push(index);
    this.#pixels.set(roi, pixels);
  }

  /** The topmost ROI at a canvas pixel, if any. */
  roiAt(x: number, y: number): number | undefined {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const roi = this.owner[y * this.width + x];
    return roi < 0 ? undefined : roi;
  }

  /** The canvas pixels an ROI covers, as indices into the canvas. */
  pixelsOf(roi: number): readonly number[] {
    return this.#pixels.get(roi) ?? [];
  }

  /** Mask pixel count and unweighted center, in image pixels. */
  stats(roi: number): { pixels: number; x: number; y: number } | undefined {
    const sum = this.#sums.get(roi);
    if (!sum) return;
    return { pixels: sum.n, x: sum.x / sum.n, y: sum.y / sum.n };
  }
}

type Rect = { left: number; top: number; width: number; height: number };

/** The canvas pixel under a pointer, from the canvas's drawn box, so zoom, pan and CSS scaling all map through. */
export const pointerToPixel = (
  clientX: number,
  clientY: number,
  box: Rect,
  width: number,
  height: number,
): { x: number; y: number } | undefined => {
  if (box.width <= 0 || box.height <= 0) return;
  const x = Math.floor(((clientX - box.left) / box.width) * width);
  const y = Math.floor(((clientY - box.top) / box.height) * height);
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  return { x, y };
};

export type Rgba = [number, number, number, number];

/** A token color, #rrggbb or #rrggbbaa, as 0–255 channels; anything else is transparent. */
export const parseHexColor = (value: string): Rgba => {
  const hex = value.trim();
  if (!/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return [0, 0, 0, 0];
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  return [
    channel(1),
    channel(3),
    channel(5),
    hex.length === 9 ? channel(7) : 255,
  ];
};

/**
 * The selection layer: everything dimmed except the selected mask, which keeps its color inside a ring
 * `ringWidth` pixels wide.
 */
export const selectionOverlay = (
  map: RoiHitMap,
  roi: number,
  dim: Rgba,
  ring: Rgba,
  ringWidth = 2,
): Uint8ClampedArray => {
  const { width, height } = map;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) out.set(dim, i * 4);
  const inMask = new Uint8Array(width * height);
  const pixels = map.pixelsOf(roi);
  for (const index of pixels) inMask[index] = 1;
  for (const index of pixels) {
    const x = index % width;
    const y = (index - x) / width;
    for (let dy = -ringWidth; dy <= ringWidth; dy++) {
      for (let dx = -ringWidth; dx <= ringWidth; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const n = ny * width + nx;
        if (!inMask[n]) out.set(ring, n * 4);
      }
    }
  }
  for (const index of pixels) out.set([0, 0, 0, 0], index * 4);
  return out;
};
