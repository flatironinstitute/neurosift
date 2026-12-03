// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AppBar } from "./AppBar";
import { Breadcrumbs } from "./Breadcrumbs";
import { ObjectPath } from "./ObjectPath";

let narrow = false;
beforeAll(() => {
  window.matchMedia = ((query: string) => ({
    matches: narrow,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
});
afterEach(() => {
  cleanup();
  narrow = false;
});

describe("AppBar", () => {
  const setup = () =>
    render(
      <AppBar
        homeHref="/"
        logo={<img src="/logo.png" alt="" />}
        actions={[
          { label: "Guide", href: "/guide", icon: "help" },
          {
            label: "GitHub",
            href: "https://github.com/",
            icon: "logo--github",
            iconOnly: true,
            external: true,
          },
          {
            label: "Settings",
            href: "/settings",
            icon: "settings",
            iconOnly: true,
          },
          { label: "Open in v1", href: "https://v1.neurosift.app" },
        ]}
      />,
    );

  it("is the page's banner, with the name linking home and no React warnings", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    setup();
    const banner = screen.getByRole("banner");
    const home = within(banner).getByRole("link", { name: "Neurosift" });
    expect(home.getAttribute("href")).toBe("/");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("shows a drawn wordmark in place of the typed name, and the link keeps the name", () => {
    render(
      <AppBar
        homeHref="/"
        logo={<img src="/mark.svg" alt="" />}
        wordmark={<span data-testid="wordmark" />}
        actions={[]}
      />,
    );
    const home = screen.getByRole("link", { name: "Neurosift" });
    expect(within(home).getByTestId("wordmark")).toBeTruthy();
    expect(home.querySelector(".ns-app-bar-name")).toBeNull();
    expect(home.querySelector(".ns-visually-hidden")?.textContent).toBe(
      "Neurosift",
    );
  });

  it("gives every action a name, visible or not, and opens external links in a new tab", () => {
    setup();
    expect(
      screen.getByRole("link", { name: "Guide" }).getAttribute("href"),
    ).toBe("/guide");
    expect(screen.getByRole("link", { name: "Settings" })).toBeTruthy();
    const github = screen.getByRole("link", { name: "GitHub" });
    expect(github.getAttribute("target")).toBe("_blank");
    expect(github.getAttribute("rel")).toBe("noopener noreferrer");
    expect(screen.getByRole("link", { name: "Open in v1" })).toBeTruthy();
  });

  it("shows collapsing actions as icon-only, still named, when the window is narrow", () => {
    narrow = true;
    render(
      <AppBar
        homeHref="/"
        logo={<img src="/logo.png" alt="" />}
        actions={[
          { label: "Guide", href: "/guide", icon: "help", collapses: true },
        ]}
      />,
    );
    const guide = screen.getByRole("link", { name: "Guide" });
    expect(guide.getAttribute("aria-label")).toBe("Guide");
    expect(guide.querySelector(".ns-visually-hidden")).toBeTruthy();
  });

  it("keeps the label visible when the window is wide", () => {
    render(
      <AppBar
        homeHref="/"
        logo={<img src="/logo.png" alt="" />}
        actions={[
          { label: "Guide", href: "/guide", icon: "help", collapses: true },
        ]}
      />,
    );
    const guide = screen.getByRole("link", { name: "Guide" });
    expect(guide.getAttribute("aria-label")).toBeNull();
    expect(guide.querySelector(".ns-visually-hidden")).toBeNull();
  });
});

describe("AppBar menus", () => {
  it("renders a menu action as a button that opens a menu, between its neighbours", () => {
    render(
      <AppBar
        homeHref="/"
        logo={<span />}
        actions={[
          { label: "Guide", href: "/guide" },
          {
            label: "Display",
            icon: "light",
            menu: [
              {
                label: "Theme",
                items: [{ label: "Dark", checked: false, onSelect: () => {} }],
              },
            ],
          },
          { label: "Settings", href: "/settings" },
        ]}
      />,
    );
    const names = [
      ...screen
        .getByRole("banner")
        .querySelectorAll("a, button:not([role^=menuitem])"),
    ].map((el) => el.getAttribute("aria-label") ?? el.textContent);
    expect(names.slice(1)).toEqual(["Guide", "Display", "Settings"]);
    expect(
      screen
        .getByRole("button", { name: "Display" })
        .getAttribute("aria-haspopup"),
    ).toBe("menu");
  });
});

describe("Breadcrumbs", () => {
  const ITEMS = [
    { label: "DANDI", href: "/dandi?search=memory" },
    { label: "000673 · Control of working memory", href: "/dandiset/000673" },
    { label: "sub-1", href: "/dandiset/000673?folder=sub-1", code: true },
    { label: "sub-1_ses-1_ecephys+image.nwb", code: true },
  ];

  it("is a labelled navigation landmark with an ordered list", () => {
    render(<Breadcrumbs items={ITEMS} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });

  it("links every level above the current page, which is named but not a link", () => {
    render(<Breadcrumbs items={ITEMS} />);
    expect(
      screen.getAllByRole("link").map((a) => a.getAttribute("href")),
    ).toEqual([
      "/dandi?search=memory",
      "/dandiset/000673",
      "/dandiset/000673?folder=sub-1",
    ]);
    const current = screen.getByText("sub-1_ses-1_ecephys+image.nwb");
    expect(current.closest("a")).toBeNull();
    expect(current.getAttribute("aria-current")).toBe("page");
  });

  it("hides separators from screen readers", () => {
    const { container } = render(<Breadcrumbs items={ITEMS} />);
    for (const svg of container.querySelectorAll("svg"))
      expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("takes its own name, so a page can hold two", () => {
    render(<Breadcrumbs label="Folder" items={ITEMS} />);
    expect(screen.getByRole("navigation", { name: "Folder" })).toBeTruthy();
  });

  it("hands plain clicks to onNavigate and leaves new-tab clicks to the browser", () => {
    const onNavigate = vi.fn();
    render(<Breadcrumbs items={ITEMS} onNavigate={onNavigate} />);
    const link = screen.getByRole("link", { name: "sub-1" });
    expect(fireEvent.click(link)).toBe(false);
    expect(onNavigate).toHaveBeenCalledWith("/dandiset/000673?folder=sub-1");
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(onNavigate).toHaveBeenCalledTimes(1);
  });

  it("can show every level again after a narrow window folds the middle", () => {
    render(<Breadcrumbs items={ITEMS} />);
    const nav = screen.getByRole("navigation");
    const more = screen.getByRole("button", { name: "Show all levels" });
    expect(nav.dataset.expanded).toBeUndefined();
    fireEvent.click(more);
    expect(nav.dataset.expanded).toBe("");
  });
});

describe("ObjectPath", () => {
  it("names the object's type and path, with Copy path and Copy link", () => {
    const onCopyPath = vi.fn();
    const onCopyLink = vi.fn();
    render(
      <ObjectPath
        type="ElectricalSeries"
        path="/acquisition/LFPs"
        onCopyPath={onCopyPath}
        onCopyLink={onCopyLink}
      />,
    );
    expect(screen.getByText("ElectricalSeries")).toBeTruthy();
    expect(screen.getByText("/acquisition/LFPs")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Copy path" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Copy link to this tab" }),
    );
    expect(onCopyPath).toHaveBeenCalledTimes(1);
    expect(onCopyLink).toHaveBeenCalledTimes(1);
  });

  it("lists several paths in one focusable line, with the full list in a tooltip", () => {
    render(
      <ObjectPath
        type="Videos"
        path={["/acquisition/a", "/acquisition/b"]}
        onCopyPath={() => {}}
        onCopyLink={() => {}}
      />,
    );
    const line = screen.getByText("/acquisition/a, /acquisition/b", {
      selector: ".ns-object-path-path",
    });
    expect(line.tabIndex).toBe(0);
    expect(
      screen.getByText("/acquisition/a, /acquisition/b", {
        selector: ".ns-tooltip",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy paths" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Copy path" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Copy link to this tab" }),
    ).toBeTruthy();
  });
});
