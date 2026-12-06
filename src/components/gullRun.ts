// Gull Run: the little game in the hero's arcade cabinet. A seagull runs down the boardwalk,
// hopping trash cans and coolers and grabbing fries. One button: jump (press again in the air
// for a second, smaller jump).
//
// It draws at 192x144 and the page scales it up with crisp pixels. It only animates while it's
// on screen and the tab is in front. With reduced motion, the title screen holds still and the
// game moves only once someone presses start.

const W = 192;
const H = 144;
const GROUND = 104; // y of the boardwalk's surface
const GULL_X = 34;

const PALETTE: Record<string, string> = {
  w: "#ffffff", g: "#9aa7b5", k: "#0b2545", o: "#ff8a1f", y: "#ffd23f", r: "#e8384f",
  n: "#2f6b4f", m: "#3f8f66", b: "#2e7bc4", s: "#d9dde3",
};

// Pixel sprites: one character per pixel, "." is see-through.
const BODY_UP = ["......gg......", ".....ggg......", "....gggw..www.", "..wwwwwwwwwkw.", ".wwwwwwwwwwwoo", "gwwwwwwwwwww..", "..wwwwwwww...."];
const BODY_DOWN = ["..............", "..............", "..........www.", "..wwwwwwwwwkw.", ".wwwgggggwwwoo", "gwwwwggggwww..", "..wwwwggww...."];
const LEGS_STAND = ["....o...o.....", "....o...o.....", "...oo..oo....."];
const LEGS_STEP = ["....o..o......", "...o....o.....", "..oo....oo...."];
const LEGS_TUCK = ["....ooo.......", "..............", ".............."];
const TRASH = ["...nnnn...", ".nnnnnnnn.", "nnnnnnnnnn", ".mmmmmmmm.", ...Array(9).fill(".mnmnmnmn."), ".nnnnnnnn."];
const COOLER = [".bbbbbbbbbbbbbb.", "bbbbbbbbbbbbbbbb", "ssssssssssssssss", "ssssssssssssssss", "rrrrrrrrrrrrrrrr", "ssssssssssssssss", "ssssssssssssssss", "ssssssssssssssss", ".kk..........kk."];
const FRIES = ["y..y..y.", "y.yy.yy.", "yyyyyyyy", "yyyyyyyy", "rrrrrrrr", "rrwwwwrr", ".rrrrrr.", ".rrrrrr.", "..rrrr.."];

/** The gull standing still, for the page to reuse as a portrait. */
export const GULL_PORTRAIT = [...BODY_UP, ...LEGS_STAND];
export const GULL_PALETTE = PALETTE;

type Sprite = HTMLCanvasElement;
function sprite(rows: string[]): Sprite {
  const c = document.createElement("canvas");
  c.width = rows[0].length;
  c.height = rows.length;
  const x = c.getContext("2d")!;
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === ".") return;
    x.fillStyle = PALETTE[ch];
    x.fillRect(i, j, 1, 1);
  }));
  return c;
}

type Thing = { kind: "trash" | "cooler" | "fries"; x: number; y: number; w: number; h: number; done?: boolean };

export type GullRun = { press: () => void; destroy: () => void };

export function gullRun(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }): GullRun {
  const ctx = canvas.getContext("2d")!;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const gull = {
    upStand: sprite([...BODY_UP, ...LEGS_STAND]),
    downStand: sprite([...BODY_DOWN, ...LEGS_STAND]),
    downStep: sprite([...BODY_DOWN, ...LEGS_STEP]),
    upTuck: sprite([...BODY_UP, ...LEGS_TUCK]),
    downTuck: sprite([...BODY_DOWN, ...LEGS_TUCK]),
  };
  const art = { trash: sprite(TRASH), cooler: sprite(COOLER), fries: sprite(FRIES) };

  const sky = ctx.createLinearGradient(0, 0, 0, 80);
  sky.addColorStop(0, "#8fd0ff");
  sky.addColorStop(1, "#ffe3c4");

  let best = 0;
  try { best = Number(localStorage.getItem("jerseyjams.gullrun.best")) || 0; } catch { /* storage blocked */ }

  let state: "title" | "play" | "over" = "title";
  let y = GROUND - 10;
  let vy = 0;
  let airJumps = 1;
  let speed = 40;
  let dist = 0;
  let clock = 0;
  let score = 0;
  let things: Thing[] = [];
  let nextObstacle = 0;
  let nextFries = 0;
  let overAt = 0;

  const reset = () => {
    y = GROUND - 10; vy = 0; airJumps = 1; speed = 72; score = 0; things = [];
    nextObstacle = 1.1; nextFries = 0.8; clock = 0;
  };

  const press = () => {
    if (state === "play") {
      const grounded = y >= GROUND - 10;
      if (grounded) vy = -170;
      else if (airJumps > 0) { vy = -140; airJumps--; }
    } else if (state === "title" || performance.now() - overAt > 450) {
      reset();
      state = "play";
      press();
    }
    wake();
  };

  const rand = (a: number, b: number) => a + Math.random() * (b - a);

  const step = (dt: number) => {
    clock += dt;
    dist += speed * dt;
    if (state !== "play") return;
    speed = Math.min(165, speed + 3 * dt);

    vy += 520 * dt;
    y += vy * dt;
    if (y >= GROUND - 10) { y = GROUND - 10; vy = 0; airJumps = 1; }

    nextObstacle -= dt;
    if (nextObstacle <= 0) {
      const cooler = Math.random() < 0.35;
      const s = cooler ? art.cooler : art.trash;
      things.push({ kind: cooler ? "cooler" : "trash", x: W + 4, y: GROUND - s.height, w: s.width, h: s.height });
      nextObstacle = rand(0.95, 1.9);
    }
    nextFries -= dt;
    if (nextFries <= 0) {
      things.push({ kind: "fries", x: W + 4, y: Math.round(rand(GROUND - 46, GROUND - 26)), w: 8, h: 9 });
      nextFries = rand(1.3, 2.6);
    }

    // The gull's box leaves out its beak and wingtips, so near misses stay misses.
    const gx0 = GULL_X + 2, gx1 = GULL_X + 12, gy0 = y + 2, gy1 = y + 10;
    for (const t of things) {
      t.x -= speed * dt;
      const hit = gx1 > t.x + 1 && gx0 < t.x + t.w - 1 && gy1 > t.y + 1 && gy0 < t.y + t.h;
      if (t.kind === "fries") {
        if (hit && !t.done) { t.done = true; score += 5; }
      } else if (hit) {
        state = "over";
        overAt = performance.now();
        if (score > best) {
          best = score;
          try { localStorage.setItem("jerseyjams.gullrun.best", String(best)); } catch { /* storage blocked */ }
        }
      } else if (!t.done && t.x + t.w < gx0) {
        t.done = true;
        score += 1;
      }
    }
    things = things.filter((t) => t.x > -24 && !(t.kind === "fries" && t.done));
  };

  const text = (s: string, x: number, ty: number, size: number, color: string, align: CanvasTextAlign = "left") => {
    ctx.font = `${size}px "Jersey 10", system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.fillStyle = "#0b2545";
    ctx.fillText(s, x + 1, ty + 1);
    ctx.fillStyle = color;
    ctx.fillText(s, x, ty);
  };

  const draw = () => {
    // Sky, sun, and a Ferris wheel far down the beach.
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 80);
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(150, 30, 11, 0, Math.PI * 2); ctx.fill();
    const wx = W + 40 - ((dist * 0.12) % (W + 80));
    const turn = clock * 0.6;
    ctx.strokeStyle = "#f28fa8";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(wx, 54, 20, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = turn + (i * Math.PI) / 4;
      ctx.beginPath(); ctx.moveTo(wx, 54); ctx.lineTo(wx + Math.cos(a) * 20, 54 + Math.sin(a) * 20); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(wx - 12, 80); ctx.lineTo(wx, 54); ctx.lineTo(wx + 12, 80); ctx.stroke();

    // The ocean, with glints drifting past.
    ctx.fillStyle = "#2e7bc4";
    ctx.fillRect(0, 78, W, GROUND - 78);
    ctx.fillStyle = "#8fd0ff";
    for (let i = 0; i < 7; i++) {
      const gx = ((i * 37 - dist * 0.3) % (W + 20) + W + 20) % (W + 20) - 10;
      ctx.fillRect(Math.round(gx), 82 + ((i * 5) % 9), 6, 1);
    }

    // The railing and the boardwalk.
    const post = Math.round(dist) % 16;
    ctx.fillStyle = "#7a4a22";
    ctx.fillRect(0, 92, W, 2);
    for (let x = -post; x < W; x += 16) ctx.fillRect(x, 92, 2, 12);
    ctx.fillStyle = "#c98a4b";
    ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = "#9a6533";
    const seam = Math.round(dist) % 12;
    for (let x = -seam; x < W; x += 12) ctx.fillRect(x, GROUND, 1, H - GROUND);
    ctx.fillStyle = "#b47a3e";
    ctx.fillRect(0, GROUND, W, 2);

    for (const t of things) ctx.drawImage(art[t.kind], Math.round(t.x), Math.round(t.y));

    // The gull: walking on the boards, flapping in the air.
    const flap = Math.floor(clock * 10) % 2 === 0;
    const grounded = y >= GROUND - 10;
    const g = state === "over" ? gull.upStand
      : grounded ? (state === "title" && opts.reducedMotion ? gull.downStand : flap ? gull.downStand : gull.downStep)
      : flap ? gull.upTuck : gull.downTuck;
    ctx.drawImage(g, GULL_X, Math.round(y));

    if (state === "play" || state === "over") {
      text(`SCORE ${score}`, 6, 12, 8, "#ffffff");
      text(`BEST ${best}`, W - 6, 12, 8, "#ffffff", "right");
    }
    if (state === "title") {
      text("GULL RUN", W / 2, 46, 20, "#ff4f8b", "center");
      const blink = opts.reducedMotion || Math.floor(clock * 2) % 2 === 0;
      if (blink) text("PRESS START", W / 2, 64, 9, "#ffffff", "center");
      if (best) text(`BEST ${best}`, W / 2, 128, 8, "#ffffff", "center");
    }
    if (state === "over") {
      text("GAME OVER", W / 2, 48, 18, "#ff4f8b", "center");
      text("PRESS START", W / 2, 64, 9, "#ffffff", "center");
    }
  };

  // The loop runs while the cabinet is on screen and the tab is in front, and stops on game over
  // (and on the title screen, for reduced motion).
  let raf = 0;
  let last = 0;
  let onScreen = true;
  const loop = (now: number) => {
    raf = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    step(dt);
    draw();
    const moving = state === "play" || (state === "title" && !opts.reducedMotion);
    if (moving && onScreen && !document.hidden) raf = requestAnimationFrame(loop);
  };
  function wake() {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) wake();
  });
  io.observe(canvas);
  const onVisibility = () => { if (!document.hidden) wake(); };
  document.addEventListener("visibilitychange", onVisibility);
  // Redraw once the arcade font arrives, so the title isn't stuck in a fallback face.
  document.fonts?.load('10px "Jersey 10"').then(() => { if (!raf) draw(); }).catch(() => {});
  draw();
  wake();

  return {
    press,
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
