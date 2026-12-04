import type { ExternalVideoCandidate } from "./externalVideoUtils";

/**
 * The last frame's time from starting_time and rate. A video in an external
 * file stores no frames here, so its length is unknown until the video loads:
 * the end is the start, never before it.
 */
export const uniformEndTime = (
  startTime: number,
  rate: number,
  frames: number,
) => (frames > 1 ? startTime + (frames - 1) / rate : startTime);

/** A video whose file gives no length runs as long as the video itself. */
export const withVideoLength = (
  video: ExternalVideoCandidate,
  duration: number,
): ExternalVideoCandidate =>
  video.endTime > video.startTime || !Number.isFinite(duration) || duration <= 0
    ? video
    : { ...video, endTime: video.startTime + duration, lengthFromVideo: true };
