/** How far an arrow key moves a resize handle. */
export const RESIZE_STEP = 16;

/** Which side of the handle the panel it resizes sits on: before is to its left, after to its right. */
export type ResizeSide = "before" | "after";

/** A width kept between min and max; when the room left is under min, min wins. */
export const clampWidth = (width: number, min: number, max: number) =>
  Math.max(min, Math.min(Math.max(min, max), width));

/** The width a key gives: arrows move the line 16px, Home and End jump to the narrowest and widest. */
export function keyWidth(
  key: string,
  width: number,
  min: number,
  max: number,
  side: ResizeSide,
): number | undefined {
  // Moving the line toward the panel narrows it.
  const left = side === "before" ? -RESIZE_STEP : RESIZE_STEP;
  const next = {
    ArrowLeft: width + left,
    ArrowRight: width - left,
    Home: min,
    End: max,
  }[key];
  return next === undefined ? undefined : clampWidth(next, min, max);
}

/** The width after dragging the line from startX to x, before clamping. */
export const dragWidth = (
  start: number,
  startX: number,
  x: number,
  side: ResizeSide,
) => (side === "before" ? start + x - startX : start - (x - startX));
