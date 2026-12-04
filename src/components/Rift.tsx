import { useEffect, useRef } from "react";
import "./Rift.css";

// A paper tear between two bands. Put it first inside a band (position: relative). The band and the
// band above it go in a .rift-pin__stage, inside a .rift-pin with a .rift-pin__hold after the stage
// (see Rift.css). It covers the band in the colour of the band above, so at first the band above
// seems to carry on. As soon as that is in view, a rip runs across it from left to right just below
// the band above, the paper's pale fibrous core showing along both torn lips and the top sheet's
// shadow falling into the gap. Then the page is pulled apart: the top half slides up and tucks
// under the band above, the bottom half slides down off the screen, their torn edges keeping their
// shape, until the band underneath is all showing. Both bands hold still on screen for a stretch of
// scrolling while this plays, then the page scrolls on. Scrolling back up plays it in reverse.
//
// Drawn with smooth paths into a canvas at the screen's own resolution, only when the scroll moves.
// The canvas is a screen tall at most and slides down the band to stay on screen, so its bottom
// edge is never in view.

type Props = {
  /** The colour of the band above, which the cover is painted in. */
  color: string;
};

const hash = (x: number, seed: number) => {
  let h = (x * 374761393 + seed * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Smooth 1D value noise, 0 to 1. */
const noise = (x: number, seed: number) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
};
const toRgb = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgb = (c: number[], k = 1, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")},${a})`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

// The scroll, 0 to 1, is spent like this: the rip crosses the screen by TEAR; from PULL the halves
// are pulled apart, the right side up to LAG later than the left, each part taking PULL_FOR.
const TEAR = 0.32, PULL = 0.26, LAG = 0.08, PULL_FOR = 0.66;
// Points along the rip, in CSS pixels apart.
const STEP = 3;

export function Rift({ color }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const band = canvas?.parentElement;
    if (!canvas || !band || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const stage = band.parentElement;
    const pin = stage?.parentElement?.classList.contains("rift-pin") ? stage.parentElement : null;
    const hold = pin?.querySelector<HTMLElement>(":scope > .rift-pin__hold") ?? null;
    pin?.setAttribute("data-live", "");

    const paper = toRgb(color);
    // W, H: the width, and the height of the band's part of the screen while the bands hold, which
    // the tear is laid out in. span: the canvas's height, a screen at most.
    let W = 0, H = 0, n = 0, span = 0, bandH = 0, dpr = 1;
    let X = new Float32Array(0), rip = X, coreT = X, coreB = X, T = X, B = X;
    let fibres: { i: number; len: number; lean: number; up: boolean }[] = [];
    let gapMax = 14, lift = 0, drop = 0;
    // The height of the stage above the band; where the band's top is when the bands hold; where
    // the rip runs.
    let above = 0, pinTop = 0, ripAt = 0;
    let lastT = -1, lastOff = -1, queued = 0, visible = true;

    const layout = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const vh = window.innerHeight;
      W = band.clientWidth;
      bandH = band.clientHeight;
      // The bands hold with the band above still showing, this band's top at most 45% of the way
      // down the screen, so the tear plays just under the band above.
      above = stage ? band.getBoundingClientRect().top - stage.getBoundingClientRect().top : 0;
      pinTop = Math.min(above, vh * 0.45);
      pin?.style.setProperty("--pin-top", `${Math.round(pinTop - above)}px`);
      H = Math.min(bandH, vh - pinTop + 4);
      span = Math.min(bandH, Math.ceil(vh) + 4);
      n = Math.ceil(W / STEP) + 2;
      X = new Float32Array(n); rip = new Float32Array(n);
      coreT = new Float32Array(n); coreB = new Float32Array(n);
      T = new Float32Array(n); B = new Float32Array(n);
      // Smaller tears on small screens.
      const k = Math.min(1, Math.max(0.55, W / 1200));
      gapMax = Math.min(30, Math.max(12, H * 0.035));
      ripAt = H * 0.32;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(span * dpr);
      canvas.style.width = `${W}px`; canvas.style.height = `${span}px`;
      // The rip: a third of the way down the band's part of the screen, on a gentle slope with slow
      // waves, torn ragged on top of that at several scales. The torn core is wide and uneven on
      // the top lip, a thin sliver on the bottom one, as when real paper tears.
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) {
        const x = (X[i] = i * STEP), u = x / W;
        const even = ripAt + (u - 0.5) * H * 0.1 + H * 0.04 * Math.sin(u * Math.PI * 1.4 + 2.1) + 8 * k * Math.sin(x * 0.009 + 0.7);
        rip[i] = even + k * (14 * (noise(x / 70, 1) - 0.5) + 7 * (noise(x / 18, 2) - 0.5) + 2.2 * (hash(i, 3) - 0.5));
        coreT[i] = k * (2 + 8 * noise(x / 26, 4) ** 1.6 + 1.5 * hash(i, 5));
        coreB[i] = k * (0.8 + 2.4 * noise(x / 20, 6) + 0.6 * hash(i, 7));
        lo = Math.min(lo, rip[i]); hi = Math.max(hi, rip[i]);
      }
      // How far each half travels: the top one until all of its edge is above the band's top, the
      // bottom one until all of its edge is below the screen.
      lift = hi + 16;
      drop = H - lo + 16;
      fibres = [];
      for (let i = 0; i < n; i += 2) {
        if (hash(i, 8) > 0.42) continue;
        fibres.push({ i, len: (2 + 7 * hash(i, 9)) * k, lean: (hash(i, 10) - 0.5) * 6, up: hash(i, 11) > 0.72 });
      }
      lastT = -1; lastOff = -1;
    };

    // A band between two curves, each given per point as an offset from the curve `at`.
    const strip = (at: Float32Array, from: number, to: number, a: number, b: number, scale: Float32Array | null, fill: string) => {
      if (to <= from) return;
      ctx.beginPath();
      for (let i = from; i < to; i++) ctx.lineTo(X[i], at[i] + a * (scale ? scale[i] : 1));
      for (let i = to - 1; i >= from; i--) ctx.lineTo(X[i], at[i] + b * (scale ? scale[i] : 1));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    // A soft shadow beside a curve: stacked bands, darkest nearest it (below it for a positive
    // depth, above it for a negative one).
    const shadow = (at: Float32Array, to: number, offset: number, depth: number, strength: number) => {
      const layers = 12;
      for (let l = 0; l < layers; l++) {
        strip(at, 0, to, offset + (depth * l) / layers, offset + (depth * (l + 1)) / layers, null, `rgba(0,0,0,${(strength * 0.5 * (1 - l / layers) ** 1.6).toFixed(3)})`);
      }
    };

    const draw = (t: number, off: number) => {
      // Band coordinates; the canvas shows from `off` to `off + span`.
      ctx.setTransform(dpr, 0, 0, dpr, 0, -off * dpr);
      const bottom0 = off + span + 2;
      ctx.clearRect(0, off, W, span);
      const front = smooth(clamp01(t / TEAR)) * (W + 60);
      let torn = 0, sumT = 0; // how many points, from the left, are torn
      for (let i = 0; i < n; i++) {
        const x = X[i], behind = front - x;
        if (behind <= 0) { T[i] = rip[i] + 1; B[i] = rip[i] - 1; continue; } // still whole: overlap
        torn = i + 1;
        const open = smooth(clamp01(behind / (W * 0.28))) * gapMax;
        const q = smooth(clamp01((t - PULL - (x / W) * LAG) / PULL_FOR));
        T[i] = rip[i] - open * 0.42 - q * lift;
        B[i] = rip[i] + open * 0.58 + q * drop;
        sumT += T[i];
      }

      // Bottom sheet, from its edge to the bottom of the canvas.
      ctx.beginPath();
      ctx.moveTo(-2, bottom0);
      for (let i = 0; i < n; i++) ctx.lineTo(X[i], Math.min(bottom0, B[i]));
      ctx.lineTo(W + 2, bottom0);
      ctx.closePath();
      ctx.fillStyle = rgb(paper);
      ctx.fill();
      // A faint shadow it throws up onto what is uncovered, and its torn core: a thin pale sliver.
      shadow(B, torn, 1, -5, 0.14);
      strip(B, 0, torn, 0, 1, coreB, rgb(paper, 1.42));

      // Everything of the top half stops at the band's top: it slides under the band above.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-2, 0, W + 4, bottom0);
      ctx.clip();
      // Its shadow, cast down across the gap, fading as its edge nears the band above.
      const near = torn ? clamp01(sumT / torn / 40) : 1;
      shadow(T, torn, -1, Math.max(6, gapMax * 0.5), 0.42 * near);
      // The top sheet, from the band's top down to its edge.
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      for (let i = 0; i < n; i++) ctx.lineTo(X[i], Math.max(0, T[i]));
      ctx.lineTo(W + 2, 0);
      ctx.closePath();
      ctx.fillStyle = rgb(paper);
      ctx.fill();
      // Its torn core: wide, uneven and nearly white, with a faint darker line where the paper's
      // face layer broke off.
      strip(T, 0, torn, -1, 0, coreT, rgb(paper, 1.47));
      strip(T, 0, torn, -1.08, -0.9, coreT, rgb(paper, 1.18, 0.7));
      ctx.restore();

      // Loose fibres across the gap while it is narrow; they snap as the halves are pulled apart.
      ctx.lineWidth = 0.8;
      ctx.lineCap = "round";
      ctx.strokeStyle = rgb(paper, 1.5, 0.85);
      ctx.beginPath();
      for (const f of fibres) {
        if (f.i >= torn) continue;
        const gap = B[f.i] - T[f.i];
        if (gap < 2 || gap > gapMax * 2.5 || T[f.i] < 0) continue;
        const len = Math.min(f.len, gap * 0.8);
        if (f.up) { ctx.moveTo(X[f.i], B[f.i]); ctx.lineTo(X[f.i] + f.lean * 0.5, B[f.i] - len * 0.6); }
        else { ctx.moveTo(X[f.i], T[f.i]); ctx.lineTo(X[f.i] + f.lean, T[f.i] + len); }
      }
      ctx.stroke();
    };

    const update = () => {
      queued = 0;
      const vh = window.innerHeight;
      // Where the band's top would be with no hold: it keeps going up through the hold.
      const top = pin ? pin.getBoundingClientRect().top + above : band.getBoundingClientRect().top;
      // It starts as soon as the rip's line is on screen, and finishes as the hold runs out, when
      // the bands start to scroll on again.
      const from = Math.max(pinTop + 1, vh * 0.9 - ripAt), to = pinTop - (hold?.offsetHeight ?? 0);
      const t = clamp01((from - top) / (from - to));
      const q = Math.round(t * 1000) / 1000;
      // Keep the canvas on screen: once the band's top has gone above the screen, slide it down.
      const off = Math.max(0, Math.min(bandH - span, Math.floor(-band.getBoundingClientRect().top)));
      if (q === lastT && (q >= 1 || off === lastOff)) return;
      lastT = q;
      if (q >= 1) { canvas.setAttribute("data-done", ""); return; }
      canvas.removeAttribute("data-done");
      if (off !== lastOff) { lastOff = off; canvas.style.transform = off ? `translateY(${off}px)` : ""; }
      draw(q, off);
    };
    const onScroll = () => { if (visible && !queued) queued = requestAnimationFrame(update); };
    const onResize = () => { layout(); onScroll(); };

    layout(); update();
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) onScroll(); }, { rootMargin: "200px 0px" });
    io.observe(band);
    // The stage too: the band above changing height moves where this band sits in it.
    const ro = new ResizeObserver(onResize);
    ro.observe(band);
    if (stage) ro.observe(stage);
    let live = true;
    document.fonts?.ready.then(() => { if (live) onResize(); });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      live = false;
      io.disconnect(); ro.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(queued);
      pin?.removeAttribute("data-live");
    };
  }, [color]);

  return <canvas ref={ref} className="rift" aria-hidden="true" />;
}
