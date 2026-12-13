import { useCallback, useMemo, useRef } from "react";
import { AsciiGrid, RAMP, cellNoise, codes, useAsciiLoop, type AsciiInput } from "./ascii";
import { sampleImage, useImageGrid, type Samples } from "./image";
import "./ascii.css";

// An NJ Hackers coin in ASCII, spinning above "Come build with us.": the blackletter NJ
// monogram on one face and the state seal on the other, both sampled from the site's own art.
// As it turns, each face squeezes to its rim, a highlight slides across it, and edge-on it's a
// line of "|". Pointing at it spins it faster; a tap flips it. HomeBands loads this lazily; until
// then, and when saving data or without JavaScript, the monogram itself stands in. For reduced
// motion the coin is drawn once, a quarter turned, and holds still.

export const FRONT = "/art/mark-nj-gothic.svg";
const BACK = "/art/seal-512.webp";
const URLS = [FRONT, BACK];
const COLS = 44, ROWS = 26; // 44 cells of 0.6em is about 26em: round
const FACE_COLS = COLS * 2; // each face sampled twice as finely across, so it stays crisp squeezed
const BLUE = 0, MID = 1, BRIGHT = 2, PINK = 3;
const LAYERS = 4;
const RAMP_CODES = codes(RAMP);
const [BAR, LEFT, RIGHT, TOP, BOTTOM, BEAD, FIELD, FIELD_DIM] = codes("|()_-o:.");
const REST_ANGLE = 0.5;

// Whether a cell (in face coordinates, -1..1) lies on the bead ring: one cell thick all the way
// round, however squeezed the face is.
function onRing(u: number, y: number, squeeze: number) {
  const r = Math.hypot(u, y) || 1;
  const across = (Math.abs(u) / r) * (2 / (COLS * squeeze)) + (Math.abs(y) / r) * (2 / ROWS);
  return Math.abs(r - 0.84) < across * 0.5;
}

function drawCoin(grid: AsciiGrid, faces: Samples[], angle: number, shine: number) {
  grid.clear();
  const s = Math.cos(angle), squeeze = Math.abs(s), face = faces[s >= 0 ? 0 : 1];
  const light = 0.35 + 0.65 * squeeze;
  const glintAt = Math.sin(angle) * 1.1; // the highlight slides across as it turns
  for (let row = 0; row < ROWS; row++) {
    const y = ((row + 0.5) / ROWS) * 2 - 1;
    for (let col = 0; col < COLS; col++) {
      const x = ((col + 0.5) / COLS) * 2 - 1;
      // Edge-on, the coin is its rim.
      if (squeeze < 0.14 && Math.abs(x) < 0.06) {
        if (Math.abs(y) < 0.94) grid.set(MID, col, row, BAR);
        continue;
      }
      if (Math.abs(x) >= squeeze) continue;
      const u = x / squeeze;
      const i = row * FACE_COLS + Math.min(FACE_COLS - 1, Math.floor(((u + 1) / 2) * FACE_COLS));
      const cover = face.alpha[i];
      if (cover < 0.3) continue;
      const glint = Math.max(0, 1 - Math.abs(x - glintAt) / 0.14) * squeeze * (0.6 + shine);
      if (cover < 0.85) {
        // The rim: round at the sides, flat at the top and bottom.
        grid.set(glint > 0.5 ? BRIGHT : BLUE, col, row, Math.abs(u) > 0.6 ? (u < 0 ? LEFT : RIGHT) : y < 0 ? TOP : BOTTOM);
      } else if (face.luma[i] > 0.55) {
        // The white emblem.
        const level = Math.min(9, Math.floor(4.5 + light * 4.6 + cellNoise(col, row) * 0.5));
        grid.set(glint > 0.45 ? PINK : light > 0.6 ? BRIGHT : MID, col, row, RAMP_CODES[level]);
      } else if (onRing(u, y, squeeze)) {
        // A ring of beads inside the rim, like a struck coin's.
        grid.set(glint > 0.55 ? BRIGHT : BLUE, col, row, BEAD);
      } else {
        // The field: plain, a shade brighter as it turns to the light.
        if (light < 0.5 && glint < 0.3) continue;
        grid.set(glint > 0.55 ? BRIGHT : BLUE, col, row, light > 0.8 || glint > 0.3 ? FIELD : FIELD_DIM);
      }
    }
  }
}

export default function AsciiCoin({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const pres = useRef<(HTMLPreElement | null)[]>([]);
  const faces = useRef<Samples[] | null>(null);
  const grid = useMemo(() => new AsciiGrid(COLS, ROWS, LAYERS), []);

  // The grid is fixed; the hook just says when the art is ready.
  useImageGrid(host, URLS, useCallback((images: HTMLImageElement[]) => {
    faces.current = images.map((img) => sampleImage(img, FACE_COLS, ROWS, 2, 5));
    drawCoin(grid, faces.current, REST_ANGLE, 0);
    grid.paint(pres.current);
  }, [grid]));

  const frame = useMemo(() => {
    let angle = REST_ANGLE, speed = 0.9, last = -1, lastTap = 0;
    return (t: number, { x, y, near, taps, width, height }: AsciiInput) => {
      if (!faces.current) return;
      const dt = last < 0 ? 0 : Math.min(0.1, t - last);
      last = t;
      const over = near && Math.hypot((x - 0.5) * width, (y - 0.5) * height) < Math.max(width, height) * 0.75;
      const newest = taps.length ? taps[taps.length - 1].t : 0;
      if (newest > lastTap) { lastTap = newest; speed += 9; }
      speed += ((over ? 3.4 : 0.9) - speed) * Math.min(1, dt * 1.4);
      angle += speed * dt;
      drawCoin(grid, faces.current, angle, Math.min(1, (speed - 0.9) / 4));
      grid.paint(pres.current);
    };
  }, [grid]);
  useAsciiLoop(host, frame, 30);

  return (
    <div ref={host} className={`ascii ascii-coin ${className}`} aria-hidden="true">
      <img className="ascii-coin__still" src={FRONT} alt="" width={512} height={512} loading="lazy" decoding="async" />
      {Array.from({ length: LAYERS }, (_, i) => <pre key={i} ref={(el) => { pres.current[i] = el; }} className={`ascii__layer ascii-coin__l${i}`} />)}
    </div>
  );
}

