import { FunctionComponent } from "react";
import LoadGate from "../LoadGate";
import { DatasetPluginProps } from "../pluginInterface";
import MicroscopyViewer from "./MicroscopyViewer";

const MicroscopyView: FunctionComponent<DatasetPluginProps> = ({
  file,
  height,
}) => (
  <LoadGate
    key={file.urls[0]}
    size={file.size}
    note="Only the parts in view are read, but a file this large may be slow or fail to load."
  >
    <MicroscopyViewer
      fileUrl={file.urls[0]}
      filename={file.filename}
      height={height}
    />
  </LoadGate>
);

export default MicroscopyView;
