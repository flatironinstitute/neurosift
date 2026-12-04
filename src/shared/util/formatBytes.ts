const UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];

export const formatBytes = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  // Stay within the units: under 1 B is still bytes, and the largest unit takes anything bigger.
  const i = Math.min(
    Math.max(Math.floor(Math.log(bytes) / Math.log(k)), 0),
    UNITS.length - 1,
  );
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${UNITS[i]}`;
};
