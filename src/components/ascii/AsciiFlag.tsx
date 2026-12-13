import { useMemo, useRef } from "react";
import { AsciiGrid, cellNoise, useAsciiLoop, type AsciiInput } from "./ascii";
import "./ascii.css";

// A capture-the-flag flag in ASCII for the CTF chapter: a pole, and a cloth that ripples in the
// wind with the flag itself written across it. Only the cloth's edges move, drawn with "_" and
// "-" at a third of a row's precision, and bands of shading run along it; the flag's text stays
// put so it can be read. The wind picks up as the pointer comes close, a tap is a gust, and the
// text turns pink while the pointer is on the cloth: captured.

const FLAG = "flag{h4ck_th3_g4rd3n_st4t3}";
const COLS = 37;
const ROWS = 14;
const POLE = 1; // the pole's column
const LEFT = 2; // the cloth's first column
const WIDTH = 33; // cloth, in columns
const TOP = 2.5; // the cloth's top edge, in rows, before the wind moves it
const HEIGHT = 7; // cloth, in rows
const TEXT_ROW = 5;
const TEXT_X = Math.floor((WIDTH - FLAG.length) / 2);
const K = 0.34; // ripples per column

const CLOTH = 0, INK = 1, PINK = 2;
const LAYERS = 3;
const FILL = Array.from(" .:-=+", (ch) => ch.charCodeAt(0));
const code = (ch: string) => ch.charCodeAt(0);
const UNDER = code("_"), DASH = code("-");

type Wind = { phase: number; amp: number; captured: boolean };

// An edge at `y` rows: "_" sits at the bottom of a cell and "-" in its middle, so the edge lands
// in the right third of a row.
function edge(y: number): [row: number, ch: number] {
  const row = Math.floor(y), third = (y - row) * 3;
  return third < 1 ? [row - 1, UNDER] : third < 2 ? [row, DASH] : [row, UNDER];
}

function draw(grid: AsciiGrid, { phase, amp, captured }: Wind) {
  grid.clear();
  grid.set(INK, POLE, 0, code("o"));
  for (let row = 1; row < ROWS - 1; row++) grid.set(INK, POLE, row, code("|"));
  grid.set(INK, POLE - 1, ROWS - 1, UNDER);
  grid.set(INK, POLE, ROWS - 1, code("|"));
  grid.set(INK, POLE + 1, ROWS - 1, UNDER);

  // How far the cloth lifts at column x: none at the pole, more towards the free end, plus a
  // little droop when the wind drops. Kept under a row, so the text row is never touched.
  const sag = Math.max(0, 0.7 - amp * 0.45);
  const lift = (x: number) => {
    const f = x / WIDTH;
    return Math.max(-0.95, Math.min(0.95, (0.3 + 0.22 * amp) * f ** 0.8 * Math.sin(K * x - phase) + sag * f * f));
  };
  for (let i = 0; i < WIDTH; i++) {
    const col = LEFT + i, x = i + 0.5, off = lift(x);
    const [topRow, topCh] = edge(TOP + off);
    const [bottomRow, bottomCh] = edge(TOP + HEIGHT + off * 0.85);
    grid.set(INK, col, topRow, topCh);
    grid.set(INK, col, bottomRow, bottomCh);
    // Bright where the cloth turns up to the light, shaded where it turns away.
    const slope = lift(x + 0.5) - lift(x - 0.5);
    for (let row = topRow + 1; row < bottomRow; row++) {
      if (row === TEXT_ROW) {
        const letter = i - TEXT_X;
        if (letter >= 0 && letter < FLAG.length) { grid.set(captured ? PINK : INK, col, row, code(FLAG[letter])); continue; }
        if (letter >= -1 && letter <= FLAG.length) continue; // a blank either side of the text
      }
      const shade = Math.min(0.999, Math.max(0, 0.38 + slope * 1.6 + (cellNoise(col, row) - 0.5) * 0.3));
      grid.set(CLOTH, col, row, FILL[Math.floor(shade * FILL.length)]);
    }
  }
}

// The prerendered still, and all that visitors who prefer reduced motion see: a gentle ripple.
const STILL = (() => {
  const grid = new AsciiGrid(COLS, ROWS, LAYERS);
  draw(grid, { phase: 1.2, amp: 0.9, captured: false });
  return grid.texts();
})();

export function AsciiFlag({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pres = useRef<(HTMLPreElement | null)[]>([]);
  const frame = useMemo(() => {
    const grid = new AsciiGrid(COLS, ROWS, LAYERS);
    const wind: Wind = { phase: 1.2, amp: 0.9, captured: false };
    let last = -1;
    return (t: number, { x, y, near, taps, width, height }: AsciiInput) => {
      const dt = last < 0 ? 0 : Math.min(0.1, t - last);
      last = t;
      // How close the pointer is to the middle of the cloth, in pixels.
      const cx = (LEFT + WIDTH / 2) / COLS, cy = (TOP + HEIGHT / 2) / ROWS;
      const dist = near ? Math.hypot((x - cx) * width, (y - cy) * height) : Infinity;
      const close = Math.max(0, 1 - dist / 260);
      let gust = 0;
      for (const tap of taps) gust = Math.max(gust, 1 - (t - tap.t) / 1.4);
      const target = 0.9 + 1.0 * close + 0.9 * Math.max(0, gust);
      wind.amp += (target - wind.amp) * Math.min(1, dt * 2.5);
      wind.phase += dt * (2.4 + 1.8 * (wind.amp - 0.9));
      const inside = near && x >= LEFT / COLS && x <= (LEFT + WIDTH) / COLS && y >= (TOP - 1) / ROWS && y <= (TOP + HEIGHT + 1) / ROWS;
      wind.captured = inside;
      draw(grid, wind);
      grid.paint(pres.current);
    };
  }, []);
  useAsciiLoop(host, frame, 24);
  return (
    <div ref={host} className={`ascii ascii-flag ${className}`} aria-hidden="true">
      {STILL.map((text, i) => <pre key={i} ref={(el) => { pres.current[i] = el; }} className={`ascii__layer ascii-flag__l${i}`}>{text}</pre>)}
    </div>
  );
}
