import { describe, expect, it } from "vitest";
import { computeTimeTicks, formatTickLabel } from "./timeTicks";

const ticksFor = (width: number, start: number, end: number) =>
  computeTimeTicks(
    width,
    start,
    end,
    (t) => ((t - start) / (end - start)) * width,
  );

const labels = (width: number, start: number, end: number) =>
  ticksFor(width, start, end)
    .sort((a, b) => a.value - b.value)
    .map((t) => t.label);

describe("time axis ticks", () => {
  it("labels seconds past a minute in full", () => {
    const shown = labels(1000, 118, 132);
    expect(shown).toContain("120 s");
    expect(shown).toContain("121 s");
    expect(shown).toContain("130 s");
    expect(shown).not.toContain("1 s");
    expect(shown).not.toContain("2 min");
  });

  it("labels coarse scales in seconds, not minutes or hours", () => {
    const shown = labels(1000, 0, 4000);
    expect(shown).toContain("600 s");
    expect(shown).toContain("3600 s");
    expect(shown.some((l) => /min|hr|day/.test(l))).toBe(false);
  });

  it("gives sub-second ticks the decimals of their scale", () => {
    const shown = labels(1000, 121.2, 121.35);
    expect(shown).toContain("121.3 s");
    expect(shown).toContain("121.25 s");
    expect(shown.every((l) => /^\d+(\.\d{1,3})? s$/.test(l))).toBe(true);
  });

  it("never prints floating-point leftovers", () => {
    const shown = labels(1000, 0, 1);
    expect(shown).toContain("0.3 s");
    expect(shown.some((l) => l.includes("0000"))).toBe(false);
  });

  it("keeps labels from overlapping deep into a long recording", () => {
    const ticks = ticksFor(400, 3600, 3601).sort((a, b) => a.value - b.value);
    const gaps = ticks
      .slice(1)
      .map((t, i) => t.xPixelPosition - ticks[i].xPixelPosition);
    const widest = Math.max(...ticks.map((t) => t.label.length));
    expect(ticks.length).toBeGreaterThan(0);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(widest * 6);
  });

  it("labels negative times and never shows -0", () => {
    expect(labels(1000, -2.5, 2.5)).toContain("-1 s");
    expect(formatTickLabel(-0, 0)).toBe("0 s");
  });
});
