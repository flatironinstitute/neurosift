import { Button, SearchField } from "@ui";
import { useState } from "react";

/** The home page's Extra Large search with Sift AI; Astro can't pass the button as a React prop. */
export default function HomeSearchDemo() {
  const [query, setQuery] = useState("");
  return (
    <SearchField
      label="Search datasets"
      value={query}
      onChange={setQuery}
      onSearch={() => {}}
      size="xl"
      placeholder="Search 2,658 datasets in DANDI, EMBER and OpenNeuro"
      action={
        <Button
          variant="primary"
          size="lg"
          href="https://chat.neurosift.app/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Sift AI
        </Button>
      }
    />
  );
}
