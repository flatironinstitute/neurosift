import { ResizeHandle, useCssVars } from "@ui";
import { useState } from "react";

const DEFAULT = 160;

/** A side panel on the right of a stand-in page, resized from its left edge, as Sift AI is. */
export default function ResizeDemo() {
  const [width, setWidth] = useState(DEFAULT);
  const demo = useCssVars<HTMLDivElement>({ "--resize-demo-width": width });
  return (
    <div ref={demo} className="resize-demo">
      <div className="resize-demo-page type-caption">Files</div>
      <ResizeHandle
        className="resize-demo-handle"
        label="Resize panel"
        value={width}
        min={DEFAULT}
        max={280}
        side="after"
        onChange={setWidth}
        onReset={() => setWidth(DEFAULT)}
      />
      <div className="resize-demo-panel type-caption">{`Panel, ${width}px`}</div>
    </div>
  );
}
