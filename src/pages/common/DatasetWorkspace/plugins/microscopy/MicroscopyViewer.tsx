import ViewError from "@components/ViewError/ViewError";
import { useCssVars } from "@components/useCssVars";
import {
  createSlideView,
  DRAG_MODE,
  formatSlideSample,
  isRgbSlide,
  type NVChannel,
  NVSlide,
  type NVSlidePoint,
  type NVSlideTileErrorDetail,
  type SlideView,
  toStored,
  toValue,
  type VolumeSliceSource,
} from "@niivue/niivue";
import { attachSlideMinimap } from "@niivue/niivue/uikit";
import { isZarrUrl } from "@remote-h5-file/lib/zarr/zarrUrls";
import {
  Button,
  Checkbox,
  InlineMessage,
  LoadingState,
  RangeSlider,
  Select,
  Slider,
} from "@ui";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../../../../../util/reportError";
import { openCut, openStoredPlanes, type Direction } from "./openImage";
import "./MicroscopyViewer.css";

const DIRECTIONS = [
  { value: "XY", label: "XY (as stored)" },
  { value: "XZ", label: "XZ" },
  { value: "YZ", label: "YZ" },
];

// Each plane passed on a slider drag would otherwise start and drop many reads.
const SETTLE_MS = 120;

interface MicroscopyViewerProps {
  fileUrl: string;
  filename: string;
  height?: number;
}

type ValueMap = Parameters<typeof toValue>[1];

/** A channel's contrast range in data units. */
const contrastOf = (
  slide: NVSlide,
  channel: number,
  map: ValueMap,
): [number, number] => {
  const { calMin, calMax } = slide.channels[channel];
  const full = slide.manifest.dtype === "uint8" ? 255 : 65535;
  return [
    toValue(Number.isFinite(calMin) ? calMin : 0, map),
    toValue(Number.isFinite(calMax) ? calMax : full, map),
  ];
};

/** A cut holds only the chosen channel, as its first. */
const channelIn = (slide: NVSlide, channel: number) =>
  slide.channels.length > 1 ? channel : 0;

const canvasColor = (element: HTMLElement) =>
  (getComputedStyle(element).backgroundColor.match(/[\d.]+/g) ?? [])
    .slice(0, 3)
    .map((v) => Number(v) / 255) as [number, number, number];

const MicroscopyViewer = ({
  fileUrl,
  filename,
  height = 600,
}: MicroscopyViewerProps) => {
  const [view, setView] = useState<SlideView | null>(null);
  const [slide, setSlide] = useState<NVSlide | null>(null);
  const [store, setStore] = useState({ url: "", isStack: false });
  const [cut, setCut] = useState<VolumeSliceSource | null>(null);
  // The direction shown lags the one chosen until its image is open.
  const [chosen, setChosen] = useState<Direction>("XY");
  const [direction, setDirection] = useState<Direction | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [stepError, setStepError] = useState<unknown>(null);
  const [tileError, setTileError] = useState<unknown>(null);
  const [plane, setPlane] = useState<{ z: number; t: number } | null>(null);
  const [channel, setChannel] = useState(0);
  const [, setDisplayGeneration] = useState(0);
  const [hover, setHover] = useState("");
  const pointer = useRef<NVSlidePoint | null>(null);
  // The stored slide's channels as they were left for a cut.
  const leftChannels = useRef<(NVChannel & { map: ValueMap })[]>([]);
  // From quantized samples to data. A reopened slide lacks a hidden channel's.
  const mapOf = (s: NVSlide, index: number): ValueMap =>
    s.manifest.channelInfo?.[index]?.storedToValue ??
    (s.channels.length > 1 ? leftChannels.current[index]?.map : undefined);
  const settling = useRef<ReturnType<typeof setTimeout>>();
  const opening = useRef<AbortController | null>(null);
  const volume = useRef<VolumeSliceSource["volume"] | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const root = useCssVars<HTMLDivElement>({ "--microscopy-height": height });

  const updateHover = ({ slide: shown }: SlideView) => {
    const p = pointer.current;
    setHover(
      p && shown ? formatSlideSample(p.x, p.y, shown.sampleAt(p.x, p.y)) : "",
    );
  };

  // NiiVue replaces the canvas when WebGPU fails to start, so React must not own it.
  useEffect(() => {
    const parent = holder.current;
    if (!parent) return;
    let closed = false;
    let created: SlideView | undefined;
    const canvas = document.createElement("canvas");
    parent.append(canvas);
    createSlideView(canvas, {
      overlayStyle: { isRulerVisible: true, fontColor: [1, 1, 1, 1] },
      controller: {
        primaryDragMode: DRAG_MODE.pan,
        secondaryDragMode: DRAG_MODE.windowing,
        onHover: (point) => {
          pointer.current = point;
          if (created) updateHover(created);
        },
      },
    })
      .then((v) => {
        if (closed) return v.destroy();
        created = v;
        v.renderer.clearColor = canvasColor(parent);
        attachSlideMinimap(v);
        setView(v);
      })
      .catch((e) => !closed && setError(e));
    return () => {
      closed = true;
      clearTimeout(settling.current);
      opening.current?.abort();
      created?.destroy();
      volume.current?.dispose?.();
      parent.replaceChildren();
    };
  }, []);

  const show = (v: SlideView, next: NVSlide, fit = true) => {
    if (holder.current)
      next.backgroundColor = [...canvasColor(holder.current), 1];
    if (fit) pointer.current = null; // The new image has other coordinates.
    v.setSlide(next, { fit });
    setSlide(next);
  };

  // Keeps the image on screen until the next is open, or if it fails.
  const open = async (v: SlideView, next: Direction) => {
    opening.current?.abort();
    const { signal } = (opening.current = new AbortController());
    setChosen(next);
    setStepError(null);
    if (next === direction) return;
    try {
      const old = volume.current;
      if (next === "XY") {
        const { url, slide: stored } = await openStoredPlanes(
          fileUrl,
          filename,
          signal,
        );
        try {
          if (plane) await stored.setPlaneIndex(plane);
          signal.throwIfAborted();
        } catch (e) {
          stored.dispose();
          throw e;
        }
        // Contrast may have been changed in the cut.
        const left = leftChannels.current[channel];
        if (v.slide && left) {
          const [calMin, calMax] = contrastOf(
            v.slide,
            0,
            mapOf(v.slide, 0),
          ).map((x) => toStored(x, left.map));
          // XY's coarser steps can hold both limits in one, which NiiVue refuses.
          if (calMin < calMax) Object.assign(left, { calMin, calMax });
        }
        leftChannels.current.forEach(({ visible, calMin, calMax }, i) =>
          stored.setChannel(
            i,
            Number.isFinite(calMax) ? { visible, calMin, calMax } : { visible },
          ),
        );
        show(v, stored);
        volume.current = null;
        setCut(null);
        setStore({ url, isStack: stored.planes.z > 1 });
        setPlane({ ...stored.planeIndex });
      } else {
        const source = await openCut(
          store.url,
          next,
          channel,
          plane?.t ?? 0,
          () => {
            const index = channelIn(v.slide!, channel);
            return contrastOf(v.slide!, index, mapOf(v.slide!, index));
          },
          signal,
        );
        if (direction === "XY") {
          const left = v.slide!;
          leftChannels.current = left.channels.map((c, i) => ({
            ...c,
            map: mapOf(left, i),
          }));
        }
        show(v, NVSlide.fromSource(source));
        volume.current = source.volume;
        setCut(source);
      }
      old?.dispose?.();
      setDirection(next);
    } catch (e) {
      if (signal.aborted) return;
      if (!direction) return setError(e);
      setStepError(e);
      setChosen(direction);
    }
  };

  useEffect(() => {
    if (view) void open(view, "XY");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- opens once; LoadGate remounts for another file
  }, [view]);

  useEffect(() => {
    if (!slide || !view) return;
    // Slides go idle after failed tiles too, so only a clean pass clears the message.
    let failed = false;
    const onTileError = (event: Event) => {
      failed = true;
      setTileError((event as CustomEvent<NVSlideTileErrorDetail>).detail.error);
    };
    const onIdle = () => {
      if (!failed) setTileError(null);
      failed = false;
    };
    // Contrast drags, plane changes and sharper tiles arrive without React.
    const sync = () => {
      setDisplayGeneration(slide.displayGeneration);
      updateHover(view);
    };
    setTileError(null);
    sync();
    slide.addEventListener("tileerror", onTileError);
    slide.addEventListener("idle", onIdle);
    const removeSync = view.addRenderListener(sync);
    return () => {
      slide.removeEventListener("tileerror", onTileError);
      slide.removeEventListener("idle", onIdle);
      removeSync();
    };
  }, [slide, view]);

  const shownChannel = slide ? channelIn(slide, channel) : 0;
  const channels = slide?.channels ?? [];
  const contrast =
    slide && !isRgbSlide(slide.manifest) && channels[shownChannel]
      ? contrastOf(slide, shownChannel, mapOf(slide, shownChannel))
      : null;
  // Kept from each channel's first contrast, so narrowing it can be undone. A
  // hidden channel has none until NiiVue measures it.
  const limits = useRef<Record<number, [number, number]>>({});
  const isMeasured = Number.isFinite(channels[shownChannel]?.calMax);
  if (contrast && isMeasured) {
    const [low, high] = contrast;
    limits.current[channel] ??= [
      low < 0 ? low - (high - low) : 0,
      high + (high - low),
    ];
  }

  // -1: a right-drag changes red, green and blue together.
  const windowChannel = contrast ? shownChannel : -1;
  useEffect(() => {
    if (view?.controller) view.controller.windowChannel = windowChannel;
  }, [windowChannel, view]);

  if (error) return <ViewError what="the image" error={error} />;

  const planes = slide?.planes ?? { z: 1, t: 1 };
  const canCut = store.isStack && isZarrUrl(filename) && !!contrast;
  const message = stepError ?? tileError;
  const isOpening = chosen !== direction;

  const whenSettled = (load: () => void) => {
    setStepError(null);
    clearTimeout(settling.current);
    settling.current = setTimeout(load, SETTLE_MS);
  };
  const goTo = (next: { z?: number; t?: number }) => {
    if (!slide || !plane) return;
    const target = { ...plane, ...next };
    setPlane(target);
    whenSettled(() =>
      slide.setPlaneIndex(target).catch((e) => {
        setStepError(e);
        setPlane({ ...slide.planeIndex });
      }),
    );
  };
  const goToCut = (index: number) => {
    if (!view || !cut) return;
    const next = cut.withIndex(index);
    setCut(next);
    whenSettled(() => {
      // Another direction may have opened meanwhile.
      if (!view.slide || volume.current !== next.volume) return;
      const { viewport, channels } = view.slide;
      const nextSlide = NVSlide.fromSource(next, { viewport: { ...viewport } });
      const { calMin, calMax } = channels[0];
      nextSlide.setChannel(0, { calMin, calMax });
      show(view, nextSlide, false);
    });
  };
  const changeChannel = (
    index: number,
    change: Parameters<NVSlide["setChannel"]>[1],
  ) => {
    if (!slide) return;
    slide.setChannel(index, change);
    // Now, not at the next drawn frame, or the thumb would jump back meanwhile.
    setDisplayGeneration(slide.displayGeneration);
  };
  const changeContrast = ([low, high]: [number, number]) => {
    if (!slide) return;
    const map = mapOf(slide, shownChannel);
    const [calMin, calMax] = [toStored(low, map), toStored(high, map)];
    // The slider lets its thumbs meet, which NiiVue refuses.
    if (calMin < calMax) changeChannel(shownChannel, { calMin, calMax });
  };

  const [low, high] = contrast ?? [0, 1];
  const [lowest, highest] = limits.current[channel] ?? [low, high];
  const min = Math.min(lowest, low);
  const max = Math.max(highest, high);
  const step =
    max - min > 20 ? 1 : 10 ** Math.floor(Math.log10((max - min) / 200));

  return (
    <div className="microscopy-viewer" ref={root}>
      {slide ? (
        <div className="microscopy-viewer-controls">
          {canCut && (
            <Select
              label="Direction"
              size="sm"
              value={chosen}
              disabled={!isMeasured}
              options={DIRECTIONS}
              onChange={(next) => view && void open(view, next as Direction)}
            />
          )}
          {plane && (cut || planes.z > 1) && (
            <Slider
              label="Plane"
              min={0}
              max={(cut?.planeCount ?? planes.z) - 1}
              step={1}
              value={cut?.index ?? plane.z}
              disabled={isOpening}
              onChange={cut ? goToCut : (z) => goTo({ z })}
            />
          )}
          {plane && planes.t > 1 && (
            <Slider
              label="Time point"
              min={0}
              max={planes.t - 1}
              step={1}
              value={plane.t}
              disabled={isOpening}
              onChange={(t) => goTo({ t })}
            />
          )}
          {contrast && channels.length > 1 && (
            <>
              <div
                className="microscopy-viewer-channels"
                role="group"
                aria-label="Channels shown"
              >
                {channels.map((c, i) => (
                  <Checkbox
                    key={i}
                    label={c.name || `Channel ${i + 1}`}
                    checked={c.visible}
                    onChange={(visible) => changeChannel(i, { visible })}
                  />
                ))}
              </div>
              <Select
                label="Contrast for"
                size="sm"
                value={String(channel)}
                disabled={isOpening}
                options={channels.map((c, i) => ({
                  value: String(i),
                  label: c.name || `Channel ${i + 1}`,
                }))}
                onChange={(next) => {
                  setChannel(Number(next));
                  changeChannel(Number(next), { visible: true });
                }}
              />
            </>
          )}
          {contrast && isMeasured && (
            <RangeSlider
              label="Contrast"
              min={min}
              max={max}
              step={step}
              value={contrast}
              onChange={changeContrast}
            />
          )}
          <Button size="sm" onClick={() => view?.fit()}>
            Fit
          </Button>
        </div>
      ) : (
        <LoadingState label="Opening the image" phase="loading" />
      )}
      {message !== null && (
        <InlineMessage status="error">
          Parts of the image couldn’t be read: {errorMessage(message)}
        </InlineMessage>
      )}
      <div className="microscopy-viewer-canvas" ref={holder} />
      {slide && (
        <p className="microscopy-viewer-status">
          {isOpening
            ? `Opening the ${chosen} planes…`
            : `${slide.manifest.width} × ${slide.manifest.height} pixels`}
          {hover && ` · ${hover}`}
        </p>
      )}
    </div>
  );
};

export default MicroscopyViewer;
