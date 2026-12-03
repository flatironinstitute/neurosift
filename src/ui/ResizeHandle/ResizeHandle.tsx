import {
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { clampWidth, dragWidth, keyWidth, type ResizeSide } from "./resize";
import "../base.css";
import "./ResizeHandle.css";

interface ResizeHandleProps {
  /** Names the separator, such as Resize Sift AI. */
  label: string;
  /** The panel's width in pixels. */
  value: number;
  min: number;
  max: number;
  /** Which side of the handle the panel sits on. */
  side: ResizeSide;
  onChange: (width: number) => void;
  /** Double-click puts the panel back to its default width. */
  onReset?: () => void;
  /** Places the handle; the parent's CSS positions it on the panel's edge. */
  className?: string;
}

/** The line between two panels: drag it, or focus it and use the arrow keys, Home and End. */
export function ResizeHandle({
  label,
  value,
  min,
  max,
  side,
  onChange,
  onReset,
  className,
}: ResizeHandleProps) {
  const [dragging, setDragging] = useState(false);

  const onKeyDown = (event: KeyboardEvent) => {
    const next = keyWidth(event.key, value, min, max, side);
    if (next === undefined) return;
    event.preventDefault();
    onChange(next);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const startX = event.clientX;
    // Captured, the drag keeps going over an iframe, such as Sift AI's.
    handle.setPointerCapture(event.pointerId);
    setDragging(true);
    const move = (moved: PointerEvent) =>
      onChange(
        clampWidth(dragWidth(value, startX, moved.clientX, side), min, max),
      );
    const stop = () => {
      setDragging(false);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };

  return (
    <div
      className={`ns-resize-handle${className ? ` ${className}` : ""}`}
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuenow={Math.round(clampWidth(value, min, max))}
      aria-valuemin={min}
      aria-valuemax={Math.max(min, max)}
      tabIndex={0}
      data-dragging={dragging || undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onDoubleClick={onReset}
    />
  );
}
