// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchField } from "./SearchField";

afterEach(cleanup);

const noop = () => {};

describe("SearchField", () => {
  it("is a search landmark with a labelled search input", () => {
    render(
      <SearchField
        label="Search Dandisets"
        value=""
        onChange={noop}
        onSearch={noop}
      />,
    );
    expect(screen.getByRole("search")).not.toBeNull();
    const input = screen.getByRole("searchbox", { name: "Search Dandisets" });
    expect(input.getAttribute("type")).toBe("search");
  });

  it("is Large by default and Medium in dense places", () => {
    const { rerender } = render(
      <SearchField label="Search" value="" onChange={noop} onSearch={noop} />,
    );
    expect(screen.getByRole("search").className).toBe(
      "ns-search ns-search--lg",
    );
    rerender(
      <SearchField
        label="Search"
        value=""
        onChange={noop}
        onSearch={noop}
        size="md"
      />,
    );
    expect(screen.getByRole("search").className).toBe(
      "ns-search ns-search--md",
    );
  });

  it("searches on Enter with the current query", () => {
    const onSearch = vi.fn();
    render(
      <SearchField
        label="Search"
        value="hippocampus"
        onChange={noop}
        onSearch={onSearch}
      />,
    );
    fireEvent.submit(screen.getByRole("search"));
    expect(onSearch).toHaveBeenCalledWith("hippocampus");
  });

  it("offers a clear button only once there is text", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <SearchField
        label="Search"
        value=""
        onChange={onChange}
        onSearch={noop}
      />,
    );
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    rerender(
      <SearchField
        label="Search"
        value="place cells"
        onChange={onChange}
        onSearch={noop}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("clears on Escape", () => {
    const onChange = vi.fn();
    render(
      <SearchField
        label="Search"
        value="place cells"
        onChange={onChange}
        onSearch={noop}
      />,
    );
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("shows a spinner in place of the clear button while results load, and says it's busy", () => {
    render(
      <SearchField
        label="Search"
        value="place cells"
        onChange={noop}
        onSearch={noop}
        loading
      />,
    );
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    expect(screen.getByRole("search").getAttribute("aria-busy")).toBe("true");
    expect(
      screen.getByRole("search").querySelector(".ns-spinner"),
    ).not.toBeNull();
  });

  it("is Extra Large on the home page", () => {
    render(
      <SearchField
        label="Search datasets"
        value=""
        onChange={noop}
        onSearch={noop}
        size="xl"
      />,
    );
    expect(screen.getByRole("search").className).toBe(
      "ns-search ns-search--xl",
    );
  });

  describe("with suggestions", () => {
    const suggestions = [
      { value: "sub:", label: "sub:", meta: "Subject" },
      { value: "ses:", label: "ses:", meta: "Session" },
    ];
    const renderWith = (props: Partial<Parameters<typeof SearchField>[0]>) =>
      render(
        <SearchField
          label="Filter files"
          value=""
          onChange={noop}
          onSearch={noop}
          suggestions={suggestions}
          suggestionsLabel="Filter keys"
          onSuggestion={noop}
          {...props}
        />,
      );

    it("is a combobox that lists them while it has focus", () => {
      renderWith({});
      const input = screen.getByRole("combobox", { name: "Filter files" });
      expect(input.getAttribute("aria-expanded")).toBe("false");
      fireEvent.focus(input);
      expect(input.getAttribute("aria-expanded")).toBe("true");
      const list = screen.getByRole("listbox", { name: "Filter keys" });
      expect(input.getAttribute("aria-controls")).toBe(list.id);
      expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
        "sub:Subject",
        "ses:Session",
      ]);
    });

    it("moves with the arrow keys and picks with Enter, without searching", () => {
      const onSuggestion = vi.fn();
      const onSearch = vi.fn();
      renderWith({ onSuggestion, onSearch });
      const input = screen.getByRole("combobox");
      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "ArrowDown" });
      const active = input.getAttribute("aria-activedescendant");
      expect(document.getElementById(active!)?.textContent).toBe("ses:Session");
      expect(
        document.getElementById(active!)?.getAttribute("aria-selected"),
      ).toBe("true");
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onSuggestion).toHaveBeenCalledWith(suggestions[1]);
      expect(onSearch).not.toHaveBeenCalled();
    });

    it("picks one on click", () => {
      const onSuggestion = vi.fn();
      renderWith({ onSuggestion });
      fireEvent.focus(screen.getByRole("combobox"));
      fireEvent.click(screen.getByRole("option", { name: /sub:/ }));
      expect(onSuggestion).toHaveBeenCalledWith(suggestions[0]);
    });

    it("closes the list on the first Escape and clears on the second", () => {
      const onChange = vi.fn();
      renderWith({ onChange, value: "ses" });
      const input = screen.getByRole("combobox");
      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: "Escape" });
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key: "Escape" });
      expect(onChange).toHaveBeenCalledWith("");
    });

    it("shows a title that names the list, and coded rows with a tag", () => {
      const recent = [
        {
          value: "/dandiset/000409",
          label: "IBL - Brain Wide Map",
          code: "000409",
          tag: "DANDI",
        },
        {
          value: "/openneuro-dataset/ds000117",
          label: "Multisubject, multimodal face processing",
          code: "ds000117",
          tag: "OpenNeuro",
        },
      ];
      const onSuggestion = vi.fn();
      renderWith({
        suggestions: recent,
        suggestionsLabel: undefined,
        suggestionsTitle: "Recently opened",
        onSuggestion,
      });
      fireEvent.focus(screen.getByRole("combobox"));
      expect(screen.getByText("Recently opened").tagName).toBe("P");
      screen.getByRole("listbox", { name: "Recently opened" });
      const options = screen.getAllByRole("option");
      expect(options[1].getAttribute("aria-label")).toBe(
        "Multisubject, multimodal face processing, ds000117, OpenNeuro",
      );
      expect(options[1].className).toContain("ns-search-suggestion--coded");
      expect(
        options[1].querySelector(".ns-search-suggestion-code")?.textContent,
      ).toBe("ds000117");
      expect(
        options[1].querySelector(".ns-search-suggestion-tag")?.textContent,
      ).toBe("OpenNeuro");
      fireEvent.click(options[0]);
      expect(onSuggestion).toHaveBeenCalledWith(recent[0]);
    });

    it("keeps focus in the field when the title is pressed", () => {
      renderWith({ suggestionsTitle: "Recently opened" });
      fireEvent.focus(screen.getByRole("combobox"));
      const press = new MouseEvent("mousedown", {
        bubbles: true,
        cancelable: true,
      });
      screen.getByText("Recently opened").dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
    });

    it("doesn't open with nothing to suggest", () => {
      renderWith({ suggestions: [] });
      const input = screen.getByRole("combobox");
      fireEvent.focus(input);
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });
});
