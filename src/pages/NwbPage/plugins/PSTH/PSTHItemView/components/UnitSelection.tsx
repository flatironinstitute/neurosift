import { Checkbox, LoadingState } from "@ui";
import { FunctionComponent } from "react";
import { DirectSpikeTrainsClient } from "../DirectSpikeTrainsClient";
import "./PSTHControls.css";

type UnitsSelectionProps = {
  unitIds?: (number | string)[];
  selectedUnitIds: (number | string)[];
  setSelectedUnitIds: (x: (number | string)[]) => void;
  sortUnitsByVariable: [string, "asc" | "desc"] | undefined;
  sortUnitsByValues: { [unitId: string | number]: number | string } | undefined;
  spikeTrainsClient: DirectSpikeTrainsClient | undefined;
};

// Short numbers as they are, very small or large ones in exponent form, 3 significant digits.
const formatValue = (v: number | string | undefined) => {
  if (typeof v !== "number") return v === undefined ? "" : String(v);
  const abs = Math.abs(v);
  if (abs !== 0 && (abs < 0.001 || abs >= 1e6)) return v.toExponential(2);
  return v.toLocaleString("en-US", { maximumSignificantDigits: 3 });
};

/** Units to plot, with their spike counts and, when sorted, the sort column; the first box picks all or none. */
const UnitSelectionComponent: FunctionComponent<UnitsSelectionProps> = ({
  unitIds,
  selectedUnitIds,
  setSelectedUnitIds,
  sortUnitsByVariable,
  sortUnitsByValues,
  spikeTrainsClient,
}) => {
  if (!unitIds)
    return <LoadingState label="Reading the units" phase="loading" />;
  const n = selectedUnitIds.length;
  const sortedBy = sortUnitsByVariable?.[0];
  return (
    <div
      className={
        sortedBy ? "psth-checklist psth-checklist--sorted" : "psth-checklist"
      }
    >
      <Checkbox
        label="All units"
        checked={n === 0 ? false : n === unitIds.length ? true : "mixed"}
        onChange={() => setSelectedUnitIds(n > 0 ? [] : unitIds)}
        count={
          sortedBy ? (
            <>
              <span className="psth-sort-value" title={sortedBy}>
                {sortedBy}
              </span>
              <span>Spikes</span>
            </>
          ) : (
            "Spikes"
          )
        }
      />
      {unitIds.map((unitId) => {
        const spikes = spikeTrainsClient?.numSpikesForUnit(unitId);
        const spikeText =
          spikes !== undefined ? spikes.toLocaleString("en-US") : undefined;
        const value = sortUnitsByValues?.[unitId];
        return (
          <Checkbox
            key={unitId}
            label={`Unit ${unitId}`}
            checked={selectedUnitIds.includes(unitId)}
            count={
              sortedBy ? (
                <>
                  <span className="psth-sort-value" title={String(value ?? "")}>
                    {formatValue(value)}
                  </span>
                  <span>{spikeText}</span>
                </>
              ) : (
                spikeText
              )
            }
            onChange={(on) =>
              setSelectedUnitIds(
                on
                  ? [...selectedUnitIds, unitId]
                  : selectedUnitIds.filter((x) => x !== unitId),
              )
            }
          />
        );
      })}
    </div>
  );
};

export default UnitSelectionComponent;
