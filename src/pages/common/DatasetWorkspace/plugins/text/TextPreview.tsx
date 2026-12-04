import { Button, CodeTokens, Disclosure } from "@ui";
import { Fragment, useState } from "react";
import "./TextPreview.css";

const PREVIEW_LINES = 200;

/** Lines in the code face, in syntax colors when the language is known. */
const Lines = ({ lines, language }: { lines: string[]; language?: "json" }) =>
  lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && "\n"}
      <CodeTokens line={line} language={language} />
    </Fragment>
  ));

/** The line count and a Copy button for the whole file, as Copy table does for TSV. */
const Bar = ({
  count,
  copyLabel,
  onCopy,
}: {
  count: number;
  copyLabel: string;
  onCopy: () => void;
}) => (
  <div className="text-preview-bar">
    <p className="text-preview-count">
      {count.toLocaleString("en-US")} {count === 1 ? "line" : "lines"}
    </p>
    <Button size="sm" icon="copy" onClick={onCopy}>
      {copyLabel}
    </Button>
  </div>
);

/** A file's text in the code face; past PREVIEW_LINES, the rest waits behind Show all. */
const TextPreview = ({
  text,
  language,
  copyLabel = "Copy text",
  onCopy,
}: {
  text: string;
  /** Colors the text as this language; plain text without one. */
  language?: "json";
  /** Names the Copy button, such as Copy JSON. */
  copyLabel?: string;
  /** Copies the whole file, including lines past the first 200. No button without it. */
  onCopy?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const lines = text.split("\n");
  const bar = onCopy && (
    <Bar count={lines.length} copyLabel={copyLabel} onCopy={onCopy} />
  );
  if (lines.length <= PREVIEW_LINES)
    return (
      <div className="text-preview-view">
        {bar}
        <pre className="text-preview">
          <Lines lines={lines} language={language} />
        </pre>
      </div>
    );
  return (
    <div className="text-preview-view">
      {bar}
      <pre className="text-preview">
        <Lines lines={lines.slice(0, PREVIEW_LINES)} language={language} />
      </pre>
      <Disclosure
        label={`Show all ${lines.length.toLocaleString("en-US")} lines`}
        expandedLabel={`Hide the last ${(lines.length - PREVIEW_LINES).toLocaleString("en-US")} lines`}
        open={open}
        onToggle={setOpen}
      >
        <pre className="text-preview">
          <Lines lines={lines.slice(PREVIEW_LINES)} language={language} />
        </pre>
      </Disclosure>
    </div>
  );
};

export default TextPreview;
