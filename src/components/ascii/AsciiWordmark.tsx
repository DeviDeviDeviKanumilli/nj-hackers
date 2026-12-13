import { useCallback, useMemo, useRef } from "react";
import { AsciiGrid, RAMP, cellDistance, cellNoise, codes, useAsciiLoop, type AsciiInput } from "./ascii";
import { sampleImage, useImageGrid } from "./image";
import "./ascii.css";

// The NJ Hackers logo, big, in ASCII along the bottom of the footer. The logo SVG is sampled
// into character cells in the browser: solid strokes in "#", their edges in lighter punctuation,
// and the logo's pink bar becomes a blinking terminal cursor. A glint runs across it every few
// seconds. The pointer is a spotlight: under it the strokes spell out "HACK THE GARDEN STATE"
// and the empty grid around them shows. A tap sends a ring out. SiteFooter loads this lazily;
// until then, and when saving data or without JavaScript, the logo itself stands in the same
// box, dimmed. For reduced motion it's drawn once and holds still.

export const LOGO = "/brand/nj-hackers-logo-white.svg";
const URLS = [LOGO];
const PHRASE = codes("HACKTHEGARDENSTATE");
const RAMP_CODES = codes(RAMP);
const SOLID = "#".charCodeAt(0);
const DIM = 0, MID = 1, BRIGHT = 2, PINK = 3;
const LAYERS = 4;
const EMPTY = 0, EDGE = 1, FILL = 2, BAR = 3;
const GLINT_EVERY = 7, GLINT_FOR = 2.4;

type Mark = { grid: AsciiGrid; kind: Uint8Array; code: Uint16Array; letter: Uint16Array };

// Each cell: empty, an edge (partly covered), a solid stroke, or the pink bar.
function buildMark(img: HTMLImageElement, cols: number, rows: number): Mark {
  const { alpha, red, green } = sampleImage(img, cols, rows);
  const n = cols * rows;
  const kind = new Uint8Array(n), code = new Uint16Array(n), letter = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const cover = alpha[i];
    if (cover < 0.12) continue;
    const col = i % cols, row = (i - col) / cols;
    kind[i] = red[i] > 0.7 && green[i] < 0.55 ? BAR : cover >= 0.6 ? FILL : EDGE;
    code[i] = cover >= 0.6 ? SOLID : RAMP_CODES[Math.min(5, 1 + Math.floor(cover * 7))];
    letter[i] = PHRASE[(col + row * 3) % PHRASE.length];
  }
  return { grid: new AsciiGrid(cols, rows, LAYERS), kind, code, letter };
}

// One frame. With no time it's the still: the logo dim, the cursor on.
function drawMark({ grid, kind, code, letter }: Mark, t?: number, input?: AsciiInput) {
  grid.clear();
  const { cols, rows } = grid;
  const into = (t ?? 0) % GLINT_EVERY;
  const glintAt = t !== undefined && into < GLINT_FOR ? -0.25 + (into / GLINT_FOR) * 1.5 : -9;
  const cursorOn = t === undefined || t % 1.06 < 0.53;
  const pointer = !!input && input.near;
  const taps = input?.taps ?? [];
  const width = input?.width ?? 1, height = input?.height ?? 1;
  const reach = Math.min(130, Math.max(60, height * 0.7));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col, k = kind[i];
      if (k === EMPTY && !pointer && !taps.length) continue;
      if (k === BAR) { if (cursorOn) grid.set(PINK, col, row, code[i]); continue; }
      const glow = pointer ? 1 - cellDistance(col, row, cols, rows, input!.x, input!.y, width, height) / reach : 0;
      let ring = 0;
      for (const tap of taps) {
        const age = t! - tap.t;
        if (age < 0 || age > 1.4) continue;
        const off = Math.abs(cellDistance(col, row, cols, rows, tap.x, tap.y, width, height) - age * 420);
        if (off < 26) ring = Math.max(ring, (1 - off / 26) * (1 - age / 1.4));
      }
      if (k === EMPTY) {
        // The spotlight shows the grid the logo is drawn on.
        const level = Math.floor(Math.max(glow * 0.9, ring) * 3 + cellNoise(col, row) * 0.7);
        if (level > 0) grid.set(level > 1 ? MID : DIM, col, row, RAMP_CODES[Math.min(2, level)]);
        continue;
      }
      const glint = 1 - Math.abs((col + 0.5) / cols + 0.2 * (row + 0.5) / rows - glintAt) / 0.05;
      const energy = Math.max(glint, glow, ring);
      // Under the spotlight a stroke shows the message it's written in.
      const ch = k === FILL && glow > 0.08 ? letter[i] : code[i];
      grid.set(energy > 0.55 ? BRIGHT : energy > 0.1 ? MID : DIM, col, row, ch);
    }
  }
}

export default function AsciiWordmark({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pres = useRef<(HTMLPreElement | null)[]>([]);
  const mark = useRef<Mark | null>(null);

  useImageGrid(host, URLS, useCallback(([img]: HTMLImageElement[], cols: number, rows: number) => {
    mark.current = buildMark(img, cols, rows);
    drawMark(mark.current);
    mark.current.grid.paint(pres.current);
  }, []));

  const frame = useMemo(() => (t: number, input: AsciiInput) => {
    const current = mark.current;
    if (!current) return;
    drawMark(current, t, input);
    current.grid.paint(pres.current);
  }, []);
  useAsciiLoop(host, frame, 24);

  return (
    <div ref={host} className={`ascii ascii-mark ${className}`} aria-hidden="true">
      <img className="ascii-mark__logo" src={LOGO} alt="" width={5775} height={955} loading="lazy" decoding="async" />
      {Array.from({ length: LAYERS }, (_, i) => <pre key={i} ref={(el) => { pres.current[i] = el; }} className={`ascii__layer ascii-mark__l${i}`} />)}
    </div>
  );
}
