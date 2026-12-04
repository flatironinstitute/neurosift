import TimeScrollView2 from "@shared/component-time-scroll-view-2/TimeScrollView2";
import { useTimeScrollView2 } from "@shared/component-time-scroll-view-2/useTimeScrollView2";
import { useTimeRange } from "@shared/context-timeseries-selection-2";
import { timeSelectionBarHeight } from "@shared/TimeseriesSelectionBar/TimeseriesSelectionBar";
import { FunctionComponent, useEffect, useMemo, useState } from "react";
import { usePlotTheme } from "@shared/plotTheme";
import { plotColors, readableOn } from "@shared/plotColors";

type Props = {
  width: number;
  height: number;
  labels: string[] | undefined;
  allDistinctLabels: string[];
  startTimes: number[];
  stopTimes: number[];
};

const gridlineOpts = {
  hideX: false,
  hideY: true,
};

const yAxisInfo = {
  showTicks: false,
  yMin: undefined,
  yMax: undefined,
};

// The Time window bar above the chart zooms and pans; v2's corner icons would repeat it.
const hideToolbar = true;
const showTimeseriesToolbar = false; // Hide the magnifying glass controls

const NwbTimeIntervalsWidget: FunctionComponent<Props> = ({
  width,
  height,
  labels,
  allDistinctLabels,
  startTimes,
  stopTimes,
}) => {
  const [canvasElement, setCanvasElement] = useState<
    HTMLCanvasElement | undefined
  >();
  const { plotTheme } = usePlotTheme();
  const colors = plotColors(plotTheme);

  // We don't need to initialize the time range here as it's already initialized in the parent component
  // and we want to maintain the same time range when switching between views
  const { visibleStartTimeSec, visibleEndTimeSec } = useTimeRange();

  const { canvasWidth, canvasHeight, margins } = useTimeScrollView2({
    width,
    height: height - timeSelectionBarHeight,
    hideToolbar,
  });

  const timeToPixel = useMemo(
    () => (t: number) => {
      if (visibleStartTimeSec === undefined) return 0;
      if (visibleEndTimeSec === undefined) return 0;
      return (
        margins.left +
        ((t - visibleStartTimeSec) /
          (visibleEndTimeSec - visibleStartTimeSec)) *
          (canvasWidth - margins.left - margins.right)
      );
    },
    [
      visibleStartTimeSec,
      visibleEndTimeSec,
      canvasWidth,
      margins.left,
      margins.right,
    ],
  );

  const colorForLabel = useMemo(
    () => (label: string) => {
      const index = allDistinctLabels.indexOf(label);
      const color = lightColors[index % lightColors.length];
      return plotTheme === "dark" ? readableOn(color, colors.surface) : color;
    },
    [allDistinctLabels, plotTheme, colors.surface],
  );

  const fracPositionForLabel = useMemo(
    () => (label: string) => {
      const index = allDistinctLabels.indexOf(label);
      return (index + 0.5) / allDistinctLabels.length;
    },
    [allDistinctLabels],
  );

  useEffect(() => {
    if (!canvasElement) return;
    if (visibleStartTimeSec === undefined) return;
    if (visibleEndTimeSec === undefined) return;
    const ctx = canvasElement.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    const y1 = margins.top + 20;
    const y2 = canvasHeight - margins.bottom - 20;

    let timer = Date.now();

    let canceled = false;

    (async () => {
      for (const pass of [1, 2]) {
        for (let i = 0; i < startTimes.length; i++) {
          const elapsed = Date.now() - timer;
          if (elapsed > 20) {
            // take a break so we don't block the UI
            await new Promise((r) => setTimeout(r, 1));
            timer = Date.now();
          }
          if (canceled) return;
          const x1 = timeToPixel(startTimes[i]);
          const x2 = timeToPixel(stopTimes[i]);

          if (x2 < 0) continue;
          if (x1 > canvasWidth) continue;

          const rect = [x1, y1, x2 - x1, y2 - y1];

          if (pass === 1) {
            ctx.fillStyle = labels
              ? colorForLabel(labels[i])
              : colors.gridMajor;
            ctx.fillRect(rect[0], rect[1], rect[2], rect[3]);
          }

          if (pass === 2 && labels) {
            // draw text in the center mid of the rect
            const text = labels[i];
            ctx.textBaseline = "middle";
            ctx.textAlign = "center";
            // The text sits on the colored block, so it takes the opposite end of the palette.
            ctx.fillStyle = plotTheme === "dark" ? colors.surface : colors.mark;
            ctx.font = `16px sans-serif`;
            const yPos = y1 + (y2 - y1) * fracPositionForLabel(labels[i]);
            ctx.fillText(text, rect[0] + rect[2] / 2, yPos);
          }
        }
      }
    })();

    return () => {
      canceled = true;
    };
  }, [
    canvasElement,
    canvasWidth,
    canvasHeight,
    visibleStartTimeSec,
    visibleEndTimeSec,
    startTimes,
    stopTimes,
    timeToPixel,
    margins,
    labels,
    colorForLabel,
    fracPositionForLabel,
    plotTheme,
    colors,
  ]);

  return (
    <TimeScrollView2
      width={width}
      height={height}
      onCanvasElement={setCanvasElement}
      gridlineOpts={gridlineOpts}
      yAxisInfo={yAxisInfo}
      hideToolbar={hideToolbar}
      showTimeseriesToolbar={showTimeseriesToolbar} // Hide the magnifying glass controls
      showTimeSelectionBar={false} // Hide the time selection bar since we have controls in the parent component
    />
  );
};

const lightColors: string[] = [
  "#afa",
  "#faf",
  "#0af",
  "#fa0",
  "#ffa",
  "#aff",
  "#f0f",
  "#ff0",
  "#0ff",
  "#faa",
  "#aaf",
];

export default NwbTimeIntervalsWidget;
