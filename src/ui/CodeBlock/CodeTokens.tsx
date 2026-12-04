import { highlight, type Language } from "./highlight";
import "./CodeBlock.css";

/** One line of code in syntax colors, from the code tokens. */
export function CodeTokens({
  line,
  language,
}: {
  line: string;
  language?: Language;
}) {
  if (!language) return line;
  return highlight(line, language).map((token, i) =>
    token.kind === "text" ? (
      token.text
    ) : (
      <span key={i} className={`ns-code-${token.kind}`}>
        {token.text}
      </span>
    ),
  );
}
