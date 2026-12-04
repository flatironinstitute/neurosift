import {
  Alert,
  ImageZoom,
  LoadingState,
  Slider,
  ViewPanel,
  type ImageZoomValue,
} from "@ui";
import { useCssVars } from "@components/useCssVars";
import {
  FunctionComponent,
  ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import "./ImagesItemView.css";
import { useImageOrientation } from "./useImageOrientation";
import { galleryImages } from "./imageGallery";
import LazyFrame from "@components/LazyFrame";
import {
  Hdf5Dataset,
  useHdf5Dataset,
  useHdf5DatasetData,
  useHdf5Group,
} from "@hdf5Interface";
import { DatasetDataType } from "@remote-h5-file";
import { getNeurodataTypeAncestry } from "../../neurodataTypeInheritance";
import { useNwbFileSpecifications } from "../../SpecificationsView/SetupNwbFileSpecificationsProvider";
import ViewError from "@components/ViewError/ViewError";
import PlaneTransformSelector from "../ImageSegmentation/ImageSegmentationItemView/PlaneTransformSelector";
import { orientedSize, sourcePixel, type Orientation } from "./orientation";
import {
  MAX_IMAGE_BYTES,
  datasetBytes,
  tooLargeMessage,
} from "../../datasetSize";

const imageBytes = (ds: { shape: number[]; dtype: string }) =>
  datasetBytes(ds.shape, ds.dtype);

/** Swap x and y, Flip x, Flip y: files store images in different axis orders. */
export const OrientationControl: FunctionComponent<{
  orientation: Orientation;
  onChange: (o: Orientation) => void;
}> = ({ orientation, onChange }) => (
  <PlaneTransformSelector
    planeTransform={orientation}
    setPlaneTransform={onChange}
  />
);

type Props = {
  width: number;
  height: number;
  nwbUrl: string;
  path: string;
  condensed?: boolean;
  onOpenObjectInNewTab?: (path: string) => void;
};

const ImagesItemView: FunctionComponent<Props> = ({
  nwbUrl,
  path,
  onOpenObjectInNewTab,
}) => {
  const group = useHdf5Group(nwbUrl, path);
  const [orientation, setOrientation] = useImageOrientation();
  const {
    images,
    width: storedWidth,
    height: storedHeight,
  } = useMemo(() => galleryImages(group?.datasets ?? []), [group]);
  const { width: imageWidth, height: imageHeight } = orientedSize(
    storedWidth,
    storedHeight,
    orientation,
  );
  if (!group)
    return <LoadingState label="Reading the images" phase="loading" />;
  const n = images.length;
  return (
    <ViewPanel
      label={path.split("/").pop() || path}
      summary={`${n.toLocaleString("en-US")} image${n === 1 ? "" : "s"}, up to ${imageWidth.toLocaleString("en-US")} × ${imageHeight.toLocaleString("en-US")} px`}
      controls={null}
      settings={
        <OrientationControl
          orientation={orientation}
          onChange={setOrientation}
        />
      }
    >
      <Gallery width={imageWidth} height={imageHeight}>
        {images.map((ds) => {
          const tooLarge = imageBytes(ds) > MAX_IMAGE_BYTES;
          const open =
            onOpenObjectInNewTab && !tooLarge
              ? () => onOpenObjectInNewTab(ds.path)
              : undefined;
          return (
            <figure
              key={ds.path}
              className={
                tooLarge ? "images-item images-item--wide" : "images-item"
              }
            >
              <LazyFrame
                className={tooLarge ? "images-message" : "images-frame"}
              >
                <ImageItem
                  nwbUrl={nwbUrl}
                  path={ds.path}
                  neurodataType={ds.attrs["neurodata_type"]}
                  orientation={orientation}
                  onOpen={open}
                />
              </LazyFrame>
              <figcaption className="images-caption">
                {open ? (
                  <button
                    type="button"
                    className="images-name images-name--open"
                    onClick={open}
                  >
                    {ds.name}
                  </button>
                ) : (
                  <span className="images-name">{ds.name}</span>
                )}
              </figcaption>
            </figure>
          );
        })}
      </Gallery>
    </ViewPanel>
  );
};

/** Images side by side as thumbnails, up to 240px wide each, in the images' shape. */
const Gallery: FunctionComponent<{
  width: number;
  height: number;
  children: ReactNode;
}> = ({ width, height, children }) => {
  const ref = useCssVars<HTMLDivElement>({
    "--image-min": Math.min(width, 240) || 240,
    "--image-ratio": width && height ? `${width} / ${height}` : "1",
  });
  return (
    <div ref={ref} className="images-gallery">
      {children}
    </div>
  );
};

/** The viewport size, when the image is shown alone and zooms. */
type ZoomArea = { width: number; height: number };

type ImageItemProps = {
  nwbUrl: string;
  path: string;
  neurodataType: string;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  /** In the collection: opens the image on its own. */
  onOpen?: () => void;
};

const coreImageTypes = ["GrayscaleImage", "RGBImage", "RGBAImage", "Image"];

export const ImageItem: FunctionComponent<ImageItemProps> = ({
  nwbUrl,
  path,
  neurodataType,
  zoomArea,
  orientation,
  onOpen,
}) => {
  const dataset = useHdf5Dataset(nwbUrl, path);
  if (!dataset)
    return <LoadingState label="Reading the image" phase="loading" />;
  const bytes = imageBytes(dataset);
  if (bytes > MAX_IMAGE_BYTES)
    return (
      <Alert status="warning" title="Too large to show here">
        {tooLargeMessage(path, bytes, MAX_IMAGE_BYTES)}
      </Alert>
    );
  return (
    <ImageData
      nwbUrl={nwbUrl}
      dataset={dataset}
      neurodataType={neurodataType}
      zoomArea={zoomArea}
      orientation={orientation}
      onOpen={onOpen}
    />
  );
};

const ImageData: FunctionComponent<{
  nwbUrl: string;
  dataset: Hdf5Dataset;
  neurodataType: string;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
}> = ({ nwbUrl, dataset, neurodataType, zoomArea, orientation, onOpen }) => {
  const { data, errorMessage } = useHdf5DatasetData(nwbUrl, dataset.path);
  const specifications = useNwbFileSpecifications();
  // Resolve to the nearest core image type in the inheritance chain, so that
  // extension subtypes (e.g. a type extending RGBImage) get the visualization
  // of their closest supported ancestor.
  const resolvedType = useMemo(() => {
    const ancestry = getNeurodataTypeAncestry(neurodataType, specifications);
    return ancestry.find((t) => coreImageTypes.includes(t));
  }, [neurodataType, specifications]);
  if (errorMessage) {
    return <ViewError what="the images" error={errorMessage} />;
  }
  if (!data) return <LoadingState label="Reading the image" phase="loading" />;

  const props = { dataset, data, zoomArea, orientation, onOpen };
  if (resolvedType === "GrayscaleImage") {
    return <GrayscaleImageItem {...props} />;
  } else if (resolvedType === "RGBImage") {
    return <RGBImageItem {...props} />;
  } else if (resolvedType === "RGBAImage") {
    return <RGBAImageItem {...props} />;
  } else {
    // "Image" or unknown: infer from the dataset shape
    return <RegularImageItem {...props} />;
  }
};

type PictureProps = {
  dataset: Hdf5Dataset;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
  children: ReactNode;
};

/** The drawn image, zoomable when it is shown alone. */
const Picture: FunctionComponent<PictureProps> = ({
  dataset,
  zoomArea,
  orientation,
  onOpen,
  children,
}) => {
  const [zoom, setZoom] = useState<ImageZoomValue>("fit");
  if (!zoomArea)
    return onOpen ? (
      <button
        type="button"
        className="images-open"
        aria-label={`Open ${dataset.name}`}
        onClick={onOpen}
      >
        {children}
      </button>
    ) : (
      children
    );
  const { width, height } = orientedSize(
    dataset.shape[1],
    dataset.shape[0],
    orientation,
  );
  return (
    <ImageZoom
      label={dataset.name}
      width={width}
      height={height}
      value={zoom}
      onChange={setZoom}
      viewWidth={zoomArea.width}
      viewHeight={zoomArea.height}
    >
      {children}
    </ImageZoom>
  );
};

type GrayscaleImageItemProps = {
  dataset: Hdf5Dataset;
  data: DatasetDataType;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
};

const GrayscaleImageItem: FunctionComponent<GrayscaleImageItemProps> = ({
  dataset,
  data,
  zoomArea,
  orientation,
  onOpen,
}) => {
  const H = dataset.shape[0];
  const W = dataset.shape[1];
  const { width: OW, height: OH } = orientedSize(W, H, orientation);

  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(
    null,
  );

  const [brightness, setBrightness] = useState<number>(50); // brightness between -0 and 100
  const [contrast, setContrast] = useState<number>(50); // contrast between 0 and 100

  const maxVal = useMemo(() => {
    let ret = 0;
    for (let i = 0; i < W * H; i++) {
      const val = data[i];
      if (val > ret) ret = val;
    }
    return ret;
  }, [data, W, H]);

  const { windowMin, windowMax } = useMemo(() => {
    // brightness 50 and contrast 50 corresponds to windowMin 0 and windowMax maxVal
    const contrastScale = Math.exp(((contrast - 50) / 50) * Math.log(10));
    let windowMin = maxVal / 2 - maxVal / 2 / contrastScale;
    let windowMax = maxVal / 2 + maxVal / 2 / contrastScale;
    windowMin = windowMin - ((brightness - 50) / 50) * maxVal;
    windowMax = windowMax - ((brightness - 50) / 50) * maxVal;
    return { windowMin, windowMax };
  }, [maxVal, brightness, contrast]);

  useEffect(() => {
    if (!canvasElement) return;
    const ctx = canvasElement.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.createImageData(OW, OH);
    const buf = imageData.data;
    for (let j = 0; j < OH; j++) {
      for (let i = 0; i < OW; i++) {
        const val = data[sourcePixel(i, j, W, H, orientation)];
        const ind = (i + j * OW) * 4;
        const v = Math.min(
          Math.max(0, ((val - windowMin) / (windowMax - windowMin)) * 255),
          255,
        );
        buf[ind + 0] = v;
        buf[ind + 1] = v;
        buf[ind + 2] = v;
        buf[ind + 3] = 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, [canvasElement, W, H, OW, OH, orientation, data, windowMin, windowMax]);

  return (
    <div className="images-grayscale">
      <Picture
        dataset={dataset}
        zoomArea={zoomArea}
        orientation={orientation}
        onOpen={onOpen}
      >
        <canvas ref={(elmt) => setCanvasElement(elmt)} width={OW} height={OH} />
      </Picture>
      <div className="images-controls">
        <Slider
          label="Brightness"
          min={0}
          max={100}
          step={1}
          showValue
          showField={false}
          value={brightness}
          onChange={setBrightness}
        />
        <Slider
          label="Contrast"
          min={0}
          max={100}
          step={1}
          showValue
          showField={false}
          value={contrast}
          onChange={setContrast}
        />
      </div>
    </div>
  );
};

type RegularImageItemProps = {
  dataset: Hdf5Dataset;
  data: DatasetDataType;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
};

const RegularImageItem: FunctionComponent<RegularImageItemProps> = (props) => {
  const { dataset } = props;
  if (dataset.shape.length === 2) {
    // I guess this is just a grayscale image
    return <GrayscaleImageItem {...props} />;
  } else if (dataset.shape.length === 3 && dataset.shape[2] === 3) {
    // I guess this is an RGB image
    return <RGBImageItem {...props} />;
  } else if (dataset.shape.length === 3 && dataset.shape[2] === 4) {
    // I guess this is an RGBA image
    return <RGBAImageItem {...props} />;
  } else {
    return (
      <div>Image not supported with shape: {dataset.shape.join(", ")}</div>
    );
  }
};

type RGBImageItemProps = {
  dataset: Hdf5Dataset;
  data: DatasetDataType;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
};

const RGBImageItem: FunctionComponent<RGBImageItemProps> = ({
  dataset,
  data,
  zoomArea,
  orientation,
  onOpen,
}) => {
  const H = dataset.shape[0];
  const W = dataset.shape[1];
  const { width: OW, height: OH } = orientedSize(W, H, orientation);

  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(
    null,
  );

  useEffect(() => {
    if (dataset.shape.length !== 3) {
      console.error("Unexpected dataset shape for RGB image: ", dataset.shape);
      return;
    }
    if (dataset.shape[2] !== 3) {
      console.error(
        "Unexpected number of channels for RGB image: ",
        dataset.shape[2],
      );
      return;
    }
    if (!canvasElement) return;
    const ctx = canvasElement.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.createImageData(OW, OH);
    const buf = imageData.data;
    for (let j = 0; j < OH; j++) {
      for (let i = 0; i < OW; i++) {
        const p = sourcePixel(i, j, W, H, orientation);
        const v1 = data[p * 3 + 0];
        const v2 = data[p * 3 + 1];
        const v3 = data[p * 3 + 2];
        const ind = (i + j * OW) * 4;
        buf[ind + 0] = v1;
        buf[ind + 1] = v2;
        buf[ind + 2] = v3;
        buf[ind + 3] = 255;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, [canvasElement, W, H, OW, OH, orientation, dataset, data]);

  return (
    <Picture
      dataset={dataset}
      zoomArea={zoomArea}
      orientation={orientation}
      onOpen={onOpen}
    >
      <canvas ref={(elmt) => setCanvasElement(elmt)} width={OW} height={OH} />
    </Picture>
  );
};

type RGBAImageItemProps = {
  dataset: Hdf5Dataset;
  data: DatasetDataType;
  zoomArea?: ZoomArea;
  orientation: Orientation;
  onOpen?: () => void;
};

const RGBAImageItem: FunctionComponent<RGBAImageItemProps> = ({
  dataset,
  data,
  zoomArea,
  orientation,
  onOpen,
}) => {
  const H = dataset.shape[0];
  const W = dataset.shape[1];
  const { width: OW, height: OH } = orientedSize(W, H, orientation);

  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(
    null,
  );

  useEffect(() => {
    if (dataset.shape.length !== 3) {
      console.error("Unexpected dataset shape for RGBA image: ", dataset.shape);
      return;
    }
    if (dataset.shape[2] !== 4) {
      console.error(
        "Unexpected number of channels for RGBA image: ",
        dataset.shape[2],
      );
      return;
    }
    if (!canvasElement) return;
    const ctx = canvasElement.getContext("2d");
    if (!ctx) return;
    const imageData = ctx.createImageData(OW, OH);
    const buf = imageData.data;
    for (let j = 0; j < OH; j++) {
      for (let i = 0; i < OW; i++) {
        const p = sourcePixel(i, j, W, H, orientation);
        const v1 = data[p * 4 + 0];
        const v2 = data[p * 4 + 1];
        const v3 = data[p * 4 + 2];
        const v4 = data[p * 4 + 3];
        const ind = (i + j * OW) * 4;
        buf[ind + 0] = v1;
        buf[ind + 1] = v2;
        buf[ind + 2] = v3;
        buf[ind + 3] = v4;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, [canvasElement, W, H, OW, OH, orientation, dataset, data]);

  return (
    <Picture
      dataset={dataset}
      zoomArea={zoomArea}
      orientation={orientation}
      onOpen={onOpen}
    >
      <canvas ref={(elmt) => setCanvasElement(elmt)} width={OW} height={OH} />
    </Picture>
  );
};

export default ImagesItemView;
