import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";

// Used once at build time by scripts/prerender.mjs. Effects never render here: <Enhance>
// shows each one's static fallback until the page is live in a browser.
export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
