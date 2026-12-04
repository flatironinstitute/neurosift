import { describe, expect, it } from "vitest";
import {
  formatTickValue,
  leftMarginForLabelWidth,
  seriesAxisLabel,
} from "./yAxisLabels";

describe("formatTickValue", () => {
  it("keeps the minus sign and drops floating-point noise", () => {
    expect(formatTickValue(-0.00002)).toBe("-0.00002");
    expect(formatTickValue(3 * 0.1)).toBe("0.3");
    expect(formatTickValue(-4 * 0.00001)).toBe("-0.00004");
    expect(formatTickValue(10)).toBe("10");
    expect(formatTickValue(0)).toBe("0");
  });
});

describe("leftMarginForLabelWidth", () => {
  it("keeps the 50px margin for short labels", () => {
    expect(leftMarginForLabelWidth(0)).toBe(50);
    expect(leftMarginForLabelWidth(15)).toBe(50);
  });

  it("widens the margin so long labels clear the axis title", () => {
    expect(leftMarginForLabelWidth(52)).toBe(85);
    expect(leftMarginForLabelWidth(52.4)).toBe(86);
  });
});

describe("seriesAxisLabel", () => {
  it("writes DfOverF as ΔF/F, with its unit", () => {
    expect(seriesAxisLabel("/processing/ophys/DfOverF/DfOverF", "a.u.")).toBe(
      "ΔF/F (a.u.)",
    );
  });

  it("keeps other series' names, and drops a missing unit", () => {
    expect(
      seriesAxisLabel(
        "/processing/ophys/Fluorescence/RoiResponseSeries",
        "lumens",
      ),
    ).toBe("RoiResponseSeries (lumens)");
    expect(
      seriesAxisLabel("/processing/ophys/Fluorescence/Calcium", "n.a."),
    ).toBe("Calcium");
    expect(seriesAxisLabel("/processing/ophys/Fluorescence/Calcium")).toBe(
      "Calcium",
    );
  });
});
