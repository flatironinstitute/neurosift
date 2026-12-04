/* eslint-disable @typescript-eslint/no-explicit-any */
import { FunctionComponent, useEffect, useMemo, useState } from "react";
import PSTHHistWidget from "./PSTHHistWidget";
import { PSTHPrefs, PSTHTrialAlignedSeriesMode } from "./types";
import PSTHRasterWidget from "./PSTHRasterWidget";
import { RoiClient } from "./ROIClient";
import TrialAlignedSeriesWidget from "./TrialAlignedSeriesWidget";
import { DirectSpikeTrainsClient } from "./DirectSpikeTrainsClient";
import { getHdf5DatasetData } from "@hdf5Interface";
import { usePlotTheme } from "@shared/plotTheme";
import { plotColors, readableOn } from "@shared/plotColors";

type Props = {
  width: number;
  height: number;
  nwbUrl: string;
  path: string;
  spikeTrainsClient: DirectSpikeTrainsClient | undefined;
  roiClient: RoiClient | undefined;
  unitId: string | number;
  trialIndices: number[] | null | undefined;
  alignToVariables: string[];
  groupByVariable: string;
  groupByVariableCategories: string[] | undefined;
  windowRange: { start: number; end: number };
  prefs: PSTHPrefs;
  mode: PSTHTrialAlignedSeriesMode;
};

const PSTHUnitWidget: FunctionComponent<Props> = ({
  width,
  height,
  nwbUrl,
  path,
  spikeTrainsClient,
  roiClient,
  unitId,
  trialIndices,
  alignToVariables,
  groupByVariable,
  groupByVariableCategories,
  windowRange,
  prefs,
  mode,
}) => {
  const topBarHeight = 40;
  const groupLegendWidth = groupByVariable ? 100 : 0;
  const W = (width - groupLegendWidth) / (alignToVariables.length || 1);

  const [spikeTrain, setSpikeTrain] = useState<number[] | undefined>(undefined);
  useEffect(() => {
    if (mode !== "psth") return;
    if (!spikeTrainsClient) {
      setSpikeTrain(undefined);
      return;
    }
    let canceled = false;
    const canceler: { onCancel: (() => void)[] } = { onCancel: [] };
    const load = async () => {
      const st = await spikeTrainsClient.getUnitSpikeTrain(unitId, {
        canceler,
      });
      if (canceled) return;
      setSpikeTrain(st);
    };
    load();
    return () => {
      canceled = true;
      canceler.onCancel.forEach((c) => c());
    };
  }, [spikeTrainsClient, unitId, mode]);

  const [roiData, setRoiData] = useState<number[] | undefined>(undefined);
  useEffect(() => {
    if (mode !== "time-aligned-series") return;
    if (!roiClient) {
      setRoiData(undefined);
      return;
    }
    let canceled = false;
    const load = async () => {
      await roiClient.waitForLoaded();
      if (canceled) return;
      if (!roiClient.roiData) return;
      const d = roiClient.roiData[unitId as number];
      setRoiData(d);
    };
    load();
    return () => {
      canceled = true;
    };
  }, [roiClient, mode, unitId]);
  const [roiTimestamps, setRoiTimestamps] = useState<number[] | undefined>(
    undefined,
  );
  useEffect(() => {
    if (mode !== "time-aligned-series") return;
    if (!roiClient) {
      setRoiTimestamps(undefined);
      return;
    }
    let canceled = false;
    const load = async () => {
      await roiClient.waitForLoaded();
      if (canceled) return;
      setRoiTimestamps(roiClient.roiTimestamps);
    };
    load();
    return () => {
      canceled = true;
    };
  }, [roiClient, mode]);

  return (
    <div style={{ position: "absolute", width, height, overflow: "hidden" }}>
      <hr />
      <div
        style={{
          position: "absolute",
          width,
          height: topBarHeight,
          fontSize: 16,
          fontWeight: "bold",
          marginLeft: 5,
          marginTop: 2,
        }}
      >
        {mode === "psth" ? "Unit" : "ROI"} {unitId}
      </div>
      {groupLegendWidth > 0 && (
        <div
          className="legend-container"
          style={{
            position: "absolute",
            width: groupLegendWidth,
            height: height - topBarHeight,
            top: topBarHeight,
            left: width - groupLegendWidth,
            overflow: "hidden",
          }}
        >
          <PSTHGroupLegend
            width={groupLegendWidth}
            height={height - topBarHeight}
            nwbUrl={nwbUrl}
            path={path}
            groupByVariable={groupByVariable}
            groupByVariableCategories={groupByVariableCategories}
            mode={mode}
          />
        </div>
      )}
      {(mode === "psth" && spikeTrain) ||
      (mode === "time-aligned-series" && roiData) ? (
        alignToVariables.map((alignToVariable, i) => (
          <div
            className="align-to-widget-container"
            key={alignToVariable}
            style={{
              position: "absolute",
              width: W,
              height: height - topBarHeight,
              top: topBarHeight,
              left: i * W,
            }}
          >
            {
              <PSTHUnitAlignToWidget
                width={W}
                height={height - topBarHeight}
                nwbUrl={nwbUrl}
                path={path}
                spikeTrain={spikeTrain}
                roiData={roiData}
                roiTimestamps={roiTimestamps}
                valueLabel={roiClient?.valueLabel}
                unitId={unitId}
                trialIndices={trialIndices}
                alignToVariable={alignToVariable}
                groupByVariable={groupByVariable}
                groupByVariableCategories={groupByVariableCategories}
                windowRange={windowRange}
                prefs={prefs}
                mode={mode}
              />
            }
          </div>
        ))
      ) : (
        <div
          style={{
            position: "absolute",
            width,
            height: height - topBarHeight,
            top: topBarHeight,
          }}
        >
          {mode === "psth" ? (
            <>Loading spike train...</>
          ) : mode === "time-aligned-series" ? (
            <>Loading series...</>
          ) : (
            <></>
          )}
        </div>
      )}
    </div>
  );
};

type PSTHUnitAlignToWidgetProps = {
  width: number;
  height: number;
  nwbUrl: string;
  path: string;
  spikeTrain?: number[];
  roiData?: number[];
  roiTimestamps?: number[];
  /** What the trial-aligned series measures, such as "ΔF/F (a.u.)". */
  valueLabel?: string;
  unitId: string | number;
  trialIndices: number[] | null | undefined;
  alignToVariable: string;
  groupByVariable: string;
  groupByVariableCategories: string[] | undefined;
  windowRange: { start: number; end: number };
  prefs: PSTHPrefs;
  mode: PSTHTrialAlignedSeriesMode;
};

const PSTHUnitAlignToWidget: FunctionComponent<PSTHUnitAlignToWidgetProps> = ({
  width,
  height,
  nwbUrl,
  path,
  spikeTrain,
  roiData,
  roiTimestamps,
  valueLabel,
  // unitId,
  trialIndices,
  alignToVariable,
  groupByVariable,
  groupByVariableCategories,
  windowRange,
  prefs,
  mode,
}) => {
  const { plotTheme } = usePlotTheme();
  const [alignToTimes, setAlignToTimes] = useState<number[] | undefined>(
    undefined,
  );
  useEffect(() => {
    let canceled = false;
    const load = async () => {
      const times = await getHdf5DatasetData(
        nwbUrl,
        path + "/" + alignToVariable,
        {},
      );
      if (!times) throw Error(`Unable to load ${path}/${alignToVariable}`);
      if (canceled) return;
      const times2 = Array.from(times);
      setAlignToTimes(times2);
    };
    load();
    return () => {
      canceled = true;
    };
  }, [nwbUrl, path, alignToVariable, trialIndices]);

  const [groupByValues, setGroupByValues] = useState<any[] | undefined>(
    undefined,
  );
  useEffect(() => {
    if (!groupByVariable) return;
    let canceled = false;
    const load = async () => {
      const vals = await getHdf5DatasetData(
        nwbUrl,
        path + "/" + groupByVariable,
        {},
      );
      if (!vals) throw Error(`Unable to load ${path}/${groupByVariable}`);
      if (canceled) return;
      setGroupByValues(Array.from(vals));
    };
    load();
    return () => {
      canceled = true;
    };
  }, [nwbUrl, path, groupByVariable, spikeTrain]);

  useEffect(() => {
    if (!groupByVariable && alignToTimes) {
      setGroupByValues(alignToTimes.map(() => undefined));
    }
  }, [groupByVariable, alignToTimes]);

  const trials:
    | { times: number[]; roiValues?: number[]; group: any }[]
    | undefined = useMemo(() => {
    if (!alignToTimes) return undefined;
    if (!groupByValues) return undefined;
    const t1 = windowRange.start;
    const t2 = windowRange.end;
    const ret: { times: number[]; roiValues?: number[]; group: any }[] = [];
    let i1 = 0;
    for (let iTrial = 0; iTrial < alignToTimes.length; iTrial++) {
      if (mode === "psth") {
        if (!spikeTrain) return undefined;
        while (
          i1 < spikeTrain.length &&
          spikeTrain[i1] < alignToTimes[iTrial] + t1
        ) {
          i1++;
        }
        let i2 = i1;
        while (
          i2 < spikeTrain.length &&
          spikeTrain[i2] < alignToTimes[iTrial] + t2
        ) {
          i2++;
        }
        ret.push({
          times: spikeTrain.slice(i1, i2).map((t) => t - alignToTimes[iTrial]),
          group: groupByValues[iTrial],
        });
      } else if (mode === "time-aligned-series") {
        if (!roiData) return undefined;
        if (!roiTimestamps) return undefined;
        while (
          i1 < roiTimestamps.length &&
          roiTimestamps[i1] < alignToTimes[iTrial] + t1
        ) {
          i1++;
        }
        let i2 = i1;
        while (
          i2 < roiTimestamps.length &&
          roiTimestamps[i2] < alignToTimes[iTrial] + t2
        ) {
          i2++;
        }
        ret.push({
          times: roiTimestamps
            .slice(i1, i2)
            .map((t) => t - alignToTimes[iTrial]),
          roiValues: roiData.slice(i1, i2),
          group: groupByValues[iTrial],
        });
      }
    }
    return ret;
  }, [
    alignToTimes,
    spikeTrain,
    roiData,
    roiTimestamps,
    mode,
    windowRange,
    groupByValues,
  ]);

  const groups: { group: any; color: string }[] | undefined = useMemo(() => {
    if (!trials) return undefined;
    const vals = trials.map((t) => t.group);
    const uniqueVals = Array.from(new Set(vals));
    uniqueVals.sort();
    const uniqueVals2 = groupByVariableCategories
      ? uniqueVals.filter((v) => groupByVariableCategories.includes(v + ""))
      : uniqueVals;
    const lighterMode = mode === "time-aligned-series";
    return uniqueVals2.map((val, i) => ({
      group: val,
      color: groupColorForIndex(i, lighterMode, plotTheme),
    }));
  }, [trials, groupByVariableCategories, mode, plotTheme]);

  const filteredTrials = useMemo(() => {
    if (!trials) return trials;
    if (!trialIndices) return trials;
    const trialIndicesSet = new Set(trialIndices);
    return trials.filter((_trial, i) => trialIndicesSet.has(i));
  }, [trials, trialIndices]);

  const sortedFilteredTrials = useMemo(() => {
    if (!filteredTrials) return undefined;
    if (!groups) return undefined;
    const ret: { times: number[]; group: any }[] = [];
    groups.forEach((group) => {
      filteredTrials
        .filter((trial) => trial.group === group.group)
        .forEach((trial) => {
          ret.push(trial);
        });
    });
    return ret;
  }, [filteredTrials, groups]);

  if (!alignToTimes) {
    return <div>Loading alignment times...</div>;
  }

  if (!groupByValues) {
    return <div>Loading group values</div>;
  }

  if (!trials) {
    if (!roiData) {
      return <div>Loading roi data...</div>;
    }
    if (!roiTimestamps) {
      return <div>Loading roi timestamps...</div>;
    }
    if (!groupByValues) {
      return <div>Loading group values...</div>;
    }
    return <div>Loading trials...</div>;
  }

  if (!groups) {
    return <div>Loading groups...</div>;
  }

  if (!filteredTrials) {
    return <div>Loading filtered trials...</div>;
  }

  if (!sortedFilteredTrials) {
    return <div>Loading sorted filtered trials...</div>;
  }

  const titleHeight = 20;
  const rasterWidgetHeight = prefs.showRaster
    ? prefs.showHist
      ? (height - titleHeight) / 2
      : height - titleHeight
    : 0;
  const histWidgetHeight =
    prefs.showHist && mode === "psth"
      ? height - titleHeight - rasterWidgetHeight
      : 0;

  return (
    <div style={{ position: "absolute", width, height }}>
      <div
        className="align-to-variable"
        style={{
          position: "absolute",
          width,
          height: titleHeight,
          fontWeight: "bold",
          textAlign: "center",
        }}
      >
        {alignToVariable}
      </div>
      <div
        className="raster-widget-container"
        style={{
          position: "absolute",
          width,
          height: rasterWidgetHeight,
          top: titleHeight,
        }}
      >
        {prefs.showRaster &&
          (mode === "psth" ? (
            <PSTHRasterWidget
              width={width}
              height={rasterWidgetHeight}
              trials={sortedFilteredTrials}
              groups={groups}
              windowRange={windowRange}
              alignmentVariableName={alignToVariable}
              showXAxisLabels={!prefs.showHist} // don't show x axis labels if hist is shown
            />
          ) : mode === "time-aligned-series" ? (
            <TrialAlignedSeriesWidget
              width={width}
              height={rasterWidgetHeight}
              trials={sortedFilteredTrials}
              groups={groups}
              windowRange={windowRange}
              alignmentVariableName={alignToVariable}
              yAxisLabel={valueLabel}
            />
          ) : (
            <></>
          ))}
      </div>
      <div
        className="hist-widget-container"
        style={{
          position: "absolute",
          width,
          height: histWidgetHeight,
          top: titleHeight + rasterWidgetHeight,
        }}
      >
        {prefs.showHist && (
          <PSTHHistWidget
            width={width}
            height={histWidgetHeight}
            trials={sortedFilteredTrials}
            groups={groups}
            windowRange={windowRange}
            alignmentVariableName={alignToVariable}
            prefs={prefs}
          />
        )}
      </div>
    </div>
  );
};

type PSTHGroupLegendProps = {
  width: number;
  height: number;
  nwbUrl: string;
  path: string;
  groupByVariable: string;
  groupByVariableCategories: string[] | undefined;
  mode: PSTHTrialAlignedSeriesMode;
};

const PSTHGroupLegend: FunctionComponent<PSTHGroupLegendProps> = ({
  width,
  height,
  nwbUrl,
  path,
  groupByVariable,
  groupByVariableCategories,
  mode,
}) => {
  const { plotTheme } = usePlotTheme();
  const [values, setValues] = useState<any[] | undefined>(undefined);
  useEffect(() => {
    let canceled = false;
    const load = async () => {
      const vals = await getHdf5DatasetData(
        nwbUrl,
        path + "/" + groupByVariable,
        {},
      );
      if (!vals) throw Error(`Unable to load ${path}/${groupByVariable}`);
      if (canceled) return;
      let vv = Array.from(vals);
      if (groupByVariableCategories) {
        vv = vv.filter((v) => groupByVariableCategories.includes(v + ""));
      }
      setValues(Array.from(vv));
    };
    load();
    return () => {
      canceled = true;
    };
  }, [nwbUrl, path, groupByVariable, groupByVariableCategories]);

  const groups: { group: any; color: string }[] = useMemo(() => {
    const vals = values;
    const uniqueVals = Array.from(new Set(vals));
    uniqueVals.sort();
    const lighterMode = mode === "time-aligned-series";
    return uniqueVals.map((val, i) => ({
      group: val,
      color: groupColorForIndex(i, lighterMode, plotTheme),
    }));
  }, [values, mode, plotTheme]);

  const itemHeight = 20;
  const itemWidth = 20;
  const margin = 5;

  if (!values) {
    return <div>Loading values...</div>;
  }

  return (
    <div style={{ position: "absolute", width, height, overflowY: "auto" }}>
      {groups.map((g, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: itemWidth,
            height: itemHeight,
            top: i * (itemHeight + margin),
            left: 0,
          }}
        >
          <div
            style={{
              position: "absolute",
              width: itemWidth,
              height: itemHeight,
              backgroundColor: g.color,
            }}
          ></div>
          <div
            style={{
              position: "absolute",
              width: itemWidth,
              height: itemHeight,
              paddingLeft: itemWidth + 5,
              paddingTop: 2,
              fontSize: 12,
            }}
          >
            {<GroupLabel group={g} />}
          </div>
        </div>
      ))}
    </div>
  );
};

type GroupLabelProps = {
  group: { group: any; color: string };
};

const GroupLabel: FunctionComponent<GroupLabelProps> = ({ group }) => {
  if (!group) return <></>;
  const value = group.group;
  if (typeof value === "number" || typeof value === "string") {
    return <>{value}</>;
  } else if (typeof value === "boolean" || typeof value === "bigint") {
    // A boolean trials column (e.g. "rewarded") comes back as JS booleans, and a
    // 64-bit integer column can come back as bigints. React renders neither of
    // those directly, so they have to be stringified. Without this the legend
    // fell through to the "?" case below.
    return <>{value.toString()}</>;
  } else if (value && typeof value === "object") {
    if (value._REFERENCE) {
      return <>_REF</>;
    } else {
      return <>_OBJ</>;
    }
  } else {
    // null / undefined / anything else we have no sensible label for
    return <>?</>;
  }
};

const groupColors = [
  "#000000",
  "#ff0000",
  "#008000",
  "#0000ff",
  "#ffa500",
  "#800080",
  "#00ffff",
  "#ff00ff",
  "#ffff00",
  "#ffc0cb",
  "#a52a2a",
  "#808080",
];

const lighterGroupColors = [
  "#cccccc",
  "#ff0000",
  "#00ff00",
  "#0000ff",
  "#ff8800",
  "#8800ff",
  "#00ffff",
  "#ff00ff",
  "#ffff00",
];

/** Light keeps the original group colors; dark swaps the first (black) for the mark color and lifts the rest to 3:1. */
const groupColorForIndex = (
  i: number,
  lighterMode: boolean,
  plotTheme: "light" | "dark",
) => {
  const palette = lighterMode ? lighterGroupColors : groupColors;
  const color = palette[i % palette.length];
  if (plotTheme === "light") return color;
  const colors = plotColors("dark");
  if (!lighterMode && i % palette.length === 0) return colors.mark;
  return readableOn(color, colors.surface);
};

export default PSTHUnitWidget;
