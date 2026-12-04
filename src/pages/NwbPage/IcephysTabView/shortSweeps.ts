// Sweeps too short to draw: some files' sweep tables point at 1 sample of each
// recording (#626), which leaves the charts as empty axes.

type TraceLength = { t: ArrayLike<number>; seriesLength?: number };
type SweepLengths = { response: TraceLength; stimulus: TraceLength | null };

export type ShortSweeps = {
  /** Longest sweep, in samples (0 or 1). */
  samples: number;
  /** Length of the referenced recordings, when they all share one. */
  seriesLength: number | null;
};

/** Reports when no loaded sweep has 2 or more samples on either side, else null. */
export function findShortSweeps(sweeps: SweepLengths[]): ShortSweeps | null {
  if (sweeps.length === 0) return null;
  let samples = 0;
  const lengths = new Set<number | undefined>();
  for (const sw of sweeps) {
    for (const side of [sw.response, sw.stimulus]) {
      if (!side) continue;
      if (side.t.length >= 2) return null;
      samples = Math.max(samples, side.t.length);
    }
    lengths.add(sw.response.seriesLength);
  }
  const [only] = lengths;
  const seriesLength =
    lengths.size === 1 && only !== undefined && only > samples ? only : null;
  return { samples, seriesLength };
}

/** Title and body for the empty state shown in place of the charts. */
export function shortSweepsMessage({ samples, seriesLength }: ShortSweeps): {
  title: string;
  body: string;
} {
  const title =
    samples === 0
      ? "The sweeps here are empty"
      : "Each sweep here is 1 sample long";
  const recording =
    seriesLength === null
      ? "each recording"
      : `each ${seriesLength.toLocaleString("en-US")}-sample recording`;
  const pointsAt =
    samples === 0 ? `no samples of ${recording}` : `1 sample of ${recording}`;
  return {
    title,
    body: `The file’s sweep table points at ${pointsAt}, so there’s nothing to draw. Open the series in Widgets to see the full recording.`,
  };
}
