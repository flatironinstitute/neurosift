import { FunctionComponent, useEffect, useState } from "react";
import PlaneSegmentationView from "./PlaneSegmentationView";
import { useHdf5Group } from "@hdf5Interface";
import { EmptyState, LoadingState, Select } from "@ui";
import {
  useLinkedSettings,
  useShareSettings,
} from "@shared/shareLink/useShareSettings";
import "./PlaneSegmentationView.css";

type Props = {
  width: number;
  height: number;
  nwbUrl: string;
  path: string;
  condensed?: boolean;
};

const ImageSegmentationItemView: FunctionComponent<Props> = ({
  width,
  height,
  nwbUrl,
  path,
}) => {
  const group = useHdf5Group(nwbUrl, path);
  const linked = useLinkedSettings();

  const [selectedSegmentationName, setSelectedSegmentationName] = useState<
    string | undefined
  >(undefined);
  // Open on the plane in the link when the file has it, else the first.
  useEffect(() => {
    if (!group) return;
    if (group.subgroups.length === 0) return;
    const wanted = linked.get("plane");
    const names = group.subgroups.map((sg) => sg.name);
    setSelectedSegmentationName(
      wanted && names.includes(wanted) ? wanted : names[0],
    );
    // The link is read once, when the segmentation loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);
  // Keep the chosen plane in the link, so a reload or a shared link opens it.
  useShareSettings([
    {
      key: "plane",
      value: selectedSegmentationName ?? "",
      default: group?.subgroups[0]?.name ?? "",
      label: "the plane segmentation",
    },
  ]);

  if (!group)
    return <LoadingState label="Reading the segmentation" phase="loading" />;
  if (!selectedSegmentationName)
    return (
      <EmptyState title="No plane segmentations">
        This ImageSegmentation holds no PlaneSegmentation to draw.
      </EmptyState>
    );
  const picker =
    group.subgroups.length > 1 ? (
      <div className="segmentation-picker">
        <Select
          label="Plane segmentation"
          size="sm"
          value={selectedSegmentationName}
          onChange={setSelectedSegmentationName}
          options={group.subgroups.map((sg) => ({
            value: sg.name,
            label: sg.name,
          }))}
        />
      </div>
    ) : undefined;
  return (
    <PlaneSegmentationView
      width={width}
      height={height}
      imageSegmentationGroup={group}
      nwbUrl={nwbUrl}
      selectedSegmentationName={selectedSegmentationName}
      picker={picker}
    />
  );
};

export default ImageSegmentationItemView;
