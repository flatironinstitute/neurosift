import { StatusBar as Bar } from "@ui";
import { useEffect, useState } from "react";
import buildInfo from "../build-info.json";
import { getStatusItems, registerStatusCallback } from "./StatusBarContext";
import { statusDetails, statusWords } from "./statusWords";

/** The app’s status bar: the build, and what the open file has read so far. */
const StatusBar: React.FC = () => {
  const [items, setItems] = useState(getStatusItems());
  useEffect(() => registerStatusCallback(setItems), []);
  const words = statusWords(items);
  return (
    <Bar
      version={`v${buildInfo.version}`}
      items={words}
      details={statusDetails(words)}
    />
  );
};

export default StatusBar;
