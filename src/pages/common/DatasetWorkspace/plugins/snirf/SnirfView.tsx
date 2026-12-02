import { FunctionComponent, useEffect, useRef } from "react";
import { DatasetPluginProps } from "../pluginInterface";
import Hdf5View from "../../../../NwbPage/Hdf5View/Hdf5View";
import "./SnirfView.css";

/** A SNIRF file is HDF5, so it opens in the HDF5 view, at the tab's height so the tree and details scroll apart. */
const SnirfView: FunctionComponent<DatasetPluginProps> = ({
  file,
  width,
  height,
}) => {
  const view = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (height)
      view.current?.style.setProperty("--snirf-height", `${height}px`);
  }, [height]);
  return (
    <div ref={view} className="snirf-view">
      <Hdf5View nwbUrl={file.urls[0]} width={width || 800} isExpanded={true} />
    </div>
  );
};

export default SnirfView;
