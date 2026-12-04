import { describe, expect, it } from "vitest";
import { findShortSweeps, shortSweepsMessage } from "./shortSweeps";

const trace = (n: number, seriesLength?: number) => ({
  t: new Float32Array(n),
  seriesLength,
});

describe("findShortSweeps", () => {
  it("flags sweeps that are all 1 sample, with the shared recording length", () => {
    const sweeps = [1, 2, 3].map(() => ({
      response: trace(1, 9765),
      stimulus: trace(1, 2),
    }));
    expect(findShortSweeps(sweeps)).toEqual({
      samples: 1,
      seriesLength: 9765,
    });
  });

  it("leaves normal sweeps alone", () => {
    expect(
      findShortSweeps([{ response: trace(5000), stimulus: trace(5000) }]),
    ).toBeNull();
  });

  it("draws when any one sweep, or any stimulus, has 2 or more samples", () => {
    expect(
      findShortSweeps([
        { response: trace(1), stimulus: null },
        { response: trace(2), stimulus: null },
      ]),
    ).toBeNull();
    expect(
      findShortSweeps([{ response: trace(1), stimulus: trace(300) }]),
    ).toBeNull();
  });

  it("has nothing to say before any sweep has loaded", () => {
    expect(findShortSweeps([])).toBeNull();
  });

  it("drops the recording length when the recordings differ in length", () => {
    expect(
      findShortSweeps([
        { response: trace(1, 100), stimulus: null },
        { response: trace(1, 200), stimulus: null },
      ]),
    ).toEqual({ samples: 1, seriesLength: null });
  });
});

describe("shortSweepsMessage", () => {
  it("names the real counts", () => {
    expect(shortSweepsMessage({ samples: 1, seriesLength: 9765 })).toEqual({
      title: "Each sweep here is 1 sample long",
      body: "The file’s sweep table points at 1 sample of each 9,765-sample recording, so there’s nothing to draw. Open the series in Widgets to see the full recording.",
    });
  });

  it("stays general without a shared length", () => {
    expect(shortSweepsMessage({ samples: 0, seriesLength: null }).title).toBe(
      "The sweeps here are empty",
    );
    expect(
      shortSweepsMessage({ samples: 1, seriesLength: null }).body,
    ).toContain("1 sample of each recording,");
  });
});
