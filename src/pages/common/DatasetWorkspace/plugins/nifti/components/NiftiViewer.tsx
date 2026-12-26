import { getRedirectUrl, isDandiAssetUrl } from "@hdf5Interface";
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Select,
  Typography,
} from "@mui/material";
import NiiVue, { SHOW_RENDER, SLICE_TYPE } from "@niivue/niivue/webgl2";
import React, { useEffect, useRef, useState } from "react";
import getAuthorizationHeaderForUrl from "../../../../../util/getAuthorizationHeaderForUrl";
import { addRequestWatermark } from "../../../../../../util/requestWatermark";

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
  const niivueRef = useRef<NiiVue | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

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
    nv.addEventListener("locationChange", (e) =>
      setLocationString(e.detail.string),
    );
    nv.addEventListener("frameChange", () => {
      if (perVolumeContrastRef.current) {
        nv.recalculateCalMinMax(0);
      }
    });
    // The graph's "..." calls this. NiiVue resets the contrast range when the
    // remaining frames arrive, so put back the latest one, including any
    // adjustment made during the download.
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
      if (perVolumeContrastRef.current) await nv.recalculateCalMinMax(0);
      else await nv.setVolume(0, { calMin, calMax });
    };
    let canceled = false;
    let attached: Promise<unknown> = Promise.resolve();

    const loadVolume = async () => {
      try {
        // Niivue fetches the volume itself, so the watermark has to be in the
        // url handed to it (getRedirectUrl already applies it).
        let url = addRequestWatermark(fileUrl);
        if (isDandiAssetUrl(fileUrl)) {
          const authorizationHeader = getAuthorizationHeaderForUrl(fileUrl);
          const headers = authorizationHeader
            ? { Authorization: authorizationHeader }
            : undefined;
          const redirectUrl = await getRedirectUrl(fileUrl, headers);
          if (!redirectUrl) {
            throw new Error("Failed to get redirect URL");
          }
          console.info(`Redirecting to: ${redirectUrl}`);
          url = redirectUrl;
        }

        if (canceled) return;
        attached = nv.attachToCanvas(canvas);
        await attached;
        if (canceled) return;
        await nv.loadVolumes([
          { url, name: "volume.nii.gz", limitFrames4D: 5 },
        ]);
        if (canceled) return;

        niivueRef.current = nv;
        setLoading(false);
      } catch (err) {
        if (canceled) return;
        console.error(err);
        setError(
          `Failed to load NIfTI file: ${err instanceof Error ? err.message : "An unknown error occurred"}`,
        );
        setLoading(false);
      }
    };

    loadVolume();

    return () => {
      canceled = true;
      niivueRef.current = null;
      // Destroying during an attach would leak the view it goes on to create.
      attached.catch(() => {}).then(() => nv.destroy());
    };
  }, [fileUrl, canvas]);

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography color="error">Error: {error}</Typography>
      </Box>
    );
  }

  const stepFrame = (step: number) => {
    const nv = niivueRef.current;
    const volume = nv?.volumes[0];
    if (!nv || !volume?.id) return;
    nv.setFrame4D(volume.id, (volume.frame4D ?? 0) + step); // clamps
  };

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ mb: 2 }}>
        {loading ? (
          <div>
            <Typography>Loading NIfTI file...</Typography>
            <LinearProgress />
          </div>
        ) : (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <FormControl size="small">
              <Select
                value={sliceType}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setSliceType(value);
                  if (niivueRef.current) {
                    niivueRef.current.sliceType = value;
                  }
                }}
                sx={{ minWidth: 120 }}
              >
                <MenuItem value={0}>Axial</MenuItem>
                <MenuItem value={1}>Coronal</MenuItem>
                <MenuItem value={2}>Sagittal</MenuItem>
                <MenuItem value={4}>Render</MenuItem>
                <MenuItem value={3}>A+C+S+R</MenuItem>
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Checkbox
                  checked={normalizeGraph}
                  onChange={(e) => {
                    setNormalizeGraph(e.target.checked);
                    if (niivueRef.current) {
                      niivueRef.current.graphNormalizeValues = e.target.checked;
                    }
                  }}
                />
              }
              label="normalize graph"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={perVolumeRange}
                  onChange={(e) => {
                    setPerVolumeRange(e.target.checked);
                    if (niivueRef.current) {
                      niivueRef.current.graphIsRangeCalMinMax =
                        e.target.checked;
                    }
                  }}
                />
              }
              label="per-volume graph range"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={perVolumeContrast}
                  onChange={(e) => {
                    setPerVolumeContrast(e.target.checked);
                    perVolumeContrastRef.current = e.target.checked;
                    if (e.target.checked) {
                      niivueRef.current?.recalculateCalMinMax(0);
                    }
                  }}
                />
              }
              label="per-volume contrast"
            />

            <Button onClick={() => stepFrame(-1)}>back</Button>

            <Button onClick={() => stepFrame(1)}>forward</Button>

            <Button
              onClick={() => {
                const volume = niivueRef.current?.volumes[0];
                if (!volume) return;
                const total = volume.nTotalFrame4D;
                const current = volume.nFrame4D;
                alert(
                  `4D images can be slow to load. Click the '...' icon below the graph to see the entire dataset. Currently displaying ${current} of ${total} frames.`,
                );
              }}
            >
              about
            </Button>
          </Box>
        )}
      </Box>
      <Box sx={{ position: "relative", height }}>
        <canvas
          ref={setCanvas}
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            border: "1px solid #ccc",
          }}
        />
      </Box>
      {!loading && (
        <Box sx={{ mt: 1, p: 1, borderTop: "1px solid #ccc" }}>
          <Typography variant="body2" color="textSecondary">
            {locationString || "Click image to see voxel information"}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default NiftiViewer;
