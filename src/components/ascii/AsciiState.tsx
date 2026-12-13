import { useMemo, useRef } from "react";
import { HERO_NJ_COUNTIES, HERO_NJ_VIEWBOX } from "../../sections/Hero/hero-map";
import { AsciiGrid, RAMP, SPACE, cellDistance, cellNoise, useAsciiLoop, type AsciiInput } from "./ascii";
import "./ascii.css";

// New Jersey in ASCII, for the dark band that closes the inner pages: the coast traced in
// slashes and bars, the 21 counties in dotted lines, rasterised from the same Census county
// boundaries as the hero (faint, or brighter with drawCounties). A tide of characters washes up the state from Cape May to High Point every few
// seconds; the pointer lights the cells under it in pink, and a tap sends a ring out across it.
// Only plain arithmetic builds the map, so the prerendered still matches the browser exactly.

const [, , VIEW_W, VIEW_H] = HERO_NJ_VIEWBOX.split(" ").map(Number);
// One blank cell of margin all round. A cell is 0.6em wide and 1em tall, so 37 x 42 cells
// inside keeps the state's proportions.
const COLS = 39;
const ROWS = 44;
const CELL_W = VIEW_W / (COLS - 2);
const CELL_H = VIEW_H / (ROWS - 2);

const FAINT = 0, MID = 1, BRIGHT = 2, PINK = 3;
const LAYERS = 4;
const COAST = 0, LINE = 1, LAND = 2;
const TIDE_PERIOD = 7.5;
const DOT = 46; // county borders are dotted, the way maps draw them

type Polygon = { points: number[]; minX: number; minY: number; maxX: number; maxY: number };

function toPolygon(d: string): Polygon {
  const points = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < points.length; i += 2) {
    minX = Math.min(minX, points[i]); maxX = Math.max(maxX, points[i]);
    minY = Math.min(minY, points[i + 1]); maxY = Math.max(maxY, points[i + 1]);
  }
  return { points, minX, minY, maxX, maxY };
}

function contains({ points, minX, minY, maxX, maxY }: Polygon, x: number, y: number) {
  if (x < minX || x > maxX || y < minY || y > maxY) return false;
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const xi = points[i], yi = points[i + 1], xj = points[j], yj = points[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// The line character for a boundary, from which way the region lies (a Sobel gradient of a
// 0/1 mask). A cell is 0.6 as wide as it is tall, so x is scaled up to compare like with like.
function lineChar(mask: (col: number, row: number) => number, col: number, row: number): number {
  const m = (dc: number, dr: number) => mask(col + dc, row + dr);
  const gx = (m(1, -1) + 2 * m(1, 0) + m(1, 1) - m(-1, -1) - 2 * m(-1, 0) - m(-1, 1)) / 0.6;
  const gy = m(-1, 1) + 2 * m(0, 1) + m(1, 1) - m(-1, -1) - 2 * m(0, -1) - m(1, -1);
  const ax = Math.abs(gx), ay = Math.abs(gy);
  if (ax === 0 && ay === 0) return 43; // +
  if (ay <= 0.414 * ax) return 124; // | : the region is to the left or right
  if (ax <= 0.414 * ay) return gy < 0 ? 95 : 45; // _ under land above it, - over land below it
  return gx * gy > 0 ? 47 : 92; // / or \
}

// The map, built once: for every cell of land, its kind, line character, county shade and dither.
const MAP = (() => {
  const counties = HERO_NJ_COUNTIES.map((county) => ({ polygon: toPolygon(county.d), tone: county.tone }));
  const owner = new Int8Array(COLS * ROWS).fill(-1);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = (col - 0.5) * CELL_W, y = (row - 0.5) * CELL_H;
      const k = counties.findIndex((c) => contains(c.polygon, x, y));
      owner[row * COLS + col] = k;
    }
  }
  const at = (col: number, row: number) => (col < 0 || row < 0 || col >= COLS || row >= ROWS ? -1 : owner[row * COLS + col]);
  const cells: { col: number; row: number; kind: number; code: number; tone: number; noise: number }[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const k = at(col, row);
      if (k < 0) continue;
      const coast = at(col - 1, row) < 0 || at(col + 1, row) < 0 || at(col, row - 1) < 0 || at(col, row + 1) < 0;
      const right = at(col + 1, row), below = at(col, row + 1);
      const border = !coast && ((right >= 0 && right !== k) || (below >= 0 && below !== k));
      const kind = coast ? COAST : border ? LINE : LAND;
      const code = coast
        ? lineChar((c, r) => (at(c, r) >= 0 ? 1 : 0), col, row)
        : border ? DOT : SPACE;
      cells.push({ col, row, kind, code, tone: counties[k].tone, noise: cellNoise(col, row) });
    }
  }
  return cells;
})();

const RAMP_CODES = Array.from(RAMP, (ch) => ch.charCodeAt(0));

// The still: the coast and the county lines, nothing moving. It's the prerendered HTML, and all
// that visitors who prefer reduced motion see. `lines` is the layer the county lines are drawn in.
function still(lines: number) {
  const grid = new AsciiGrid(COLS, ROWS, LAYERS);
  for (const cell of MAP) if (cell.kind !== LAND) grid.set(cell.kind === COAST ? BRIGHT : lines, cell.col, cell.row, cell.code);
  return grid.texts();
}
const STILLS = [still(FAINT), still(MID)];

function draw(grid: AsciiGrid, lines: number, t: number, { x, y, near, taps, width, height }: AsciiInput) {
  grid.clear();
  const reach = Math.min(88, Math.max(46, height * 0.16));
  // Where the tide's front is, from just below Cape May (0) to past High Point (1).
  const front = ((t / TIDE_PERIOD) % 1) * 1.5 - 0.2;
  for (const cell of MAP) {
    const { col, row, kind, tone, noise } = cell;
    const glow = near ? 1 - cellDistance(col, row, COLS, ROWS, x, y, width, height) / reach : 0;
    let ring = 0;
    for (const tap of taps) {
      const age = t - tap.t;
      if (age < 0 || age > 1.5) continue;
      const off = Math.abs(cellDistance(col, row, COLS, ROWS, tap.x, tap.y, width, height) - age * 300);
      if (off < 22) ring = Math.max(ring, (1 - off / 22) * (1 - age / 1.5));
    }
    // The front isn't a straight line: it rolls, like the edge of a wave coming up a beach.
    const edge = front + 0.022 * Math.sin(col * 0.55 - t * 1.7) + 0.014 * Math.sin(col * 1.3 + t * 2.3);
    const behind = edge - (1 - (row + 0.5) / ROWS);
    const tide = behind < 0 ? Math.exp(-((behind / 0.035) ** 2)) : 0.8 * Math.exp(-behind / 0.06) + 0.2 * Math.exp(-behind / 0.16);
    const energy = Math.max(tide * (0.74 + 0.06 * tone), ring);
    const level = Math.min(8, Math.floor(energy * 8 + noise));

    if (kind === COAST || glow > 0.12) {
      grid.set(glow > 0.12 ? PINK : BRIGHT, col, row, kind === LAND ? RAMP_CODES[Math.min(9, Math.max(1, Math.floor(glow * 10 + noise * 0.8)))] : cell.code);
      continue;
    }
    // Under the water the county lines go too; once it has passed, they're back.
    if (level > 0 && (kind === LAND || level > 2)) grid.set(level <= 3 ? FAINT : level <= 6 ? MID : BRIGHT, col, row, RAMP_CODES[level]);
    else if (kind === LINE) grid.set(lines, col, row, cell.code);
  }
}

export function AsciiState({ className = "", drawCounties = false }: { className?: string; drawCounties?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const pres = useRef<(HTMLPreElement | null)[]>([]);
  const lines = drawCounties ? MID : FAINT;
  const frame = useMemo(() => {
    const grid = new AsciiGrid(COLS, ROWS, LAYERS);
    return (t: number, input: AsciiInput) => { draw(grid, lines, t, input); grid.paint(pres.current); };
  }, [lines]);
  useAsciiLoop(host, frame, 24);
  return (
    <div ref={host} className={`ascii ascii-state ${className}`} aria-hidden="true">
      {STILLS[drawCounties ? 1 : 0].map((text, i) => <pre key={i} ref={(el) => { pres.current[i] = el; }} className={`ascii__layer ascii-state__l${i}`}>{text}</pre>)}
    </div>
  );
}
