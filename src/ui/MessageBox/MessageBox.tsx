import {
  useId,
  type FormEvent,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
} from "react";
import { Button } from "../Button/Button";
import { useCssVars } from "../useCssVars";
import "../base.css";
import "../field.css";
import "../TextArea/TextArea.css";
import "./MessageBox.css";

interface MessageBoxProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "className" | "style" | "value" | "onChange" | "id" | "rows" | "onSubmit"
> {
  /** Names the box for screen readers; the placeholder and Send name it on screen. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSend: (message: string) => void;
  /** Extra large is the Neurosift AI home's one box; Large is for a conversation and the side panel. */
  size?: "xl" | "lg";
  /** An answer is coming: Send shows loading and nothing more is sent. */
  sending?: boolean;
  /** Locks the box and Send, for a stopped chat, an error or a missing API key. */
  disabled?: boolean;
  /** The box grows with its text up to this many lines, then scrolls. */
  maxRows?: number;
  sendLabel?: string;
}

/** Where people type to Sift AI, with Send inside. Enter sends; Shift+Enter adds a line. */
export function MessageBox({
  label,
  value,
  onChange,
  onSend,
  size = "lg",
  sending = false,
  disabled = false,
  maxRows = 6,
  sendLabel = "Send",
  ...native
}: MessageBoxProps) {
  const id = useId();
  const area = useCssVars<HTMLTextAreaElement>({
    "--ns-text-area-max-rows": String(Math.max(1, maxRows)),
  });
  const ready = value.trim() !== "" && !sending && !disabled;
  const send = () => {
    if (ready) onSend(value);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    native.onKeyDown?.(event);
    if (
      event.defaultPrevented ||
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    send();
  };
  return (
    <form
      className={`ns-message-box ns-message-box--${size}`}
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        send();
      }}
    >
      <label className="ns-visually-hidden" htmlFor={id}>
        {label}
      </label>
      <textarea
        {...native}
        ref={area}
        id={id}
        rows={1}
        className="ns-field-input ns-text-area ns-message-box-input"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <Button
        type="submit"
        variant="primary"
        size={size === "xl" ? "lg" : "md"}
        disabled={disabled || (!value.trim() && !sending)}
        loading={sending}
      >
        {sendLabel}
      </Button>
    </form>
  );
}
