import { Button, DescriptionList } from "@ui";
import "./SelectedRoi.css";

type Props = {
  /** The selected ROI, with its id, pixel count and center in image pixels. */
  selected?: { id: string; pixels: number; x: number; y: number };
  onClear: () => void;
};

/** The Selected ROI section beside the masks: its facts and Clear selection, or how to pick one. */
const SelectedRoi = ({ selected, onClear }: Props) => (
  <section className="selected-roi" aria-labelledby="selected-roi-heading">
    <h3 id="selected-roi-heading" className="selected-roi-heading">
      Selected ROI
    </h3>
    {selected ? (
      <>
        <DescriptionList
          label="Selected ROI"
          items={[
            { term: "ID", value: selected.id, code: true },
            {
              term: "Pixels",
              value: selected.pixels.toLocaleString("en-US"),
            },
            {
              term: "Center",
              value: `${Math.round(selected.x)}, ${Math.round(selected.y)}`,
            },
          ]}
        />
        <Button size="sm" onClick={onClear} aria-keyshortcuts="Escape">
          Clear selection
        </Button>
      </>
    ) : (
      <p className="selected-roi-hint">Click a mask to select it.</p>
    )}
  </section>
);

export default SelectedRoi;
