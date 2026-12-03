/** Smallest the frame gets, so a cramped layout still shows a usable image. */
export const MIN_FRAME = 200;
/** Narrowest the frame gets before Orientation wraps below it. */
export const MIN_BESIDE = 320;

type FrameSizeInput = {
  /** Width of the row that holds the frame and the Orientation column. */
  rowWidth: number;
  /** Width of the Orientation column plus the gap before it; 0 when hidden. */
  sideWidth: number;
  /** Height the frame's viewport may take. */
  maxHeight: number;
  /** The image's size in pixels, after the orientation is applied. */
  imageWidth: number;
  imageHeight: number;
};

/**
 * The frame's viewport size: as wide as the row allows beside Orientation, no
 * taller than maxHeight, shaped like the image so Fit fills it.
 */
export function frameSize({
  rowWidth,
  sideWidth,
  maxHeight,
  imageWidth,
  imageHeight,
}: FrameSizeInput) {
  const beside = rowWidth - sideWidth;
  const room = beside >= MIN_BESIDE ? beside : rowWidth;
  const aspect =
    imageWidth > 0 && imageHeight > 0 ? imageWidth / imageHeight : 1;
  const width = Math.min(room, Math.max(maxHeight, MIN_FRAME) * aspect);
  const height = width / aspect;
  return {
    width: Math.floor(Math.max(width, Math.min(MIN_FRAME, room))),
    height: Math.floor(Math.max(height, MIN_FRAME)),
  };
}
