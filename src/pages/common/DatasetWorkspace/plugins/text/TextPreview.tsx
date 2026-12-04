import { CodeTokens, Disclosure } from "@ui";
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

/** A file's text in the code face; past PREVIEW_LINES, the rest waits behind Show all. */
const TextPreview = ({
  text,
  language,
}: {
  text: string;
  /** Colors the text as this language; plain text without one. */
  language?: "json";
}) => {
  const [open, setOpen] = useState(false);
  const lines = text.split("\n");
  if (lines.length <= PREVIEW_LINES)
    return (
      <div className="text-preview-view">
        <pre className="text-preview">
          <Lines lines={lines} language={language} />
        </pre>
      </div>
    );
  return (
    <div className="text-preview-view">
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
