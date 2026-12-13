import { useEffect, type RefObject } from "react";
import { saveData } from "../../lib/media";

// The shared engine behind the ASCII pieces (the state in the closing band, the CTF flag, the
// footer wordmark). Each piece is a few stacked <pre> layers of IBM Plex Mono, one colour per
// layer, so a cell can be dim, bright or pink without a span per character. A frame is just
// text: every layer is rebuilt as one string and written into its <pre> only when it changed.
// The loop runs only while the piece is on screen and the tab is visible, capped at a low frame
// rate, and never for visitors who prefer reduced motion or are saving data: they keep the still.

/** Light to heavy. Index 0 is a blank cell. */
export const RAMP = " .:-=+*#%@";
export const SPACE = 32;

/** A stable 0..1 value per cell, to dither ramps so they don't band (no flicker: it never changes). */
export const cellNoise = (col: number, row: number) => {
  let h = (col * 374761393 + row * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** A grid of cols x rows character cells, drawn into `count` stacked layers. */
export class AsciiGrid {
  readonly layers: Uint16Array[];
  private readonly written: string[];
  constructor(readonly cols: number, readonly rows: number, count: number) {
    // Each row ends in a newline, except the last.
    this.layers = Array.from({ length: count }, () => new Uint16Array(rows * (cols + 1) - 1));
    this.written = Array.from({ length: count }, () => "");
    this.clear();
  }

  clear() {
    for (const layer of this.layers) {
      layer.fill(SPACE);
      for (let row = 1; row < this.rows; row++) layer[row * (this.cols + 1) - 1] = 10;
    }
  }

  /** Put one character (a char code) in one layer. Cells left alone stay blank. */
  set(layer: number, col: number, row: number, code: number) {
    this.layers[layer][row * (this.cols + 1) + col] = code;
  }

  text(layer: number): string {
    const codes = this.layers[layer];
    let out = "";
    for (let i = 0; i < codes.length; i += 4096) out += String.fromCharCode.apply(null, codes.subarray(i, i + 4096) as unknown as number[]);
    return out;
  }

  /** Every layer as text, for the prerendered still. A layer with nothing in it is left empty
   *  (only the first, which sizes the piece, needs its full grid of spaces). */
  texts(): string[] {
    return this.layers.map((_, i) => {
      const text = this.text(i);
      return i === 0 || /\S/.test(text) ? text : "";
    });
  }

  /** Write each layer into its <pre>, skipping the ones that didn't change. */
  paint(pres: (HTMLElement | null)[]) {
    for (let i = 0; i < this.layers.length; i++) {
      const pre = pres[i];
      if (!pre) continue;
      const text = this.text(i);
      if (text === this.written[i]) continue;
      this.written[i] = text;
      pre.textContent = text;
    }
  }
}

export type AsciiTap = { x: number; y: number; t: number };
export type AsciiInput = {
  /** The pointer, as fractions of the piece's width and height (outside 0..1 when it's elsewhere). */
  x: number;
  y: number;
  /** False once the pointer has left the window, or a finger has lifted. */
  near: boolean;
  /** Taps and clicks on the piece in the last few seconds, oldest first, in the same units (t in seconds). */
  taps: readonly AsciiTap[];
  /** The piece's size in CSS pixels. */
  width: number;
  height: number;
};

/** True when a piece should keep its still: reduced motion, or saving data. */
export const keepStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches || saveData();

/**
 * Calls `frame(t, input)` about `fps` times a second while `host` is on screen and the tab is
 * visible (t in seconds). Nothing runs for visitors who keep the still. `frame` should be stable.
 */
export function useAsciiLoop(host: RefObject<HTMLElement | null>, frame: ((t: number, input: AsciiInput) => void) | null, fps = 24) {
  useEffect(() => {
    const el = host.current;
    if (!el || !frame || keepStill()) return;
    const taps: AsciiTap[] = [];
    const input: AsciiInput = { x: -9, y: -9, near: false, taps, width: 1, height: 1 };
    const step = 1000 / fps;
    let raf = 0, last = -1e9, visible = false, px = -1e5, py = -1e5;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < step - 4) return;
      last = now;
      // Read the box before writing any text, so this never forces a layout.
      const box = el.getBoundingClientRect();
      input.width = box.width || 1;
      input.height = box.height || 1;
      input.x = (px - box.left) / input.width;
      input.y = (py - box.top) / input.height;
      const t = now / 1000;
      while (taps.length && t - taps[0].t > 3) taps.shift();
      frame(t, input);
    };
    const run = () => {
      const on = visible && !document.hidden;
      if (on && !raf) raf = requestAnimationFrame(tick);
      else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { rootMargin: "60px 0px" });
    io.observe(el);

    const onMove = (e: PointerEvent) => { px = e.clientX; py = e.clientY; input.near = true; };
    const onLift = (e: PointerEvent) => { if (e.pointerType !== "mouse") input.near = false; };
    const onLeave = () => { input.near = false; };
    const onDown = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      taps.push({ x: (e.clientX - box.left) / (box.width || 1), y: (e.clientY - box.top) / (box.height || 1), t: performance.now() / 1000 });
      if (taps.length > 6) taps.shift();
      onMove(e);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onLift, { passive: true });
    window.addEventListener("pointercancel", onLift, { passive: true });
    window.addEventListener("blur", onLeave);
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", run);
    el.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onLift);
      window.removeEventListener("pointercancel", onLift);
      window.removeEventListener("blur", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", run);
      el.removeEventListener("pointerdown", onDown);
    };
  }, [host, frame, fps]);
}

/** Char codes of a string, for writing it into a grid. */
export const codes = (text: string) => Array.from(text, (ch) => ch.charCodeAt(0));

/** Distance in CSS pixels from a cell's centre to a point given as fractions of the piece. */
export function cellDistance(col: number, row: number, cols: number, rows: number, x: number, y: number, width: number, height: number) {
  return Math.hypot(((col + 0.5) / cols - x) * width, ((row + 0.5) / rows - y) * height);
}
