import { afterEach, describe, expect, it, vi } from "vitest";
import { firstSeriesUrl, resolveImageUrl } from "./imageUrl";

// The real module starts a worker, which Node has none of.
vi.mock("@hdf5Interface", () => ({ isDandiAssetUrl: () => true }));

const ASSET = "https://api.dandiarchive.org/api/assets/d3e205a4/";
const STORE =
  "https://dandiarchive.s3.amazonaws.com/zarr/c3418ed4-de7e-4c37-9bab-f7da215f90e7/";

afterEach(() => vi.unstubAllGlobals());

describe("resolveImageUrl", () => {
  it("takes a DANDI Zarr's store from the asset metadata, not /download/", async () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    const fetch = vi.fn(async () =>
      Response.json({ contentUrl: [`${ASSET}download/`, STORE] }),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await resolveImageUrl(`${ASSET}download/`, "a.ome.zarr")).toBe(
      `${STORE}?source=neurosift`,
    );
    expect(fetch).toHaveBeenCalledWith(ASSET, expect.anything());
  });
});

it("finds the first series inside a store without losing the query", () => {
  expect(firstSeriesUrl(`${STORE}?source=neurosift`)).toBe(
    `${STORE}0/?source=neurosift`,
  );
});
