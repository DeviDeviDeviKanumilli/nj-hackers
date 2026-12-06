import { useEffect, useRef, type KeyboardEvent } from "react";
import { gullRun, type GullRun } from "./gullRun";

const JUMP_KEYS = new Set([" ", "ArrowUp", "w", "W", "Enter"]);

// The hero's arcade cabinet, with Gull Run on its screen. Click or tap the screen, or focus it
// and press Space, to start and to jump; the cabinet's button does the same.
export function Cabinet() {
  const screen = useRef<HTMLCanvasElement>(null);
  const game = useRef<GullRun | null>(null);

  useEffect(() => {
    const canvas = screen.current;
    if (!canvas) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    game.current = gullRun(canvas, { reducedMotion });
    return () => game.current?.destroy();
  }, []);

  const press = () => game.current?.press();
  const onKeyDown = (event: KeyboardEvent) => {
    if (!JUMP_KEYS.has(event.key)) return;
    event.preventDefault(); // Space would scroll the page
    if (!event.repeat) press();
  };

  return (
    <figure className="cab">
      <div className="cab__marquee" aria-hidden="true">Gull Run</div>
      <div className="cab__bezel">
        <canvas
          ref={screen}
          className="cab__screen"
          tabIndex={0}
          aria-label="Gull Run, a tiny game: a seagull running down the boardwalk. Press Space, or tap, to start and to jump."
          onPointerDown={(event) => { event.currentTarget.focus(); press(); }}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="cab__panel">
        <span className="cab__stick" aria-hidden="true" />
        <button type="button" className="cab__button" onClick={press}>Jump</button>
      </div>
      <figcaption className="cab__note">Click the screen to start. Space or tap to jump, twice for a double jump.</figcaption>
    </figure>
  );
}
