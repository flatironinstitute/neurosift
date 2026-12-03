import { MessageBox } from "@ui";
import { useEffect, useId, useState } from "react";

/** A Large Message box: Enter sends, Shift+Enter adds a line, Send shows loading for a moment, and sent messages list above it. */
export default function MessageBoxDemo() {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const helperId = useId();
  useEffect(() => {
    if (!sending) return;
    const done = setTimeout(() => setSending(false), 1500);
    return () => clearTimeout(done);
  }, [sending]);
  return (
    <div className="message-box-demo">
      <ol
        className="message-box-sent"
        aria-label="Sent messages"
        aria-live="polite"
      >
        {sent.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ol>
      <MessageBox
        label="Message"
        placeholder="Ask Neurosift"
        aria-describedby={helperId}
        value={text}
        onChange={setText}
        onSend={(message) => {
          setSent([...sent, message]);
          setText("");
          setSending(true);
        }}
        sending={sending}
      />
      <p id={helperId} className="message-box-helper">
        Enter to send, Shift+Enter for a new line
      </p>
    </div>
  );
}
