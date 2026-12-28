import { NVSlide, VolumeSliceSource } from "@niivue/niivue";
import { isZarrUrl } from "@remote-h5-file/lib/zarr/zarrUrls";
import { firstSeriesUrl, resolveImageUrl } from "./imageUrl";

/** The plane shown: XY is the one stored, the others are cut through the stack. */
export type Direction = "XY" | "XZ" | "YZ";

// Zarr chunks are often 128 planes deep: enough to keep a view of them, so
// stepping to a neighbouring plane reads nothing new.
const CACHE_BYTES = 512 * 1024 * 1024;

export const openStoredPlanes = async (
  fileUrl: string,
  filename: string,
  signal: AbortSignal,
) => {
  const url = await resolveImageUrl(fileUrl, filename);
  if (!isZarrUrl(filename)) {
    const { TiffSlideSource } = await import("@niivue/nv-ext-tile/tiff");
    return {
      url,
      slide: NVSlide.fromSource(await TiffSlideSource.fromUrl(url, { signal })),
    };
  }
  const { ZarrSlideSource } = await import("@niivue/nv-ext-tile/zarr");
  const open = async (at: string) => ({
    url: at,
    slide: NVSlide.fromSource(
      await ZarrSlideSource.fromUrl(at, { signal, cacheBytes: CACHE_BYTES }),
    ),
  });
  try {
    return await open(url);
  } catch (error) {
    if (signal.aborted) throw error;
    return open(firstSeriesUrl(url)).catch(() => {
      throw /no multiscales/.test(String(error))
        ? new Error("This Zarr has no OME-Zarr metadata describing an image.")
        : error;
    });
  }
};

const NORMAL = { XZ: "y", YZ: "x" } as const;
const IN_PLANE = { x: [1, 2], y: [0, 2], z: [0, 1] } as const;
const MM_PER_NIFTI_UNIT: Record<number, number> = { 2: 1, 3: 1 / 1000 };

/** Cuts through the stored planes at the middle. The caller disposes the volume. */
export const openCut = async (
  url: string,
  direction: Exclude<Direction, "XY">,
  channel: number,
  timepoint: number,
  getWindow: () => [number, number],
  signal: AbortSignal,
) => {
  const { fetchOmeZarrChunkedSource } =
    await import("@niivue/nv-ext-tile/zarr");
  const volume = await fetchOmeZarrChunkedSource(url, {
    channel,
    timepoint,
    cacheBytes: CACHE_BYTES,
    ignoreMissingLevels: true,
  });
  if (signal.aborted) {
    volume.dispose?.();
    throw signal.reason;
  }
  // NiiVue may turn the stored axes for display.
  const stored = volume.zarr.order[NORMAL[direction]];
  const axis = (["x", "y", "z"] as const).find(
    (a) => volume.order[a] === stored,
  );
  const mm = MM_PER_NIFTI_UNIT[(volume.xyztUnits ?? 0) % 8];
  const [u, v] = IN_PLANE[axis ?? "z"].map((i) => volume.levels[0].spacing[i]);
  return new VolumeSliceSource(volume, {
    id: direction, // Shown beside the value under the pointer.
    axis,
    window: getWindow(),
    pixelSpacingMM: mm ? [u * mm, v * mm] : undefined,
  });
};
