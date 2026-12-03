export const TICK_FONT = "12px sans-serif";
/** Where the rotated y-axis title's baseline sits, from the left edge. */
export const AXIS_TITLE_X = 25;
const MIN_LEFT_MARGIN = 50;
const TITLE_GAP = 2;
const TICK_SPACE = 6;

/** A tick value as text, without floating-point noise like 0.30000000000000004. */
export const formatTickValue = (value: number): string =>
  String(Number(value.toPrecision(12)));

/** Left margin that fits the axis title and the widest tick label. */
export const leftMarginForLabelWidth = (labelWidth: number): number =>
  Math.max(
    MIN_LEFT_MARGIN,
    Math.ceil(AXIS_TITLE_X + TITLE_GAP + labelWidth + TICK_SPACE),
  );

let measureContext: CanvasRenderingContext2D | null | undefined;

/** Width of the widest label in the tick font (estimated where canvas is missing). */
export const measureTickLabels = (labels: string[]): number => {
  if (measureContext === undefined) {
    try {
      measureContext = document.createElement("canvas").getContext("2d");
    } catch {
      measureContext = null;
    }
  }
  const ctx = measureContext;
  if (ctx) ctx.font = TICK_FONT;
  return Math.max(
    0,
    ...labels.map((s) => (ctx ? ctx.measureText(s).width : s.length * 7)),
  );
};
