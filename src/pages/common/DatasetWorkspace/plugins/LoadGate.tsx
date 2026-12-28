import { EmptyState } from "@ui";
import { ReactNode, useState } from "react";

interface LoadGateProps {
  /** File size in bytes. */
  size: number;
  /** How the image is read, and what a large one may do. */
  note: string;
  children: ReactNode;
}

/** Shows an image at once up to 100 MB, and asks before loading a larger one. */
const LoadGate = ({ size, note, children }: LoadGateProps) => {
  const [confirmed, setConfirmed] = useState(false);
  const sizeMB = size / (1024 * 1024);
  if (confirmed || sizeMB <= 100) return <>{children}</>;
  const label = `${sizeMB.toFixed(1)} MB`;
  return (
    <EmptyState
      icon="image"
      title={`Load this ${label} file?`}
      action={{
        label:
          sizeMB > 2000
            ? `Load ${label} anyway (not recommended)`
            : `Load ${label} anyway`,
        onClick: () => setConfirmed(true),
      }}
    >
      {note}
    </EmptyState>
  );
};

export default LoadGate;
