import { useStoredState } from "@shared/useStoredState";
import { Button, ResizeHandle, Tooltip, useCssVars } from "@ui";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChatPanel } from "./ChatPanel";
import {
  CHAT_DOCK_MIN,
  CHAT_PARAM,
  chatSrc,
  linkFolder,
  rememberChat,
  useChatOpen,
} from "./chatState";
import {
  CHAT_PANEL_WIDTH,
  CHAT_WIDTH_KEY,
  PAGE_MIN_WIDTH,
  chatMaxWidth,
  chatWidth,
} from "./chatWidth";

type ChatDockProps = {
  width: number;
  dandisetId: string;
  version: string;
  /** On an NWB file's page, the file's path in the Dandiset: a new chat starts from it. */
  assetPath?: string;
  /** The narrowest the page may get beside a widened panel, such as the overview plus the files list. */
  pageMinWidth?: number;
  /** The page, laid out at the width the panel leaves it. */
  children: (width: number) => ReactNode;
};

/**
 * A Dandiset page, or one of its NWB files, with Sift AI in a side panel opened from a button floating at the bottom right:
 * docked on wide windows, over the page on narrow ones. The conversation carries from the Dandiset page to its files.
 */
export function ChatDock({
  width,
  dandisetId,
  version,
  assetPath,
  pageMinWidth = PAGE_MIN_WIDTH,
  children,
}: ChatDockProps) {
  const [open, setOpen] = useChatOpen();
  const { search } = useLocation();
  const navigate = useNavigate();
  const docked = width >= CHAT_DOCK_MIN;
  // Docked, the panel takes the width last dragged to; over the page it stays at its default.
  const [saved, setSaved] = useStoredState<number>(
    CHAT_WIDTH_KEY,
    CHAT_PANEL_WIDTH,
  );
  const panelWidth = docked
    ? chatWidth(saved, width, pageMinWidth)
    : CHAT_PANEL_WIDTH;
  const dock = useCssVars<HTMLDivElement>({
    "--chat-dock-panel-width": panelWidth,
  });
  const about = assetPath ? "Chat about this file" : "Chat about this dataset";
  // Read once each time the panel opens, so a new message never reloads it.
  const src = useMemo(
    () => (open ? chatSrc(dandisetId, version, assetPath) : ""),
    [open, dandisetId, version, assetPath],
  );
  const onChat = useCallback(
    (chat: { href: string; empty: boolean }) =>
      rememberChat(dandisetId, version, chat),
    [dandisetId, version],
  );
  const launcher = useRef<HTMLDivElement>(null);
  const closed = useRef(false);

  // Closing Chat brings the floating button back; focus goes to it, not the top of the page.
  useEffect(() => {
    if (open || !closed.current) return;
    closed.current = false;
    launcher.current?.querySelector("button")?.focus();
  }, [open]);

  // An NWB file in this Dandiset opens its folder in Files, or on a file's page opens that file with Sift AI still open; other links open a tab.
  const onOpenLink = useCallback(
    (href: string) => {
      const folder = linkFolder(href, dandisetId);
      if (folder === undefined) {
        window.open(href, "_blank", "noopener");
        return;
      }
      if (assetPath) {
        // The query as the chat wrote it: re-encoding would turn a + in a file name into a space.
        const { search: linked } = new URL(href);
        navigate({
          pathname: "/nwb",
          search: `${linked}${linked ? "&" : "?"}${CHAT_PARAM}=open`,
        });
        return;
      }
      const params = new URLSearchParams(search);
      if (folder) params.set("location", folder);
      else params.delete("location");
      navigate({ search: `?${params.toString().replace(/%2F/gi, "/")}` });
    },
    [dandisetId, assetPath, search, navigate],
  );

  return (
    <div ref={dock} className="chat-dock">
      <div className="chat-dock-page">
        {children(open && docked ? width - panelWidth : width)}
      </div>
      {!open && (
        <div ref={launcher} className="chat-launcher">
          <Tooltip label={about} placement="left">
            <Button
              variant="primary"
              icon="bot"
              aria-label={about}
              onClick={() => setOpen(true)}
            >
              Sift AI
            </Button>
          </Tooltip>
        </div>
      )}
      {open && docked && (
        <ResizeHandle
          className="chat-dock-handle"
          label="Resize Sift AI"
          value={panelWidth}
          min={CHAT_PANEL_WIDTH}
          max={chatMaxWidth(width, pageMinWidth)}
          side="after"
          onChange={setSaved}
          onReset={() => setSaved(CHAT_PANEL_WIDTH)}
        />
      )}
      {open && (
        <ChatPanel
          src={src}
          subject={
            assetPath
              ? (assetPath.split("/").pop() ?? assetPath)
              : `Dandiset ${dandisetId}`
          }
          mode={docked ? "docked" : "overlay"}
          onClose={() => {
            closed.current = true;
            setOpen(false);
          }}
          onOpenLink={onOpenLink}
          onChat={onChat}
        />
      )}
    </div>
  );
}
