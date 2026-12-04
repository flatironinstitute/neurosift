import { useMemo } from "react";

export type TimeTick = {
  value: number;
  label: string;
  major: boolean;
  xPixelPosition: number;
};

// Each scale labels its ticks in absolute seconds, the same as the Plotly view, so a tick
// reads correctly even when no coarser tick is in sight. Decimals follow the scale.
type TickUnit = {
  secondsPerTick: number;
  countPerLargerUnit: number;
  decimals: number;
};

const tickUnits: TickUnit[] = [
  { secondsPerTick: 0.001, countPerLargerUnit: 10, decimals: 3 },
  { secondsPerTick: 0.01, countPerLargerUnit: 10, decimals: 2 },
  { secondsPerTick: 0.1, countPerLargerUnit: 10, decimals: 1 },
  { secondsPerTick: 1, countPerLargerUnit: 10, decimals: 0 },
  { secondsPerTick: 10, countPerLargerUnit: 6, decimals: 0 },
  { secondsPerTick: 60, countPerLargerUnit: 10, decimals: 0 },
  { secondsPerTick: 60 * 10, countPerLargerUnit: 6, decimals: 0 },
  { secondsPerTick: 60 * 60, countPerLargerUnit: 6, decimals: 0 },
  { secondsPerTick: 60 * 60 * 6, countPerLargerUnit: 4, decimals: 0 },
  { secondsPerTick: 60 * 60 * 24, countPerLargerUnit: 10, decimals: 0 },
  { secondsPerTick: 60 * 60 * 24 * 10, countPerLargerUnit: 10000, decimals: 0 },
];

// Ticks closer than this are too many to read.
const MIN_PIXELS_PER_TICK = 50;
// The axis labels use the canvas default font (10px sans-serif): about 6px per character,
// plus a gap, so a scale is skipped when its labels would run into each other.
const PIXELS_PER_LABEL_CHARACTER = 6;
const LABEL_GAP_PIXELS = 12;

export const formatTickLabel = (seconds: number, decimals: number) =>
  `${(Object.is(seconds, -0) ? 0 : seconds).toFixed(decimals)} s`;

export const computeTimeTicks = (
  width: number,
  startTimeSec: number,
  endTimeSec: number,
  timeToPixel: (t: number) => number,
): TimeTick[] => {
  if (endTimeSec <= startTimeSec) return [];
  const ret: TimeTick[] = [];
  const pixelsPerSecond = width / (endTimeSec - startTimeSec);
  // iterate over the defined tick scales and populate individual ticks of the appropriate scale.
  for (const u of tickUnits) {
    // pixels/second * seconds/tick = pixels/tick
    const pixelsPerTick = pixelsPerSecond * u.secondsPerTick;
    if (pixelsPerTick <= MIN_PIXELS_PER_TICK) continue; // ignore scales which would have too many ticks

    const firstTickInRange = Math.ceil(startTimeSec / u.secondsPerTick);
    const lastTickInRange = Math.floor(endTimeSec / u.secondsPerTick);
    const widestLabel = Math.max(
      formatTickLabel(firstTickInRange * u.secondsPerTick, u.decimals).length,
      formatTickLabel(lastTickInRange * u.secondsPerTick, u.decimals).length,
    );
    if (
      pixelsPerTick <
      widestLabel * PIXELS_PER_LABEL_CHARACTER + LABEL_GAP_PIXELS
    )
      continue; // labels this long would overlap
    // A tick scale is major if it passes a minimum width or if there's fewer than 5 ticks at that scale.
    const major = pixelsPerTick > 200 || lastTickInRange - firstTickInRange < 5;

    for (
      let tickNumber = firstTickInRange;
      tickNumber <= lastTickInRange;
      tickNumber++
    ) {
      // skip ticks which would be represented by the next-larger scale
      if (tickNumber % u.countPerLargerUnit === 0) continue;

      const v = tickNumber * u.secondsPerTick;
      ret.push({
        value: v,
        label: formatTickLabel(v, u.decimals),
        major,
        xPixelPosition: timeToPixel(v),
      });
    }
  }
  return ret;
};

export const useTimeTicks = (
  width: number,
  startTimeSec: number | undefined,
  endTimeSec: number | undefined,
  timeToPixel: (t: number) => number,
) => {
  return useMemo(() => {
    if (startTimeSec === undefined || endTimeSec === undefined) return [];
    return computeTimeTicks(width, startTimeSec, endTimeSec, timeToPixel);
  }, [startTimeSec, endTimeSec, timeToPixel, width]);
};
