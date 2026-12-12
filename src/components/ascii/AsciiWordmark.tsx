import { useEffect, useMemo, useRef } from "react";
import { AsciiGrid, RAMP, cellDistance, cellNoise, useAsciiLoop, type AsciiInput } from "./ascii";
import "./ascii.css";

// The NJ Hackers logo, big, in ASCII along the bottom of the footer. The logo SVG is sampled
// into character cells in the browser: solid strokes in "#", their edges in lighter punctuation,
// and the logo's pink bar becomes a blinking terminal cursor. A glint runs across it every few
// seconds. The pointer is a spotlight: under it the strokes spell out "HACK THE GARDEN STATE"
// and the empty grid around them shows. A tap sends a ring out. SiteFooter loads this lazily;
// until then, and without JavaScript or motion, the logo itself stands in the same box, dimmed.

const LOGO = "/brand/nj-hackers-logo-white.svg";
const PHRASE = Array.from("HACKTHEGARDENSTATE", (ch) => ch.charCodeAt(0));
const RAMP_CODES = Array.from(RAMP, (ch) => ch.charCodeAt(0));
const SOLID = "#".charCodeAt(0);
const DIM = 0, MID = 1, BRIGHT = 2, PINK = 3;
const LAYERS = 4;
const EMPTY = 0, EDGE = 1, FILL = 2, BAR = 3;
const GLINT_EVERY = 7, GLINT_FOR = 2.4;

type Mark = { grid: AsciiGrid; kind: Uint8Array; code: Uint16Array; letter: Uint16Array };

// The logo as an image with a real size (Firefox won't draw an SVG without one), loaded once.
let logo: Promise<HTMLImageElement> | undefined;
function loadLogo() {
  logo ??= fetch(LOGO)
    .then((response) => { if (!response.ok) throw new Error(`${LOGO}: ${response.status}`); return response.text(); })
    .then(async (svg) => {
      const [, , w, h] = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 6 1").split(/[\s,]+/).map(Number);
      const sized = svg.replace("<svg ", `<svg width="${w}" height="${h}" `);
      const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
      const img = new Image();
      img.src = url;
      try { await img.decode(); } finally { URL.revokeObjectURL(url); }
      return img;
    });
  return logo;
}

// Sample the logo into cols x rows cells: how much of each cell it covers, and whether that's pink.
function sampleMark(img: HTMLImageElement, cols: number, rows: number): Mark {
  const SX = 3, SY = 5; // samples per cell, roughly a cell's 0.6 : 1 shape
  const canvas = document.createElement("canvas");
  canvas.width = cols * SX;
  canvas.height = rows * SY;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const grid = new AsciiGrid(cols, rows, LAYERS);
  const kind = new Uint8Array(cols * rows), code = new Uint16Array(cols * rows), letter = new Uint16Array(cols * rows);
  if (!ctx) return { grid, kind, code, letter };
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let alpha = 0, inked = 0, pink = 0;
      for (let y = 0; y < SY; y++) {
        for (let x = 0; x < SX; x++) {
          const p = ((row * SY + y) * canvas.width + col * SX + x) * 4;
          alpha += data[p + 3];
          if (data[p + 3] < 40) continue;
          inked++;
          if (data[p] > 180 && data[p + 1] < 140) pink++;
        }
      }
      const cover = alpha / (255 * SX * SY), i = row * cols + col;
      if (cover < 0.12) continue;
      kind[i] = pink > inked / 2 ? BAR : cover >= 0.6 ? FILL : EDGE;
      code[i] = cover >= 0.6 ? SOLID : RAMP_CODES[Math.min(5, 1 + Math.floor(cover * 7))];
      letter[i] = PHRASE[(col + row * 3) % PHRASE.length];
    }
  }
  return { grid, kind, code, letter };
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

  // Build the grid now (SiteFooter mounts this once the footer is near), and again when its size changes.
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let img: HTMLImageElement | undefined, queued = 0, gone = false;
    const build = () => {
      queued = 0;
      if (!img || gone) return;
      const size = parseFloat(getComputedStyle(el).fontSize) || 10;
      const cols = Math.max(24, Math.floor(el.clientWidth / (size * 0.6)));
      const rows = Math.max(4, Math.round(el.clientHeight / size));
      if (mark.current && mark.current.grid.cols === cols && mark.current.grid.rows === rows) return;
      mark.current = sampleMark(img, cols, rows);
      drawMark(mark.current);
      mark.current.grid.paint(pres.current);
      el.dataset.ready = "";
    };
    Promise.all([loadLogo(), document.fonts?.load('400 10px "IBM Plex Mono"')])
      .then(([loaded]) => { img = loaded; build(); })
      .catch(() => { /* keep the plain logo */ });
    const ro = new ResizeObserver(() => { if (!queued) queued = requestAnimationFrame(build); });
    ro.observe(el);
    return () => { gone = true; ro.disconnect(); cancelAnimationFrame(queued); };
  }, []);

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

