import { clampWidth } from "../../ui/ResizeHandle/resize";

/** --layout-panel-wide in pixels: Sift AI's default and narrowest width. */
export const CHAT_PANEL_WIDTH = 360;

/** The narrowest the files list, or a file's view, gets beside a widened Sift AI. */
export const PAGE_MIN_WIDTH = 320;

/** Where this browser keeps Sift AI's width, across panels, Dandisets and visits. */
export const CHAT_WIDTH_KEY = "neurosift-sift-ai-width";

/** The widest Sift AI gets: what leaves the page beside it pageMin wide, and never under its default. */
export const chatMaxWidth = (width: number, pageMin: number) =>
  Math.max(CHAT_PANEL_WIDTH, width - pageMin);

/** Sift AI's width from the saved one, kept within its limits; anything unreadable is the default. */
export const chatWidth = (saved: unknown, width: number, pageMin: number) =>
  clampWidth(
    typeof saved === "number" && Number.isFinite(saved)
      ? saved
      : CHAT_PANEL_WIDTH,
    CHAT_PANEL_WIDTH,
    chatMaxWidth(width, pageMin),
  );
