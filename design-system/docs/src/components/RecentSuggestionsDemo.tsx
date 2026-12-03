import { SearchField, type SearchSuggestion } from "@ui";
import { useState } from "react";

const RECENT: SearchSuggestion[] = [
  {
    value: "#dandiset-000673",
    label:
      "Data for: Control of working memory by phase–amplitude coupling of human hippocampal neurons",
    code: "000673",
    tag: "DANDI",
  },
  {
    value: "#dandiset-000409",
    label: "IBL - Brain Wide Map",
    code: "000409",
    tag: "DANDI",
  },
  {
    value: "#openneuro-ds000117",
    label: "Multisubject, multimodal face processing",
    code: "ds000117",
    tag: "OpenNeuro",
  },
];

/** Home's search: the empty field lists Recently opened; typing hides it. */
export default function RecentSuggestionsDemo() {
  const [text, setText] = useState("");
  return (
    <div className="section-demo">
      <SearchField
        label="Search datasets"
        placeholder="Try “place cells in rat hippocampus” or “epilepsy”"
        size="xl"
        value={text}
        onChange={setText}
        onSearch={() => {}}
        suggestions={text ? [] : RECENT}
        suggestionsTitle="Recently opened"
        onSuggestion={({ value }) => {
          location.hash = value;
        }}
      />
    </div>
  );
}
