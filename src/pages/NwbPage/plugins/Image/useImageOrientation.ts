import { useState } from "react";
import {
  useLinkedSettings,
  useShareSettings,
} from "@shared/shareLink/useShareSettings";
import {
  decodeOrientation,
  encodeOrientation,
  type Orientation,
} from "./orientation";

/** The orientation, kept in the link as orient= so a reload or a shared link keeps it. */
export const useImageOrientation = (): [
  Orientation,
  (o: Orientation) => void,
] => {
  const linked = useLinkedSettings();
  const [orientation, setOrientation] = useState(() =>
    decodeOrientation(linked.get("orient")),
  );
  useShareSettings([
    {
      key: "orient",
      value: encodeOrientation(orientation),
      default: "",
      label: "the orientation",
    },
  ]);
  return [orientation, setOrientation];
};
