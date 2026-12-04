import type { ExternalVideoCandidate } from "./externalVideoUtils";

/** Videos whose start times differ by more than this can't share one clock. */
export const START_TOLERANCE_SEC = 0.25;

/**
 * A video with no frame times has no length until it loads, so its end is its
 * start. One that never loads (say, an AVI) stays that way.
 */
export const hasKnownLength = (video: ExternalVideoCandidate) =>
  video.endTime > video.startTime;

/**
 * Why a video can't join the ones shown, or undefined if it can. A video of
 * unknown length is left out of the overlap check, so it never blocks others.
 */
export const compatibilityProblem = (
  candidate: ExternalVideoCandidate,
  shown: ExternalVideoCandidate[],
): string | undefined => {
  for (const item of shown) {
    if (Math.abs(candidate.startTime - item.startTime) > START_TOLERANCE_SEC)
      return `Start time differs by more than ${START_TOLERANCE_SEC.toFixed(2)} s`;
    if (!hasKnownLength(candidate) || !hasKnownLength(item)) continue;
    const overlapStart = Math.max(candidate.startTime, item.startTime);
    const overlapEnd = Math.min(candidate.endTime, item.endTime);
    if (!(overlapEnd > overlapStart))
      return "No overlapping session-time range";
  }
  return undefined;
};

/**
 * The session times every shown video covers. Videos of unknown length are
 * left out unless no shown video has a length yet.
 */
export const sessionWindowOf = (shown: ExternalVideoCandidate[]) => {
  const sized = shown.filter(hasKnownLength);
  const videos = sized.length > 0 ? sized : shown;
  if (videos.length === 0) return undefined;
  return {
    start: Math.max(...videos.map((v) => v.startTime)),
    end: Math.min(...videos.map((v) => v.endTime)),
  };
};

/** The video that drives the clock: the first shown one with a length. */
export const clockLeader = (shown: ExternalVideoCandidate[]) =>
  shown.find(hasKnownLength) ?? shown[0];

/** The tab opens on one video, preferring one with frame times. */
export const defaultSelection = (candidates: ExternalVideoCandidate[]) => {
  const first = candidates.find(hasKnownLength) ?? candidates[0];
  return first ? [first.path] : [];
};
