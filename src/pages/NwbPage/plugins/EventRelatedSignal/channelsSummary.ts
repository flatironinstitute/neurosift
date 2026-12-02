/** The Channels section summary; before the series loads the total is unknown, so only the picks are counted. */
export const channelsSummary = (
  numPicked: number,
  numChannels: number | undefined,
): string =>
  numChannels === undefined
    ? `${numPicked} picked`
    : `${numPicked} of ${numChannels}`;
