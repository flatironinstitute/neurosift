import { getRedirectUrl, isDandiAssetUrl } from "@hdf5Interface";
import { useCssVars } from "@components/useCssVars";
import { Button, Checkbox, LoadingState, Select } from "@ui";
import FramesNote from "./FramesNote";
import NiiVue, { SHOW_RENDER, SLICE_TYPE } from "@niivue/niivue/webgl2";
import React, { useEffect, useRef, useState } from "react";
import { addRequestWatermark } from "../../../../../../util/requestWatermark";
import ViewError from "@components/ViewError/ViewError";
import "./NiftiViewer.css";

const SLICE_TYPES = [
  { value: "0", label: "Axial" },
  { value: "1", label: "Coronal" },
  { value: "2", label: "Sagittal" },
  { value: "4", label: "Render" },
  { value: "3", label: "A+C+S+R" },
];

// recalculateCalMinMax sets the range at once but sends no event; setVolume does.
const autoContrast = (nv: NiiVue) => {
  nv.recalculateCalMinMax(0);
  const { calMin, calMax } = nv.volumes[0];
  nv.setVolume(0, { calMin, calMax });
};

interface NiftiViewerProps {
  fileUrl: string;
  height?: number;
}

const NiftiViewer: React.FC<NiftiViewerProps> = ({ fileUrl, height = 600 }) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sliceType, setSliceType] = useState<number>(SLICE_TYPE.MULTIPLANAR);
  const [normalizeGraph, setNormalizeGraph] = useState<boolean>(false);
  const [perVolumeRange, setPerVolumeRange] = useState<boolean>(false);
  const [perVolumeContrast, setPerVolumeContrast] = useState<boolean>(false);
  // Read by the frameChange listener, so toggling it does not reload the volume.
  const perVolumeContrastRef = useRef(false);
  const [frames, setFrames] = useState({ loaded: 0, total: 0 });
  const niivueRef = useRef<NiiVue | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const root = useCssVars<HTMLDivElement>({
    "--nifti-height": height,
  });

  const [locationString, setLocationString] = useState<string>("");

  // Initialize NiiVue viewer
  useEffect(() => {
    if (!canvas) {
      return;
    }

    const nv = new NiiVue({
      isRadiological: false,
      sliceType: SLICE_TYPE.MULTIPLANAR,
      showRender: SHOW_RENDER.ALWAYS,
      isGraphVisible: true,
    });
    const countFrames = () => {
      const { nFrame4D, nTotalFrame4D } = nv.volumes[0];
      setFrames({ loaded: nFrame4D ?? 0, total: nTotalFrame4D ?? 0 });
    };
    nv.addEventListener("locationChange", (e) =>
      setLocationString(e.detail.string),
    );
    nv.addEventListener("frameChange", () => {
      if (perVolumeContrastRef.current) autoContrast(nv);
    });
    // The graph's "..." calls this. NiiVue then resets the contrast range, so
    // put back the latest one, including changes made during the download.
    const loadDeferred = nv.loadDeferred4DVolumes.bind(nv);
    nv.loadDeferred4DVolumes = async (id) => {
      const volume = nv.volumes[0];
      let { calMin, calMax } = volume;
      const saveRange = () => ({ calMin, calMax } = volume);
      nv.addEventListener("volumeUpdated", saveRange);
      try {
        await loadDeferred(id);
      } finally {
        nv.removeEventListener("volumeUpdated", saveRange);
      }
      if (nv.isDestroyed) return;
      countFrames();
      await nv.setVolume(0, { calMin, calMax });
    };

    const loadVolume = async () => {
      try {
        // Niivue fetches the volume itself, so the watermark has to be in the
        // url handed to it (getRedirectUrl already applies it).
        let url = addRequestWatermark(fileUrl);
        if (isDandiAssetUrl(fileUrl)) {
          const redirectUrl = await getRedirectUrl(fileUrl);
          if (!redirectUrl) {
            throw new Error("Failed to get redirect URL");
          }
          console.info(`Redirecting to: ${redirectUrl}`);
          url = redirectUrl;
        }

        if (nv.isDestroyed) return;
        await nv.attachToCanvas(canvas);
        if (nv.isDestroyed) return;
        await nv.loadVolumes([
          { url, name: "volume.nii.gz", limitFrames4D: 5 },
        ]);
        if (nv.isDestroyed) return;

        niivueRef.current = nv;
        countFrames();
        setLoading(false);
      } catch (err) {
        if (nv.isDestroyed) return;
        console.error(err);
        setError(
          `Failed to load NIfTI file: ${err instanceof Error ? err.message : "An unknown error occurred"}`,
        );
        setLoading(false);
      }
    };

    loadVolume();

    return () => {
      niivueRef.current = null;
      nv.destroy();
    };
  }, [fileUrl, canvas]);

  if (error) {
    return <ViewError what="the NIfTI image" error={error} />;
  }

  const stepFrame = (step: number) => {
    const nv = niivueRef.current;
    const volume = nv?.volumes[0];
    if (!nv || !volume) return;
    nv.setFrame4D(volume.id, (volume.frame4D ?? 0) + step); // clamps
  };

  return (
    <div className="nifti-viewer" ref={root}>
      {loading ? (
        <LoadingState label="Loading the NIfTI image" phase="loading" />
      ) : (
        <div className="nifti-viewer-controls">
          <Select
            label="View"
            size="sm"
            value={String(sliceType)}
            options={SLICE_TYPES}
            onChange={(next) => {
              const value = Number(next);
              setSliceType(value);
              if (niivueRef.current) niivueRef.current.sliceType = value;
            }}
          />
          <Checkbox
            label="Normalize graph"
            checked={normalizeGraph}
            onChange={(checked) => {
              setNormalizeGraph(checked);
              if (niivueRef.current) {
                niivueRef.current.graphNormalizeValues = checked;
              }
            }}
          />
          <Checkbox
            label="Per-volume graph range"
            checked={perVolumeRange}
            onChange={(checked) => {
              setPerVolumeRange(checked);
              if (niivueRef.current) {
                niivueRef.current.graphIsRangeCalMinMax = checked;
              }
            }}
          />
          <Checkbox
            label="Per-volume contrast"
            checked={perVolumeContrast}
            onChange={(checked) => {
              setPerVolumeContrast(checked);
              perVolumeContrastRef.current = checked;
              if (checked && niivueRef.current) autoContrast(niivueRef.current);
            }}
          />
          <div
            className="nifti-viewer-frames"
            role="group"
            aria-label="4D frames"
          >
            <Button
              size="sm"
              icon="chevron--left"
              onClick={() => stepFrame(-1)}
            >
              Previous frame
            </Button>
            <Button
              size="sm"
              icon="chevron--right"
              onClick={() => stepFrame(1)}
            >
              Next frame
            </Button>
          </div>
        </div>
      )}
      {!loading && <FramesNote {...frames} />}
      <div className="nifti-viewer-canvas">
        <canvas ref={setCanvas} />
      </div>
      {!loading && (
        <p className="nifti-viewer-location">
          {locationString || "Click image to see voxel information"}
        </p>
      )}
    </div>
  );
};

export default NiftiViewer;
