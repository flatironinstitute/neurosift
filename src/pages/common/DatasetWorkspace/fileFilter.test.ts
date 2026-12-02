import { describe, expect, it } from "vitest";
import {
  folderMatches,
  matchRanges,
  matchesPath,
  parseFilter,
  searchGlob,
  typingValue,
  valuesIn,
} from "./fileFilter";

const photo =
  "sub-I38/ses-SPIM/micr/sub-I38_ses-SPIM_sample-BrocaAreaS01_acq-AfterClearing_photo.jpg";
const mip =
  "derivatives/sub-I38/ses-SPIM/micr/mip/sub-I38_ses-SPIM_sample-BrocaAreaS05_stain-NeuN_SPIM_mip.jpg";
const dandiLayout = "sub-anm369962/sub-anm369962_ses-20170309.nwb";

describe("parseFilter", () => {
  it("reads known keys and leaves anything else as words", () => {
    expect(parseFilter("  ses:SPIM  photo Modality:micr foo:bar ")).toEqual([
      { key: "ses", value: "SPIM" },
      { value: "photo" },
      { key: "modality", value: "micr" },
      { value: "foo:bar" },
    ]);
  });
});

describe("matchesPath", () => {
  it("matches a key in a folder or in a file name", () => {
    const terms = parseFilter("ses:20170309");
    expect(matchesPath(dandiLayout, terms)).toBe(true);
    expect(matchesPath("sub-x/ses-20170309/a.nwb", terms)).toBe(true);
  });

  it("matches a value whole, not the start of a longer one", () => {
    expect(matchesPath("sub-1_run-10_x.nwb", parseFilter("run:1"))).toBe(false);
    expect(matchesPath("sub-1_run-1_x.nwb", parseFilter("run:1"))).toBe(true);
  });

  it("ignores case", () => {
    expect(matchesPath(photo, parseFilter("SES:spim PHOTO"))).toBe(true);
  });

  it("needs every term", () => {
    expect(matchesPath(photo, parseFilter("modality:micr suffix:.jpg"))).toBe(
      true,
    );
    expect(matchesPath(mip, parseFilter("modality:micr suffix:.jpg"))).toBe(
      true,
    );
    expect(matchesPath(photo, parseFilter("modality:anat suffix:.jpg"))).toBe(
      false,
    );
  });

  it("reads suffix: as a file ending or a BIDS suffix", () => {
    expect(matchesPath(photo, parseFilter("suffix:photo"))).toBe(true);
    expect(matchesPath(mip, parseFilter("suffix:photo"))).toBe(false);
    expect(matchesPath(mip, parseFilter("suffix:mip"))).toBe(true);
  });

  it("only counts modality: as a folder", () => {
    expect(matchesPath("sub-1/micr", parseFilter("modality:micr"))).toBe(false);
  });

  it("finds a key with no value yet anywhere it's used", () => {
    expect(matchesPath(photo, parseFilter("stain:"))).toBe(false);
    expect(matchesPath(mip, parseFilter("stain:"))).toBe(true);
  });
});

describe("folderMatches", () => {
  it("lets a matching folder stand for its files", () => {
    expect(folderMatches("sub-I38/ses-SPIM", parseFilter("ses:SPIM"))).toBe(
      true,
    );
    expect(folderMatches("sub-I38/ses-SPIM", parseFilter("SPIM"))).toBe(true);
    expect(folderMatches("sub-I38", parseFilter("ses:SPIM"))).toBe(false);
  });

  it("never does for a file ending", () => {
    expect(
      folderMatches("sub-I38/ses-SPIM", parseFilter("ses:SPIM suffix:.jpg")),
    ).toBe(false);
  });
});

describe("matchRanges", () => {
  it("marks each match in a name, merged", () => {
    const name = "sub-I38_ses-SPIM_photo.jpg";
    expect(matchRanges(name, parseFilter("ses:SPIM"), false)).toEqual([
      [8, 16],
    ]);
    expect(matchRanges(name, parseFilter("photo suffix:.jpg"), false)).toEqual([
      [17, 26],
    ]);
  });

  it("marks a folder whose name is the value", () => {
    expect(matchRanges("micr", parseFilter("modality:micr"), true)).toEqual([
      [0, 4],
    ]);
    expect(matchRanges("ses-SPIM", parseFilter("ses:SPIM"), true)).toEqual([
      [0, 8],
    ]);
  });
});

describe("searchGlob", () => {
  it("sends the most telling term", () => {
    expect(searchGlob(parseFilter("photo ses:SPIM"))).toBe("*ses-SPIM*");
    expect(searchGlob(parseFilter("modality:micr suffix:.jpg"))).toBe("*.jpg");
    expect(searchGlob(parseFilter("suffix:photo"))).toBe("*_photo*");
    expect(searchGlob(parseFilter("modality:micr"))).toBe("*micr/*");
    expect(searchGlob([])).toBeUndefined();
  });
});

describe("valuesIn", () => {
  it("finds a key's values in folders and file names", () => {
    expect(valuesIn(photo, "ses")).toEqual(["SPIM"]);
    expect(valuesIn(mip, "stain")).toEqual(["NeuN"]);
    expect(valuesIn(photo, "modality")).toEqual(["micr"]);
  });
});

describe("typingValue", () => {
  it("notices a key at the cursor", () => {
    expect(typingValue("photo ses:SP")).toEqual({ key: "ses", value: "SP" });
    expect(typingValue("ses:SPIM photo")).toBeUndefined();
    expect(typingValue("foo:bar")).toBeUndefined();
  });
});
