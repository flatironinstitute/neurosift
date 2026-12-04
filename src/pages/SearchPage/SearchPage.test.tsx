// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CatalogState } from "./useCatalog";
import SearchPage from "./SearchPage";

const catalog: { state: CatalogState; settled: boolean } = {
  settled: false,
  state: {
    items: [],
    totals: {},
    loading: false,
    loadingMore: false,
    exhausted: true,
    failed: [],
  },
};

vi.mock("./useCatalog", () => ({
  useCatalog: () => ({
    ...catalog.state,
    settled: catalog.settled,
    retry: () => {},
    more: () => {},
  }),
  useTypesIndex: () => ({ index: undefined, failed: false }),
}));
vi.mock("./useRegisterSearchAI", () => ({ default: () => {} }));

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
});
afterEach(() => {
  cleanup();
  catalog.state = { ...catalog.state, semanticError: undefined };
  catalog.settled = false;
});

const open = (search: string) =>
  render(
    <MemoryRouter initialEntries={[`/search${search}`]}>
      <SearchPage width={1440} height={900} />
    </MemoryRouter>,
  );

const LINES = {
  Keywords:
    "Matches your words in titles, descriptions and other details across DANDI, OpenNeuro and EMBER.",
  Meaning:
    "Finds the 20 Dandisets closest in meaning to your words, even when they use different words. Ranked by an AI model.",
  "Neurodata types":
    "Lists Dandisets with an NWB file holding every type you pick, most matching files first.",
};

describe("SearchPage modes", () => {
  it.each([
    ["", "Keywords"],
    ["?q=hippocampus&mode=basic", "Keywords"],
    ["?q=hippocampus&mode=semantic", "Meaning"],
    ["?mode=types", "Neurodata types"],
  ] as const)("opens %s in %s, described under Search by", (search, name) => {
    open(search);
    expect(
      screen.getByRole("radio", { name }).getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen.getByRole("radiogroup", {
        name: "Search by",
        description: LINES[name],
      }),
    ).toBeTruthy();
  });

  it("says Meaning and Neurodata types search DANDI only, under the description", () => {
    open("?q=hippocampus&mode=semantic");
    expect(
      screen.getByText("Searching DANDI only. OpenNeuro and EMBER are hidden."),
    ).toBeTruthy();
    expect(
      screen.getAllByText("Meaning and Neurodata types search DANDI only"),
    ).not.toHaveLength(0);
  });

  it("names the modes by their control names when Meaning fails", () => {
    catalog.state = { ...catalog.state, semanticError: "quota" };
    open("?q=hippocampus&mode=semantic");
    expect(
      screen.getByText(
        "Searching by meaning is unavailable right now, often because of API quota limits. Try Keywords.",
      ),
    ).toBeTruthy();
  });

  it("suggests the other modes by name when nothing matches", () => {
    open("?q=zzzz&only=keywords");
    expect(
      screen.getByText(
        "Check the spelling, try Meaning, or clear the filters.",
      ),
    ).toBeTruthy();
    cleanup();
    open("?q=zzzz&mode=semantic");
    expect(
      screen.getByText("Try fewer words or types, or Keywords."),
    ).toBeTruthy();
  });

  it("asks for types, with no count, before any type is picked, whatever text is left", () => {
    open("?q=hippocampus&mode=types");
    expect(screen.getByText("Pick the types to look for")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/No datasets match/);
    expect(document.body.textContent).not.toMatch(/0 datasets/);
  });

  it("names the picked types when no Dandiset has them", () => {
    open("?q=hippocampus&mode=types&types=Units,ImageSeries");
    expect(
      screen.getByText("No Dandisets have a file with Units and ImageSeries."),
    ).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/hippocampus”/);
  });

  it("never uses the old mode names", () => {
    open("?q=zzzz&mode=types");
    expect(document.body.textContent).not.toMatch(/Basic|Semantic|Contains/);
  });
});

describe("SearchPage meaning fallback", () => {
  const NOTE =
    "No datasets match “sleep spindles” as keywords, so these are the Dandisets closest in meaning. Meaning searches DANDI only.";

  it("switches an empty keyword search to Meaning and says why", async () => {
    catalog.settled = true;
    open("?q=sleep+spindles");
    expect(
      (await screen.findByRole("radio", { name: "Meaning" })).getAttribute(
        "aria-checked",
      ),
    ).toBe("true");
    expect(screen.getByText(NOTE, { exact: false })).toBeTruthy();
  });

  it("stays on Keywords once people choose it", () => {
    catalog.settled = true;
    open("?q=sleep+spindles&mode=semantic&from=keywords");
    fireEvent.click(
      screen.getByRole("button", { name: "Search keywords only" }),
    );
    expect(
      screen
        .getByRole("radio", { name: "Keywords" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect(screen.queryByText(NOTE, { exact: false })).toBeNull();
  });
});

describe("SearchPage while results load", () => {
  afterEach(() => {
    catalog.state = { ...catalog.state, loading: false };
  });

  it("says what it is looking for, not a count of 0", () => {
    catalog.state = { ...catalog.state, loading: true };
    open("?q=mouse");
    expect(screen.getByText("Searching for “mouse”…")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/0 datasets/);
  });

  it("fills the list's space with skeleton rows", () => {
    catalog.state = { ...catalog.state, loading: true };
    open("?q=mouse");
    expect(
      document.querySelectorAll(".ns-skeleton-row").length,
    ).toBeGreaterThan(20);
  });
});
