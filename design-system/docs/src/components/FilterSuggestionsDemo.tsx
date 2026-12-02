import { SearchField, type SearchSuggestion } from "@ui";
import { useState } from "react";

const KEYS: SearchSuggestion[] = [
  { value: "sub:", label: "sub:", meta: "Subject" },
  { value: "ses:", label: "ses:", meta: "Session" },
  {
    value: "modality:",
    label: "modality:",
    meta: "Data type folder, like micr or anat",
  },
  {
    value: "suffix:",
    label: "suffix:",
    meta: "File ending or BIDS suffix, like .nwb or bold",
  },
  { value: "sample:", label: "sample:", meta: "Sample" },
  { value: "stain:", label: "stain:", meta: "Stain" },
];
const SESSIONS: SearchSuggestion[] = [
  { value: "ses:SPIM", label: "SPIM", meta: "38,735 files" },
  { value: "ses:MRI", label: "MRI", meta: "1,618 files" },
  { value: "ses:OCT", label: "OCT", meta: "31 files" },
];

/** The Files filter on Dandiset 000026: the keys it uses, then a key's values. */
export default function FilterSuggestionsDemo() {
  const [text, setText] = useState("");
  const last = text.split(/\s+/).pop() ?? "";
  const suggestions = last.toLowerCase().startsWith("ses:")
    ? SESSIONS.filter((s) =>
        s.label.toLowerCase().startsWith(last.slice(4).toLowerCase()),
      )
    : last.includes(":")
      ? []
      : KEYS.filter((k) => k.value.startsWith(last.toLowerCase()));
  return (
    <div className="section-demo">
      <SearchField
        label="Filter files and folders"
        placeholder="Filter files and folders"
        size="md"
        value={text}
        onChange={setText}
        onSearch={() => {}}
        suggestions={suggestions}
        suggestionsLabel="Filter keys and values"
        onSuggestion={({ value }) =>
          setText(
            text.replace(/\S*$/, "") + value + (value.endsWith(":") ? "" : " "),
          )
        }
      />
    </div>
  );
}
