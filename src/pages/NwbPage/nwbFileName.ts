import { useEffect, useState } from "react";

const DANDI_ASSET_DOWNLOAD_RE =
  /^(https:\/\/[^/]+)\/api\/assets\/([^/?#]+)\/download\/?(?:[?#].*)?$/;

/**
 * If the url is a DANDI (or Ember) asset download url, return the API base url
 * and the asset id. Otherwise return null.
 */
export const parseDandiAssetDownloadUrl = (
  url: string,
): { apiBaseUrl: string; assetId: string } | null => {
  const match = DANDI_ASSET_DOWNLOAD_RE.exec(url);
  if (!match) return null;
  return { apiBaseUrl: match[1], assetId: match[2] };
};

/**
 * Last path segment of a url, decoded, or "" if there is none. Used for urls
 * that are not DANDI asset download urls, where the file name is in the url.
 */
export const fileNameFromUrl = (url: string): string => {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return "";
  }
  const last = pathname.split("/").filter(Boolean).pop() || "";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
};

/**
 * The path of the NWB file in its dandiset (for example
 * "sub-1/sub-1_ses-2_ophys.nwb"), or the file name taken from the url when it
 * is not a DANDI asset. Returns "" while loading or if it cannot be determined.
 */
export const useNwbFilePath = (nwbUrl: string | null | undefined): string => {
  const [result, setResult] = useState<{ url: string; path: string } | null>(
    null,
  );

  useEffect(() => {
    if (!nwbUrl) return;
    const asset = parseDandiAssetDownloadUrl(nwbUrl);
    if (!asset) return;
    let canceled = false;
    (async () => {
      try {
        const response = await fetch(
          `${asset.apiBaseUrl}/api/assets/${asset.assetId}/info/`,
        );
        if (!response.ok) return;
        const data = await response.json();
        if (!canceled && typeof data.path === "string") {
          setResult({ url: nwbUrl, path: data.path });
        }
      } catch {
        // The file name is a convenience, so ignore lookup failures.
      }
    })();
    return () => {
      canceled = true;
    };
  }, [nwbUrl]);

  if (!nwbUrl) return "";
  if (parseDandiAssetDownloadUrl(nwbUrl)) {
    return result && result.url === nwbUrl ? result.path : "";
  }
  return fileNameFromUrl(nwbUrl);
};
