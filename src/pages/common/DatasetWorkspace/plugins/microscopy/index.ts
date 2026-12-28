import { lazy } from "react";
import { DatasetPlugin } from "../pluginInterface";

const MicroscopyView = lazy(() => import("./MicroscopyView"));

const microscopyPlugin: DatasetPlugin = {
  name: "microscopy",
  // Not *.zarr: those are mostly NWB, SpikeInterface or Neuroglancer data.
  type: ["*.ome.zarr", "*.nii.zarr", "*.tif", "*.tiff"],
  component: MicroscopyView,
  priority: 1,
};

export default microscopyPlugin;
