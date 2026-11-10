// The mascot art's own glitch (Get involved, FAQ), a corrupted video frame rather than a torn print: for a
// few frames the picture breaks into blocks. Some slide sideways along their row, some drop to
// coarse pixels, some flash solid pink or cyan in the shape of whatever they cover, and now and
// then the whole frame slips. The original picture is hidden while a canvas over it shows the
// broken frames, and it comes straight back afterwards.
//
// The host is any element holding the <img>; it is marked data-blocking while a burst runs.

const PINK = "#f2388f";
const CYAN = "#00b7eb";
const running = new WeakMap<HTMLElement, number>();

function canvasFor(host: HTMLElement) {
  let canvas = host.querySelector<HTMLCanvasElement>(":scope > canvas.block-glitch");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "block-glitch";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
  }
  return canvas;
}

export function blockBurst(host: HTMLElement, strength = 1, frames = 6) {
  // The frame on show, when the host steps through several (the mascot turning).
  const img = host.querySelector<HTMLImageElement>("img[data-on]") ?? host.querySelector("img");
  if (!img || !img.complete || !img.naturalWidth) return;
  window.clearTimeout(running.get(host));
  const canvas = canvasFor(host);
  const box = img.getBoundingClientRect();
  if (!box.width) return;
  // Draw at the picture's displayed size (capped), so the blocks stay chunky on every screen.
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) return;
  // A small copy of the picture, scaled back up without smoothing, gives the coarse pixels.
  const tiny = document.createElement("canvas");
  tiny.width = Math.max(8, Math.round(w / 14));
  tiny.height = Math.max(8, Math.round(h / 14));
  tiny.getContext("2d")?.drawImage(img, 0, 0, tiny.width, tiny.height);

  const rand = (min: number, max: number) => min + Math.random() * (max - min);
  const int = (min: number, max: number) => Math.floor(rand(min, max + 1));
  const block = Math.max(6, Math.round(w / rand(16, 24)));
  const cols = Math.ceil(w / block), rows = Math.ceil(h / block);

  const frame = () => {
    g.globalCompositeOperation = "source-over";
    g.imageSmoothingEnabled = true;
    g.clearRect(0, 0, w, h);
    // Now and then the whole frame slips a block sideways.
    const slip = Math.random() < 0.35 ? int(-1, 1) * block * 0.5 * strength : 0;
    g.drawImage(img, slip, 0, w, h);
    const count = Math.round(rand(7, 14) * Math.min(strength, 1.8));
    for (let i = 0; i < count; i++) {
      const bw = int(1, 6) * block, bh = int(1, 2) * block;
      const x = int(0, cols - 1) * block, y = int(0, rows - 1) * block;
      const kind = Math.random();
      if (kind < 0.42) {
        // Slide: the block's contents jump along the row; the hole it leaves stays empty.
        const dx = int(-4, 4) * block * strength || block;
        const piece = g.getImageData(x, y, bw, bh);
        g.clearRect(x, y, bw, bh);
        g.putImageData(piece, x + dx, y);
      } else if (kind < 0.72) {
        // Coarse pixels.
        g.imageSmoothingEnabled = false;
        g.clearRect(x, y, bw, bh);
        g.drawImage(tiny, (x / w) * tiny.width, (y / h) * tiny.height, (bw / w) * tiny.width, (bh / h) * tiny.height, x, y, bw, bh);
        g.imageSmoothingEnabled = true;
      } else {
        // A flash of pink or cyan, only where the picture has ink.
        g.save();
        g.beginPath();
        g.rect(x, y, bw, bh);
        g.clip();
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = Math.random() < 0.5 ? PINK : CYAN;
        g.globalAlpha = 0.88;
        g.fillRect(x, y, bw, bh);
        g.restore();
      }
    }
    // A thin band of the picture printed again, shifted, in one plate colour.
    if (Math.random() < 0.6) {
      const y = int(0, rows - 1) * block, bh = Math.max(2, Math.round(block / 3));
      g.save();
      g.beginPath();
      g.rect(0, y, w, bh);
      g.clip();
      g.globalCompositeOperation = "source-atop";
      g.drawImage(img, int(-2, 2) * block, 0, w, h);
      g.fillStyle = Math.random() < 0.5 ? CYAN : PINK;
      g.globalAlpha = 0.6;
      g.fillRect(0, y, w, bh);
      g.restore();
    }
  };

  let left = frames;
  const tick = () => {
    if (left-- <= 0) { delete host.dataset.blocking; g.clearRect(0, 0, w, h); return; }
    // A clean frame between broken ones reads as a signal dropping in and out.
    if (left > 0 && left < frames - 1 && Math.random() < 0.25) delete host.dataset.blocking;
    else { frame(); host.dataset.blocking = "1"; }
    running.set(host, window.setTimeout(tick, rand(55, 110)));
  };
  tick();
}

export function stopBlocks(host: HTMLElement) {
  window.clearTimeout(running.get(host));
  delete host.dataset.blocking;
}
