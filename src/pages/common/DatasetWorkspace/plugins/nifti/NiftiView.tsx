import { FunctionComponent } from "react";
import LoadGate from "../LoadGate";
import { DatasetPluginProps } from "../pluginInterface";
import NiftiViewer from "./components/NiftiViewer";

const NiftiView: FunctionComponent<DatasetPluginProps> = ({ file, height }) => (
  <LoadGate
    key={file.urls[0]}
    size={file.size}
    note="The volume is read in your browser, and a file this large may be slow or fail to load."
  >
    <NiftiViewer fileUrl={file.urls[0]} height={height} />
  </LoadGate>
);

export default NiftiView;
