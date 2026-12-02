import { Button, Tooltip } from "@ui";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChatPanel } from "./ChatPanel";
import {
  CHAT_DOCK_MIN,
  CHAT_PANEL_WIDTH,
  chatEmbedSrc,
  linkFolder,
  useChatOpen,
} from "./chatState";

type ChatDockProps = {
  width: number;
  dandisetId: string;
  version: string;
  /** The page, laid out at the width the panel leaves it. */
  children: (width: number) => ReactNode;
};

/** A Dandiset page with its Chat panel, opened from a button floating at the bottom right: docked on wide windows, over the page on narrow ones. */
export function ChatDock({
  width,
  dandisetId,
  version,
  children,
}: ChatDockProps) {
  const [open, setOpen] = useChatOpen();
  const { search } = useLocation();
  const navigate = useNavigate();
  const docked = width >= CHAT_DOCK_MIN;
  const launcher = useRef<HTMLDivElement>(null);
  const closed = useRef(false);

  // Closing Chat brings the floating button back; focus goes to it, not the top of the page.
  useEffect(() => {
    if (open || !closed.current) return;
    closed.current = false;
    launcher.current?.querySelector("button")?.focus();
  }, [open]);

  // An NWB file in this Dandiset opens its folder in Files; other links open a tab.
  const onOpenLink = useCallback(
    (href: string) => {
      const folder = linkFolder(href, dandisetId);
      if (folder === undefined) {
        window.open(href, "_blank", "noopener");
        return;
      }
      const params = new URLSearchParams(search);
      if (folder) params.set("location", folder);
      else params.delete("location");
      navigate({ search: `?${params.toString().replace(/%2F/gi, "/")}` });
    },
    [dandisetId, search, navigate],
  );

  return (
    <div className="chat-dock">
      <div className="chat-dock-page">
        {children(open && docked ? width - CHAT_PANEL_WIDTH : width)}
      </div>
      {!open && (
        <div ref={launcher} className="chat-launcher">
          <Tooltip label="Chat about this dataset" placement="left">
            <Button
              variant="primary"
              icon="bot"
              aria-label="Chat about this dataset"
              onClick={() => setOpen(true)}
            >
              Sift AI
            </Button>
          </Tooltip>
        </div>
      )}
      {open && (
        <ChatPanel
          src={chatEmbedSrc(dandisetId, version)}
          subject={`Dandiset ${dandisetId}`}
          mode={docked ? "docked" : "overlay"}
          onClose={() => {
            closed.current = true;
            setOpen(false);
          }}
          onOpenLink={onOpenLink}
        />
      )}
    </div>
  );
}
