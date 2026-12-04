// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ChatDock } from "./ChatDock";
import { chatEmbedSrc, linkFolder, useChatOpen } from "./chatState";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});

// jsdom has no modal dialogs or popovers; these stand in for them, as in Dialog.test.
beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});

const Search = () => {
  const { pathname, search } = useLocation();
  return (
    <output>{pathname.startsWith("/nwb") ? pathname + search : search}</output>
  );
};
const Toggle = () => {
  const [open, setOpen] = useChatOpen();
  return (
    <button type="button" onClick={() => setOpen(!open)}>
      Toggle Chat
    </button>
  );
};

const FILE = "sub-1/sub-1_ses-1_ecephys+image.nwb";

const setup = (search: string, width = 1440, assetPath?: string) => {
  const widths: number[] = [];
  const page = assetPath ? "/nwb" : "/dandiset/000673";
  render(
    <MemoryRouter initialEntries={[`${page}${search}`]}>
      <ChatDock
        width={width}
        dandisetId="000673"
        version="draft"
        assetPath={assetPath}
      >
        {(pageWidth) => {
          widths.push(pageWidth);
          return <Toggle />;
        }}
      </ChatDock>
      <Search />
    </MemoryRouter>,
  );
  return { widths };
};

const ORIGIN = new URL(chatEmbedSrc("000673", "draft")).origin;
const fromChat = (data: object, title = "Chat about Dandiset 000673") => {
  const frame = screen.getByTitle(title) as HTMLIFrameElement;
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { source: "neurosift-chat", ...data },
        origin: ORIGIN,
        source: frame.contentWindow,
      }),
    );
  });
};

describe("ChatDock", () => {
  it("opens Chat beside the page, keeps it in the address, and narrows the page", () => {
    const { widths } = setup("?location=sub-1");
    expect(screen.queryByRole("complementary", { name: "Sift AI" })).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Chat about this dataset" }),
    );
    expect(screen.getByRole("complementary", { name: "Sift AI" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe(
      "?location=sub-1&chat=open",
    );
    expect(widths[widths.length - 1]).toBe(1440 - 360);
    const frame = screen.getByTitle("Chat about Dandiset 000673");
    expect(frame.getAttribute("src")).toContain("dandisetId=000673");
    expect(frame.getAttribute("src")).toContain("embed=1");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("status").textContent).toBe("?location=sub-1");
  });

  it("hides the floating button while Chat is open, and Close gives it focus", () => {
    setup("");
    fireEvent.click(
      screen.getByRole("button", { name: "Chat about this dataset" }),
    );
    expect(
      screen.queryByRole("button", { name: "Chat about this dataset" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Chat about this dataset" }),
    );
  });

  it("keeps focus where it is when Chat is closed some other way", () => {
    setup("?chat=open");
    fireEvent.click(screen.getByRole("button", { name: "Toggle Chat" }));
    expect(
      screen.getByRole("button", { name: "Chat about this dataset" }),
    ).not.toBe(document.activeElement);
  });

  it("slides over the page on narrow windows", () => {
    const { widths } = setup("?chat=open", 1024);
    expect(screen.getByRole("dialog", { name: "Sift AI" })).toBeTruthy();
    expect(widths[widths.length - 1]).toBe(1024);
  });

  it("enables New chat and Open in full page once the chat says where it lives", () => {
    setup("?chat=open");
    const newChat = screen.getByRole("button", { name: "New chat" });
    expect((newChat as HTMLButtonElement).disabled).toBe(true);
    fromChat({ type: "chat", href: `${ORIGIN}/qp/chat/abc`, empty: false });
    expect((newChat as HTMLButtonElement).disabled).toBe(false);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    fireEvent.click(screen.getByRole("button", { name: "Open in full page" }));
    expect(open).toHaveBeenCalledWith(
      `${ORIGIN}/qp/chat/abc`,
      "_blank",
      "noopener",
    );
    open.mockRestore();
  });

  it("opens a linked NWB file's folder in Files, and other links in a tab", () => {
    setup("?chat=open");
    fromChat({
      type: "open-link",
      href: "https://neurosift.app/nwb?dandisetId=000673&dandisetVersion=draft&path=sub-3/sub-3_ses-1_ecephys+image.nwb",
    });
    expect(screen.getByRole("status").textContent).toBe(
      "?chat=open&location=sub-3",
    );
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    fromChat({
      type: "open-link",
      href: "https://neurosift.app/dandiset/000021",
    });
    expect(open).toHaveBeenCalledWith(
      "https://neurosift.app/dandiset/000021",
      "_blank",
      "noopener",
    );
    open.mockRestore();
  });

  it("ignores messages that don't come from the chat's frame", () => {
    setup("?chat=open");
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: {
            source: "neurosift-chat",
            type: "chat",
            href: "x",
            empty: false,
          },
          origin: ORIGIN,
        }),
      );
    });
    expect(
      (screen.getByRole("button", { name: "New chat" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});

describe("Resizing Sift AI", () => {
  const handle = () =>
    screen.getByRole("separator", { name: "Resize Sift AI" });

  it("widens with the keyboard, narrowing the page, and remembers the width", () => {
    const { widths } = setup("?chat=open");
    expect(handle().getAttribute("aria-valuenow")).toBe("360");
    // 1440px less the 320px the page keeps by default.
    expect(handle().getAttribute("aria-valuemax")).toBe("1120");
    fireEvent.keyDown(handle(), { key: "ArrowLeft" });
    expect(handle().getAttribute("aria-valuenow")).toBe("376");
    expect(widths[widths.length - 1]).toBe(1440 - 376);
    expect(localStorage.getItem("neurosift-sift-ai-width")).toBe("376");
    cleanup();
    setup("?chat=open");
    expect(handle().getAttribute("aria-valuenow")).toBe("376");
  });

  it("goes back to 360px on double-click", () => {
    localStorage.setItem("neurosift-sift-ai-width", "560");
    const { widths } = setup("?chat=open");
    expect(widths[widths.length - 1]).toBe(1440 - 560);
    fireEvent.doubleClick(handle());
    expect(handle().getAttribute("aria-valuenow")).toBe("360");
    expect(localStorage.getItem("neurosift-sift-ai-width")).toBe("360");
  });

  it("slides over narrow windows at 360px, with no handle", () => {
    localStorage.setItem("neurosift-sift-ai-width", "560");
    const { widths } = setup("?chat=open", 1024);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(widths[widths.length - 1]).toBe(1024);
  });
});

describe("Sift AI's theme", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });
  const src = () =>
    new URL(
      screen.getByTitle("Chat about Dandiset 000673").getAttribute("src")!,
    );

  it("opens the chat in the page's theme", () => {
    setup("?chat=open");
    expect(src().searchParams.get("theme")).toBe("light");
    cleanup();
    document.documentElement.dataset.theme = "high-contrast";
    setup("?chat=open");
    expect(src().searchParams.get("theme")).toBe("high-contrast");
  });

  it("keeps the theme when it reopens a conversation", () => {
    setup("?chat=open");
    fromChat({ type: "chat", href: `${ORIGIN}/qp/chat/abc`, empty: false });
    cleanup();
    document.documentElement.dataset.theme = "dark";
    setup("?chat=open");
    expect(src().pathname).toBe("/qp/chat/abc");
    expect(src().searchParams.get("theme")).toBe("dark");
  });

  it("tells the chat when the theme changes, without reloading it", async () => {
    setup("?chat=open");
    const frame = screen.getByTitle(
      "Chat about Dandiset 000673",
    ) as HTMLIFrameElement;
    const before = frame.getAttribute("src");
    const post = vi.spyOn(frame.contentWindow!, "postMessage");
    await act(async () => {
      document.documentElement.dataset.theme = "dark";
      await Promise.resolve();
    });
    expect(post).toHaveBeenCalledWith(
      { source: "neurosift-host", type: "theme", theme: "dark" },
      ORIGIN,
    );
    expect(frame.getAttribute("src")).toBe(before);
  });
});

describe("ChatDock on an NWB file's page", () => {
  const fileTitle = "Chat about sub-1_ses-1_ecephys+image.nwb";

  it("offers Sift AI about this file, and starts a new chat from the file", () => {
    setup("", 1440, FILE);
    fireEvent.click(
      screen.getByRole("button", { name: "Chat about this file" }),
    );
    const src = screen.getByTitle(fileTitle).getAttribute("src")!;
    expect(new URL(src).searchParams.get("assetPath")).toBe(FILE);
    expect(new URL(src).searchParams.get("dandisetId")).toBe("000673");
  });

  it("carries the conversation from the Dandiset page to its files", () => {
    setup("?chat=open");
    fromChat({
      type: "chat",
      href: `${ORIGIN}/qp/chat/abc?app=dandiset-explorer&dandisetId=000673`,
      empty: false,
    });
    cleanup();
    setup("?chat=open", 1440, FILE);
    const src = new URL(screen.getByTitle(fileTitle).getAttribute("src")!);
    expect(src.pathname).toBe("/qp/chat/abc");
    expect(src.searchParams.get("embed")).toBe("1");
  });

  it("forgets the conversation after New chat, so the file starts its own", () => {
    setup("?chat=open");
    fromChat({ type: "chat", href: `${ORIGIN}/qp/chat/abc`, empty: false });
    fromChat({ type: "chat", href: `${ORIGIN}/qp/chat`, empty: true });
    cleanup();
    setup("?chat=open", 1440, FILE);
    const src = new URL(screen.getByTitle(fileTitle).getAttribute("src")!);
    expect(src.searchParams.get("assetPath")).toBe(FILE);
  });

  it("never opens a remembered address from anywhere but the chat", () => {
    sessionStorage.setItem(
      "neurosift-sift-ai-chat:000673@draft",
      "https://example.org/qp/chat/abc",
    );
    setup("?chat=open", 1440, FILE);
    const src = new URL(screen.getByTitle(fileTitle).getAttribute("src")!);
    expect(src.origin).toBe(ORIGIN);
    expect(src.searchParams.get("assetPath")).toBe(FILE);
  });

  it("opens another file of this Dandiset with Sift AI still open", () => {
    setup("?chat=open", 1440, FILE);
    fromChat(
      {
        type: "open-link",
        href: "https://neurosift.app/nwb?dandisetId=000673&dandisetVersion=draft&path=sub-3/sub-3_ses-1_ecephys+image.nwb",
      },
      fileTitle,
    );
    expect(screen.getByRole("status").textContent).toBe(
      "/nwb?dandisetId=000673&dandisetVersion=draft&path=sub-3/sub-3_ses-1_ecephys+image.nwb&chat=open",
    );
  });
});

describe("linkFolder", () => {
  it("finds an NWB file's folder in this Dandiset only", () => {
    const nwb = (id: string, path: string) =>
      `https://neurosift.app/nwb?dandisetId=${id}&dandisetVersion=draft&path=${path}`;
    expect(linkFolder(nwb("000673", "sub-1/ses-1/a.nwb"), "000673")).toBe(
      "sub-1/ses-1",
    );
    expect(linkFolder(nwb("000673", "a.nwb"), "000673")).toBe("");
    expect(linkFolder(nwb("000021", "sub-1/a.nwb"), "000673")).toBeUndefined();
    expect(linkFolder("not a link", "000673")).toBeUndefined();
  });
});
