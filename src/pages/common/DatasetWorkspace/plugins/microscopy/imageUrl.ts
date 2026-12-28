import { isDandiAssetUrl, resolveDatasetFileUrl } from "@hdf5Interface";
import { isZarrUrl } from "@remote-h5-file/lib/zarr/zarrUrls";
import { addRequestWatermark } from "../../../../../util/requestWatermark";
import { sendWithApiKey } from "../../../../util/apiKeys";

/**
 * The address to read an image's bytes from. DANDI answers 400 to a Zarr's
 * /download/, so its store comes from the asset's metadata.
 */
export const resolveImageUrl = async (
  url: string,
  filename: string,
): Promise<string> => {
  if (!isZarrUrl(filename)) return resolveDatasetFileUrl(url);
  if (!isDandiAssetUrl(url)) return addRequestWatermark(url);
  const metadataUrl = url.replace(/download\/?$/, "");
  const { response, status } = await sendWithApiKey(metadataUrl, (headers) =>
    fetch(metadataUrl, { headers }),
  );
  if (!response.ok)
    throw new Error(`The archive answered ${status} for this image.`);
  const { contentUrl } = (await response.json()) as { contentUrl?: string[] };
  const store = contentUrl?.find(isZarrUrl);
  if (!store) throw new Error("The archive lists no Zarr store for this file.");
  return addRequestWatermark(store.replace(/\/?$/, "/"));
};

/** The image folder of a bioformats2raw store, whose root holds only a list of images. */
export const firstSeriesUrl = (storeUrl: string) =>
  storeUrl.replace(/\/?(?=\?|$)/, "/0/");
