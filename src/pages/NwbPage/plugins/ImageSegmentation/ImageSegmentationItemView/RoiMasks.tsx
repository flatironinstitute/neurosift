import { ImageZoom, useCssVars, type ImageZoomValue } from "@ui";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  parseHexColor,
  pointerToPixel,
  selectionOverlay,
  type RoiHitMap,
} from "./roiSelection";
import { roiId } from "./useRoiIds";

type Props = {
  label: string;
  width: number;
  height: number;
  zoom: ImageZoomValue;
  onZoomChange: (value: ImageZoomValue) => void;
  viewWidth: number;
  viewHeight: number;
  /** The canvas the masks are drawn on. */
  canvasRef: (canvas: HTMLCanvasElement | null) => void;
  /** Set once every mask is drawn; hover and click wait for it. */
  hitMap?: RoiHitMap;
  ids?: string[];
  selected?: number;
  onSelect: (roi: number | undefined) => void;
};

// Further than this between press and release is a pan, not a click.
const CLICK_SLOP = 4;

/** The masks in an image zoom: hover names a mask, click selects it, and a layer dims the rest. */
const RoiMasks = ({
  label,
  width,
  height,
  zoom,
  onZoomChange,
  viewWidth,
  viewHeight,
  canvasRef,
  hitMap,
  ids,
  selected,
  onSelect,
}: Props) => {
  const overlay = useRef<HTMLCanvasElement>(null);
  const press = useRef<{ x: number; y: number } | undefined>(undefined);
  const [hover, setHover] = useState<{ roi: number; x: number; y: number }>();
  const frame = useCssVars<HTMLDivElement>({
    "--segmentation-view-width": viewWidth,
  });
  const tip = useCssVars<HTMLSpanElement>({
    "--roi-label-x": hover?.x ?? 0,
    "--roi-label-y": hover?.y ?? 0,
  });

  const roiAtPointer = (event: PointerEvent) => {
    const canvas = overlay.current;
    if (!hitMap || !canvas) return undefined;
    const pixel = pointerToPixel(
      event.clientX,
      event.clientY,
      canvas.getBoundingClientRect(),
      width,
      height,
    );
    return pixel && hitMap.roiAt(pixel.x, pixel.y);
  };

  useEffect(() => {
    const canvas = overlay.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!hitMap || selected === undefined) return;
    if (hitMap.width !== canvas.width || hitMap.height !== canvas.height)
      return;
    const style = getComputedStyle(canvas);
    const pixels = selectionOverlay(
      hitMap,
      selected,
      parseHexColor(style.getPropertyValue("--roi-dim")),
      parseHexColor(style.getPropertyValue("--roi-ring")),
    );
    ctx.putImageData(new ImageData(pixels, canvas.width, canvas.height), 0, 0);
  }, [hitMap, selected]);

  return (
    <div
      ref={frame}
      className="segmentation-masks"
      onPointerDown={(event) => {
        // Only presses on the picture, not on the zoom buttons, can select.
        const view = overlay.current?.closest(".ns-image-zoom-view");
        press.current =
          event.button === 0 && view?.contains(event.target as Node)
            ? { x: event.clientX, y: event.clientY }
            : undefined;
        setHover(undefined);
      }}
      onPointerUp={(event) => {
        const start = press.current;
        press.current = undefined;
        if (!start || !hitMap) return;
        const moved = Math.hypot(
          event.clientX - start.x,
          event.clientY - start.y,
        );
        if (moved > CLICK_SLOP) return;
        const roi = roiAtPointer(event);
        onSelect(roi === selected ? undefined : roi);
      }}
      onPointerMove={(event) => {
        if (event.buttons) return;
        const roi = roiAtPointer(event);
        if (roi === undefined) {
          setHover(undefined);
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        setHover({
          roi,
          x: event.clientX - box.left,
          y: event.clientY - box.top,
        });
      }}
      onPointerLeave={() => setHover(undefined)}
    >
      <ImageZoom
        label={`${label} masks; click a mask to select it, Escape clears`}
        width={width}
        height={height}
        value={zoom}
        onChange={onZoomChange}
        viewWidth={viewWidth}
        viewHeight={viewHeight}
      >
        <div
          className={
            hover
              ? "segmentation-layers segmentation-layers--over-roi"
              : "segmentation-layers"
          }
        >
          <canvas ref={canvasRef} width={width} height={height} />
          <canvas
            ref={overlay}
            className="segmentation-overlay"
            width={width}
            height={height}
          />
        </div>
      </ImageZoom>
      <span
        ref={tip}
        className="segmentation-hover-label"
        hidden={!hover}
        aria-hidden="true"
      >
        {hover && `ROI ${roiId(ids, hover.roi)}`}
      </span>
    </div>
  );
};

export default RoiMasks;
