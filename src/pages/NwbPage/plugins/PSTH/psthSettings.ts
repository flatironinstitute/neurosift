import type { Setting } from "@shared/shareLink/linkSettings";
import {
  decodeStateFromStateString,
  encodeStateToString,
} from "./PSTHItemView/utils/stateEncoding";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Each unit's chart height for the Chart height setting. Not capped by the
 * view's height: the charts stack in a list that scrolls, and a combined view
 * hands every object a guessed 300px, which made the three settings look alike.
 */
export const CHART_HEIGHT = { small: 300, medium: 600, large: 900 } as const;

/** The PSTH state a link's settings describe, or undefined when it has none. */
export const psthStateFromSettings = (
  p: URLSearchParams,
): string | undefined => {
  const state: Record<string, any> = {};
  let hasAny = false;

  const units = p.get("units");
  if (units) {
    hasAny = true;
    if (units === "all") {
      state.selectedUnitIds = "__all__";
    } else {
      state.selectedUnitIds = units.split(",").map((x) => {
        const n = Number(x);
        return isNaN(n) ? x : n;
      });
    }
  }

  const alignTo = p.get("alignTo");
  if (alignTo) {
    hasAny = true;
    state.alignToVariables = alignTo.split(",");
  }

  const groupBy = p.get("groupBy");
  if (groupBy) {
    hasAny = true;
    state.groupByVariable = groupBy;
  }

  const categories = p.get("categories");
  if (categories) {
    hasAny = true;
    if (categories === "all") {
      state.groupByVariableCategories = undefined;
    } else {
      state.groupByVariableCategories = categories.split(",");
    }
  }

  const wStart = p.get("windowStart");
  const wEnd = p.get("windowEnd");
  if (wStart !== null || wEnd !== null) {
    hasAny = true;
    state.windowRangeStr = { start: wStart || "-0.5", end: wEnd || "1" };
  }

  const sortBy = p.get("sortBy");
  const sortDir = p.get("sortDir");
  if (sortBy) {
    hasAny = true;
    state.sortUnitsByVariable = [sortBy, (sortDir as "asc" | "desc") || "asc"];
  }

  const showRaster = p.get("showRaster");
  const showHist = p.get("showHist");
  const smoothed = p.get("smoothed");
  const numBins = p.get("numBins");
  const plotHeight = p.get("plotHeight");
  if (
    showRaster !== null ||
    showHist !== null ||
    smoothed !== null ||
    numBins !== null ||
    plotHeight !== null
  ) {
    hasAny = true;
    state.prefs = {
      showRaster: showRaster === null ? true : showRaster !== "0",
      showHist: showHist === null ? true : showHist !== "0",
      smoothedHist: smoothed === "1",
      numBins: numBins ? parseInt(numBins) : 50,
      height: plotHeight || "medium",
    };
  }

  if (!hasAny) return undefined;
  return encodeStateToString(state);
};

const PSTH_KEYS = [
  "units",
  "alignTo",
  "groupBy",
  "categories",
  "windowStart",
  "windowEnd",
  "sortBy",
  "sortDir",
  "showRaster",
  "showHist",
  "smoothed",
  "numBins",
  "plotHeight",
];

const LABELS: Record<string, string> = {
  units: "units",
  alignTo: "the alignment",
  groupBy: "the grouping",
  categories: "the grouping",
  windowStart: "the window",
  windowEnd: "the window",
  sortBy: "the sort",
  sortDir: "the sort",
};

/** The PSTH settings that differ from their defaults, for a link. */
export const psthSettings = (stateString: string): Setting[] => {
  const state = decodeStateFromStateString(stateString);
  if (!state) return [];
  const p = new URLSearchParams();

  // Units
  if (state.selectedUnitIds === "__all__") {
    p.set("units", "all");
  } else if (
    Array.isArray(state.selectedUnitIds) &&
    state.selectedUnitIds.length > 0
  ) {
    p.set("units", state.selectedUnitIds.join(","));
  }

  // Align to (default: start_time)
  if (state.alignToVariables && state.alignToVariables.length > 0) {
    const isDefault =
      state.alignToVariables.length === 1 &&
      state.alignToVariables[0] === "start_time";
    if (!isDefault) {
      p.set("alignTo", state.alignToVariables.join(","));
    }
  }

  // Group by
  if (state.groupByVariable) {
    p.set("groupBy", state.groupByVariable);
  }
  if (state.groupByVariable) {
    if (!state.groupByVariableCategories) {
      p.set("categories", "all");
    } else if (state.groupByVariableCategories.length > 0) {
      p.set("categories", state.groupByVariableCategories.join(","));
    }
  }

  // Window range (default: -0.5 to 1)
  if (state.windowRangeStr) {
    if (state.windowRangeStr.start !== "-0.5")
      p.set("windowStart", state.windowRangeStr.start);
    if (state.windowRangeStr.end !== "1")
      p.set("windowEnd", state.windowRangeStr.end);
  }

  // Sort (default direction: asc)
  if (state.sortUnitsByVariable) {
    p.set("sortBy", state.sortUnitsByVariable[0]);
    if (state.sortUnitsByVariable[1] !== "asc") {
      p.set("sortDir", state.sortUnitsByVariable[1]);
    }
  }

  // Prefs (only write non-defaults)
  if (state.prefs) {
    if (!state.prefs.showRaster) p.set("showRaster", "0");
    if (!state.prefs.showHist) p.set("showHist", "0");
    if (state.prefs.smoothedHist) p.set("smoothed", "1");
    if (state.prefs.numBins !== 50)
      p.set("numBins", String(state.prefs.numBins));
    if (state.prefs.height !== "medium")
      p.set("plotHeight", state.prefs.height);
  }

  return PSTH_KEYS.map((key) => ({
    key,
    value: p.get(key) ?? "",
    default: "",
    label: LABELS[key] ?? "the plot options",
  }));
};
