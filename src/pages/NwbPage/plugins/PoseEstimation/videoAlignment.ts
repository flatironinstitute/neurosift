/**
 * How a video is placed on the session clock, for the view's summary: by its
 * own frame times, or by its start time and frame rate. Null when it has no
 * times at all (the view warns about that separately).
 */
export const videoAlignmentText = (video: {
  startTime: number;
  endTime: number;
  timestamps: ArrayLike<number> | null;
}): string | null =>
  video.timestamps && video.timestamps.length > 0
    ? "aligned by frame times"
    : video.endTime > video.startTime
      ? "aligned by start time and rate"
      : null;
