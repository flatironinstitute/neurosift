import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from "react";
import { Badge } from "../Badge/Badge";
import { Icon } from "../Icon/Icon";
import { IconButton } from "../IconButton/IconButton";
import { Spinner } from "../Spinner/Spinner";
import "../base.css";
import "../field.css";
import "../Menu/Menu.css";
import "./SearchField.css";

/** One thing the field offers while you type: what it puts in, how it reads, and a short note. */
export interface SearchSuggestion {
  value: string;
  label: string;
  meta?: string;
  /** A short code in a fixed column before the label, such as a dataset ID; the label then reads as wrapping text. */
  code?: string;
  /** A tag at the row's end, such as an archive. */
  tag?: string;
}

interface SearchFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "className" | "style" | "size" | "value" | "onChange" | "type" | "id"
> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  /** Extra Large is the one search on the home page. */
  size?: "xl" | "lg" | "md";
  loading?: boolean;
  /** Turns the field into a combobox that lists these while it has focus. */
  suggestions?: SearchSuggestion[];
  /** Names the list of suggestions. */
  suggestionsLabel?: string;
  /** A heading shown over the list, which also names it. */
  suggestionsTitle?: string;
  onSuggestion?: (suggestion: SearchSuggestion) => void;
}

const ICON_SIZE = { xl: "lg", lg: "md", md: "sm" } as const;

export function SearchField({
  label,
  value,
  onChange,
  onSearch,
  size = "lg",
  loading = false,
  suggestions,
  suggestionsLabel,
  suggestionsTitle,
  onSuggestion,
  ...native
}: SearchFieldProps) {
  const id = useId();
  const listId = `${id}-suggestions`;
  const titleId = `${id}-suggestions-title`;
  const optionId = (index: number) => `${id}-suggestion-${index}`;
  const input = useRef<HTMLInputElement>(null);
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const combobox = suggestions !== undefined;
  const open = combobox && listOpen && suggestions.length > 0;

  // A new list starts with nothing highlighted, so Enter still searches.
  const [listed, setListed] = useState(suggestions);
  if (listed !== suggestions) {
    setListed(suggestions);
    setActive(-1);
  }
  useEffect(() => {
    if (open && active >= 0)
      document
        .getElementById(optionId(active))
        ?.scrollIntoView?.({ block: "nearest" });
    // optionId only joins strings from useId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const clear = () => {
    onChange("");
    input.current?.focus();
  };
  const pick = (suggestion: SearchSuggestion) => {
    onSuggestion?.(suggestion);
    setActive(-1);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (open) setListOpen(false);
      else onChange("");
      event.preventDefault();
      return;
    }
    if (!combobox || suggestions.length === 0) return;
    const last = suggestions.length - 1;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return setListOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step < 0 ? last : a + step > last ? 0 : a + step));
    } else if (event.key === "Enter" && open && active >= 0) {
      event.preventDefault();
      pick(suggestions[active]);
    }
  };

  return (
    <form
      role="search"
      className={`ns-search ns-search--${size}`}
      aria-busy={loading || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value);
      }}
    >
      <label className="ns-visually-hidden" htmlFor={id}>
        {label}
      </label>
      <Icon name="search" size={ICON_SIZE[size]} />
      <input
        {...native}
        ref={input}
        id={id}
        type="search"
        className="ns-search-input"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setListOpen(true);
        }}
        onKeyDown={onKeyDown}
        {...(combobox && {
          role: "combobox",
          "aria-expanded": open,
          "aria-controls": listId,
          "aria-autocomplete": "list" as const,
          "aria-activedescendant":
            open && active >= 0 ? optionId(active) : undefined,
          onFocus: (event) => {
            setListOpen(true);
            native.onFocus?.(event);
          },
          onBlur: (event) => {
            setListOpen(false);
            native.onBlur?.(event);
          },
        })}
      />
      {loading ? (
        <Spinner />
      ) : (
        value && (
          <IconButton
            icon="close"
            label="Clear search"
            variant="ghost"
            size="sm"
            onClick={clear}
          />
        )
      )}
      {open && (
        <div
          className="ns-menu-list ns-search-suggestions"
          // Keeps focus in the field, which closes the list on blur.
          onMouseDown={(event) => event.preventDefault()}
        >
          {suggestionsTitle && (
            <p id={titleId} className="ns-search-suggestions-title">
              {suggestionsTitle}
            </p>
          )}
          <ul
            id={listId}
            role="listbox"
            aria-label={
              suggestionsTitle ? undefined : (suggestionsLabel ?? label)
            }
            aria-labelledby={suggestionsTitle ? titleId : undefined}
            className="ns-search-suggestion-list"
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.value}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                // A coded row reads its label first, then the code and the tag.
                aria-label={
                  suggestion.code
                    ? [
                        ...new Set([
                          suggestion.label,
                          suggestion.code,
                          suggestion.tag,
                        ]),
                      ]
                        .filter(Boolean)
                        .join(", ")
                    : undefined
                }
                className={`ns-menu-item ns-search-suggestion${suggestion.code ? " ns-search-suggestion--coded" : ""}`}
                onClick={() => pick(suggestion)}
              >
                {suggestion.code && (
                  <span className="ns-search-suggestion-code">
                    {suggestion.code}
                  </span>
                )}
                <span className="ns-search-suggestion-label">
                  {suggestion.label}
                </span>
                {suggestion.meta && (
                  <span className="ns-menu-meta">{suggestion.meta}</span>
                )}
                {suggestion.tag && (
                  <span className="ns-search-suggestion-tag">
                    <Badge status="neutral">{suggestion.tag}</Badge>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
