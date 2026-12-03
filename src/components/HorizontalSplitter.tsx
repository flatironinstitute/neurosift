import React, { FunctionComponent, useEffect, useState } from "react";
import { IconButton, ResizeHandle, useCssVars } from "@ui";
import "./HorizontalSplitter.css";

export interface HorizontalSplitterProps {
  width: number;
  height: number;
  initialSplitterPosition: number;
  children: [React.ReactNode, React.ReactNode]; // Exactly two children required
  /** Whether the left panel is folded to a rail; left out, the splitter keeps it itself. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Hears where the right panel starts: the left panel's width, or the rail's, and the splitter's. */
  onLeftWidthChange?: (width: number) => void;
}

const SPLITTER_WIDTH = 8; // Width of the splitter handle area in pixels
export const RAIL_WIDTH = 40;
// The splitter stays at least this far from either edge.
const EDGE = 100;

const HorizontalSplitter: FunctionComponent<HorizontalSplitterProps> = ({
  width,
  height,
  initialSplitterPosition,
  children,
  collapsed: collapsedProp,
  onCollapsedChange,
  onLeftWidthChange,
}) => {
  const [splitterPosition, setSplitterPosition] = useState(
    initialSplitterPosition,
  );
  const [ownCollapsed, setOwnCollapsed] = useState(false);
  const collapsed = collapsedProp ?? ownCollapsed;

  // Ensure splitter stays within bounds if width changes
  useEffect(() => {
    setSplitterPosition((prev) => Math.max(EDGE, Math.min(width - EDGE, prev)));
  }, [width]);

  const setCollapsed = (next: boolean) => {
    if (onCollapsedChange) onCollapsedChange(next);
    else setOwnCollapsed(next);
  };

  const leftPanelWidth = collapsed
    ? RAIL_WIDTH
    : splitterPosition - SPLITTER_WIDTH / 2;
  const rightPanelLeft = collapsed
    ? RAIL_WIDTH
    : splitterPosition + SPLITTER_WIDTH / 2;
  const rightPanelWidth = width - rightPanelLeft;
  const container = useCssVars<HTMLDivElement>({
    "--horizontal-splitter-position": splitterPosition,
  });

  useEffect(() => {
    onLeftWidthChange?.(rightPanelLeft);
  }, [onLeftWidthChange, rightPanelLeft]);

  return (
    <div
      ref={container}
      style={{
        position: "relative",
        width,
        height,
      }}
    >
      <div
        className="horizontal-splitter-left"
        data-collapsed={collapsed || undefined}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: leftPanelWidth,
          height,
          overflow: "hidden",
        }}
      >
        {!collapsed &&
          React.cloneElement(children[0] as React.ReactElement, {
            width: leftPanelWidth,
            height,
          })}
        <div className="horizontal-splitter-toggle">
          <IconButton
            icon={collapsed ? "side-panel--open" : "side-panel--close"}
            label={collapsed ? "Show overview" : "Hide overview"}
            variant="ghost"
            size="sm"
            tooltipPlacement="right"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          />
        </div>
      </div>
      {!collapsed && (
        <ResizeHandle
          className="horizontal-splitter-handle"
          label="Resize overview"
          value={leftPanelWidth}
          min={EDGE - SPLITTER_WIDTH / 2}
          max={width - EDGE - SPLITTER_WIDTH / 2}
          side="before"
          onChange={(next) => setSplitterPosition(next + SPLITTER_WIDTH / 2)}
          onReset={() => setSplitterPosition(initialSplitterPosition)}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: rightPanelLeft,
          top: 0,
          width: rightPanelWidth,
          height,
          overflow: "hidden",
        }}
      >
        {React.cloneElement(children[1] as React.ReactElement, {
          width: rightPanelWidth,
          height,
        })}
      </div>
    </div>
  );
};

export default HorizontalSplitter;
