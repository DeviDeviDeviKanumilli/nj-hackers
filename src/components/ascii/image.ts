import { useEffect, type RefObject } from "react";

// Loading and sampling artwork, for the ASCII pieces drawn from an image (the footer logo and
// the coin). Kept apart from ascii.ts so only their lazy chunks load it.

const images = new Map<string, Promise<HTMLImageElement>>();

/** Load an image once per URL. An SVG gets an explicit size first: Firefox won't draw one onto a
 *  canvas without it. */
export function loadImage(url: string): Promise<HTMLImageElement> {
  let loading = images.get(url);
  if (!loading) {
    const source = url.endsWith(".svg")
      ? fetch(url)
        .then((response) => { if (!response.ok) throw new Error(`${url}: ${response.status}`); return response.text(); })
        .then((svg) => {
          const [, , w, h] = (svg.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 100").split(/[\s,]+/).map(Number);
          const sized = /<svg[^>]*\swidth=/.test(svg) ? svg : svg.replace("<svg ", `<svg width="${w}" height="${h}" `);
          return URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
        })
      : Promise.resolve(url);
    loading = source.then(async (src) => {
      const img = new Image();
      img.src = src;
      try { await img.decode(); } finally { if (src.startsWith("blob:")) URL.revokeObjectURL(src); }
      return img;
    });
    loading.catch(() => images.delete(url));
    images.set(url, loading);
  }
  return loading;
}

export type Samples = {
  /** How much of each cell the image covers, 0..1. */
  alpha: Float32Array;
  /** The cell's average colour over its opaque parts, 0..1 per channel, and its luminance. */
  red: Float32Array;
  green: Float32Array;
  blue: Float32Array;
  luma: Float32Array;
};

/** Average an image over cols x rows cells, each from sx x sy samples (3 x 5 is about a cell's
 *  0.6 : 1 shape). The image is stretched to the grid. */
export function sampleImage(img: CanvasImageSource, cols: number, rows: number, sx = 3, sy = 5): Samples {
  const n = cols * rows;
  const out: Samples = { alpha: new Float32Array(n), red: new Float32Array(n), green: new Float32Array(n), blue: new Float32Array(n), luma: new Float32Array(n) };
  const canvas = document.createElement("canvas");
  canvas.width = cols * sx;
  canvas.height = rows * sy;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return out;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let a = 0, r = 0, g = 0, b = 0;
      for (let y = 0; y < sy; y++) {
        for (let x = 0; x < sx; x++) {
          const p = ((row * sy + y) * canvas.width + col * sx + x) * 4, w = data[p + 3] / 255;
          a += w; r += data[p] * w; g += data[p + 1] * w; b += data[p + 2] * w;
        }
      }
      const i = row * cols + col, k = a > 0 ? 1 / (a * 255) : 0;
      out.alpha[i] = a / (sx * sy);
      out.red[i] = r * k; out.green[i] = g * k; out.blue[i] = b * k;
      out.luma[i] = 0.2126 * out.red[i] + 0.7152 * out.green[i] + 0.0722 * out.blue[i];
    }
  }
  return out;
}

/**
 * Once `urls` have loaded (and the mono face), calls `build(images, cols, rows)` with a grid that
 * fills `host` in cells of its font size (0.6em x 1em), and again whenever that grid size changes.
 * Marks the host `data-ready` after the first build. `build` should be stable.
 */
export function useImageGrid(host: RefObject<HTMLElement | null>, urls: readonly string[], build: (images: HTMLImageElement[], cols: number, rows: number) => void) {
  const key = urls.join(" ");
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let loaded: HTMLImageElement[] | undefined, queued = 0, gone = false, size = "";
    const run = () => {
      queued = 0;
      if (!loaded || gone) return;
      const font = parseFloat(getComputedStyle(el).fontSize) || 10;
      const cols = Math.max(8, Math.floor(el.clientWidth / (font * 0.6)));
      const rows = Math.max(4, Math.round(el.clientHeight / font));
      if (`${cols}x${rows}` === size) return;
      size = `${cols}x${rows}`;
      build(loaded, cols, rows);
      el.dataset.ready = "";
    };
    Promise.all([Promise.all(key.split(" ").map(loadImage)), document.fonts?.load('400 10px "IBM Plex Mono"')])
      .then(([imgs]) => { loaded = imgs; run(); })
      .catch(() => { /* keep the still */ });
    const ro = new ResizeObserver(() => { if (!queued) queued = requestAnimationFrame(run); });
    ro.observe(el);
    return () => { gone = true; ro.disconnect(); cancelAnimationFrame(queued); };
  }, [host, key, build]);
}
