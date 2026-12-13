import type { CSSProperties } from "react";
import "./typing.css";

// Type through the real text so the heading keeps its final size and line breaks.
export function TypingText({ text, startAt = 0, totalLength = Array.from(text).length }: {
  text: string;
  startAt?: number;
  totalLength?: number;
}) {
  const interval = Math.min(70, 840 / totalLength);
  return (
    <span className="typing-text" aria-hidden="true" style={{ ["--typing-interval" as string]: `${interval}ms` }}>
      {Array.from(text).map((letter, index) => letter === " " ? letter : (
        <span key={index} className="typing-text__letter" style={{ ["--typing-index" as string]: startAt + index } as CSSProperties}>{letter}</span>
      ))}
    </span>
  );
}
