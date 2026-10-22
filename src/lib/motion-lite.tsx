// NJ Hackers perf: a small stand-in for "motion/react" (about 2 KB instead of about 40 KB, gzipped).
// Three vendored React Bits components use motion: ScrollVelocity (the marquee), CircularText
// (the closing ring) and DecryptedText (only as a plain <motion.span>). vite.config.ts points
// "motion/react" here, so those files stay exactly as vendored. This implements just what they
// use: motion values, springs, scroll position and velocity, transforms, a shared frame loop,
// and motion.div / motion.span that write transforms straight to the element without
// re-rendering. Types still come from the real package, so keep the behaviour aligned with it.
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

type Listener<T> = (value: T) => void;

/* ---------- Frame loop: one requestAnimationFrame shared by everything ---------- */

export type FrameData = { delta: number; timestamp: number };
type Process = (data: FrameData) => void;

const keep = new Set<Process>();
let once = new Set<Process>();
let rafId = 0;
let last = 0;

function tick(timestamp: number) {
  rafId = 0;
  const delta = last ? timestamp - last : 1000 / 60;
  last = timestamp;
  const data = { delta, timestamp };
  const run = once;
  once = new Set();
  // Snapshot first: a process may cancel and re-add itself (a spring that settles and is set
  // again), and iterating the live set would then never finish. Additions run next frame.
  for (const p of [...keep]) p(data);
  for (const p of run) p(data);
  // A process may already have woken the loop for the next frame; never schedule it twice.
  if (keep.size || once.size) wake();
  else last = 0;
}
function wake() {
  if (!rafId) rafId = requestAnimationFrame(tick);
}

export const frame = {
  /** Run `process` on the next frame, or every frame while `keepAlive` (until cancelFrame). */
  update(process: Process, keepAlive = false) {
    (keepAlive ? keep : once).add(process);
    wake();
    return process;
  },
};
export function cancelFrame(process: Process) {
  keep.delete(process);
  once.delete(process);
}

/* ---------- Motion values ---------- */

export class MotionValue<T = number> {
  private current: T;
  private prev: T;
  private updatedAt = 0;
  private prevAt = 0;
  private listeners = new Set<Listener<T>>();
  constructor(init: T) {
    this.current = this.prev = init;
  }
  get(): T {
    return this.current;
  }
  set(v: T) {
    this.prev = this.current;
    this.prevAt = this.updatedAt;
    this.current = v;
    this.updatedAt = performance.now();
    for (const l of this.listeners) l(v);
  }
  /** Units per second, measured over the last change; zero once the value has been still a moment. */
  getVelocity(): number {
    const now = performance.now();
    if (typeof this.current !== "number" || now - this.updatedAt > 30 || !this.prevAt) return 0;
    // As motion does: measure over at most 30 ms, so the first change after a pause reads as fast.
    const dt = Math.min(this.updatedAt - this.prevAt, 30);
    return dt > 0 ? (((this.current as number) - (this.prev as number)) / dt) * 1000 : 0;
  }
  on(_event: "change", listener: Listener<T>): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

const isMotionValue = (v: unknown): v is MotionValue<unknown> => v instanceof MotionValue;

function useConstant<T>(make: () => T): T {
  const ref = useRef<T | null>(null);
  if (ref.current === null) ref.current = make();
  return ref.current;
}

export function useMotionValue<T>(init: T): MotionValue<T> {
  return useConstant(() => new MotionValue(init));
}

/* ---------- Springs ---------- */

type SpringOptions = { stiffness?: number; damping?: number; mass?: number; restDelta?: number; restSpeed?: number };

/** A value that springs toward whatever it's set to (or toward `source`, if that's a motion value). */
export function useSpring(source: MotionValue<number> | number, options: SpringOptions = {}): MotionValue<number> {
  const opts = useRef(options);
  opts.current = options;
  const value = useConstant(() => {
    const mv = new MotionValue<number>(typeof source === "number" ? source : source.get());
    let target = mv.get();
    let velocity = 0;
    const step = ({ delta }: FrameData) => {
      const { stiffness = 100, damping = 10, mass = 1, restDelta = 0.001, restSpeed = 0.01 } = opts.current;
      // Fixed small steps keep stiff springs stable whatever the frame rate.
      let left = Math.min(delta, 64) / 1000;
      let x = mv.get();
      while (left > 0) {
        const dt = Math.min(left, 1 / 240);
        const force = -stiffness * (x - target) - damping * velocity;
        velocity += (force / mass) * dt;
        x += velocity * dt;
        left -= dt;
      }
      if (Math.abs(velocity) < restSpeed && Math.abs(x - target) < restDelta) {
        velocity = 0;
        x = target;
        cancelFrame(step);
      }
      Object.getPrototypeOf(mv).set.call(mv, x);
    };
    // Setting a spring sets its target; it animates there.
    mv.set = (v: number) => {
      target = v;
      frame.update(step, true);
    };
    return mv;
  });
  useEffect(() => {
    if (!isMotionValue(source)) return;
    return source.on("change", (v) => value.set(v as number));
  }, [source, value]);
  return value;
}

/* ---------- Scroll and velocity ---------- */

export function useScroll(options: { container?: RefObject<HTMLElement | null> } = {}) {
  const scrollY = useMotionValue(0);
  const scrollX = useMotionValue(0);
  const { container } = options;
  useEffect(() => {
    const el = container?.current ?? null;
    const target: HTMLElement | Window = el ?? window;
    const read = () => {
      scrollY.set(el ? el.scrollTop : window.scrollY);
      scrollX.set(el ? el.scrollLeft : window.scrollX);
    };
    read();
    target.addEventListener("scroll", read, { passive: true });
    return () => target.removeEventListener("scroll", read);
  }, [container, scrollX, scrollY]);
  return { scrollY, scrollX };
}

/** The velocity of `source`, per second. Falls back to zero once the source stops changing. */
export function useVelocity(source: MotionValue<number>): MotionValue<number> {
  const velocity = useMotionValue(0);
  useEffect(() => {
    const update = () => {
      const v = source.getVelocity();
      velocity.set(v);
      if (v === 0) cancelFrame(update);
    };
    const off = source.on("change", () => frame.update(update, true));
    return () => {
      off();
      cancelFrame(update);
    };
  }, [source, velocity]);
  return velocity;
}

/* ---------- Transforms ---------- */

function interpolate(input: number[], output: number[], clamp: boolean) {
  return (v: number) => {
    const n = input.length;
    if (clamp) v = Math.min(Math.max(v, Math.min(input[0], input[n - 1])), Math.max(input[0], input[n - 1]));
    let i = 1;
    while (i < n - 1 && v > input[i]) i++;
    const [a, b] = [input[i - 1], input[i]];
    const t = b === a ? 0 : (v - a) / (b - a);
    return output[i - 1] + (output[i] - output[i - 1]) * t;
  };
}

export function useTransform<O>(source: MotionValue<number>, transform: (v: number) => O): MotionValue<O>;
export function useTransform(
  source: MotionValue<number>,
  input: number[],
  output: number[],
  options?: { clamp?: boolean },
): MotionValue<number>;
export function useTransform(
  source: MotionValue<number>,
  a: ((v: number) => unknown) | number[],
  output?: number[],
  options: { clamp?: boolean } = {},
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): MotionValue<any> {
  const fn = typeof a === "function" ? a : interpolate(a, output!, options.clamp !== false);
  const latest = useRef(fn);
  latest.current = fn;
  const value = useConstant(() => new MotionValue<unknown>(fn(source.get())));
  // The transformer can close over render state (a measured width): recompute when it changes.
  useLayoutEffect(() => {
    value.set(latest.current(source.get()));
  });
  useEffect(() => source.on("change", (v) => value.set(latest.current(v))), [source, value]);
  return value;
}

export function useAnimationFrame(callback: (time: number, delta: number) => void) {
  const latest = useRef(callback);
  latest.current = callback;
  useEffect(() => {
    let start = -1;
    const run = ({ timestamp, delta }: FrameData) => {
      if (start < 0) start = timestamp;
      latest.current(timestamp - start, delta);
    };
    frame.update(run, true);
    return () => cancelFrame(run);
  }, []);
}

export function useReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);
  useEffect(() => {
    const list = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return reduced;
}

/* ---------- motion.div / motion.span ---------- */

// Same order motion uses, so composed transforms match.
const TRANSFORMS = ["x", "y", "z", "translateX", "translateY", "translateZ", "scale", "scaleX", "scaleY", "rotate", "rotateX", "rotateY", "rotateZ", "skew", "skewX", "skewY"];
const FN: Record<string, string> = { x: "translateX", y: "translateY", z: "translateZ" };
const DEFAULT: Record<string, number> = { scale: 1, scaleX: 1, scaleY: 1 };

function withUnit(key: string, v: unknown): string {
  if (typeof v !== "number") return String(v);
  if (key.startsWith("scale")) return String(v);
  if (key.startsWith("rotate") || key.startsWith("skew")) return `${v}deg`;
  return `${v}px`;
}
const read = (v: unknown) => (isMotionValue(v) ? v.get() : v);

function split(style: Record<string, unknown> = {}) {
  const transforms: [string, unknown][] = [];
  const live: [string, MotionValue<unknown>][] = [];
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(style)) {
    if (TRANSFORMS.includes(k)) transforms.push([k, v]);
    else if (isMotionValue(v)) live.push([k, v]);
    else plain[k] = v;
  }
  transforms.sort((a, b) => TRANSFORMS.indexOf(a[0]) - TRANSFORMS.indexOf(b[0]));
  return { transforms, live, plain };
}
function transformOf(transforms: [string, unknown][]) {
  const parts = transforms
    .map(([k, v]) => [k, read(v)] as const)
    .filter(([k, v]) => v !== undefined && v !== (DEFAULT[k] ?? 0) && v !== "0px")
    .map(([k, v]) => `${FN[k] ?? k}(${withUnit(k, v)})`);
  return parts.length ? parts.join(" ") : "none";
}

function create(tag: "div" | "span") {
  return forwardRef<HTMLElement, { style?: Record<string, unknown> } & Record<string, unknown>>(function Motion(
    { style, ...rest },
    forwarded,
  ) {
    const own = useRef<HTMLElement | null>(null);
    const parts = split(style as Record<string, unknown> | undefined);
    const latest = useRef(parts);
    latest.current = parts;

    useLayoutEffect(() => {
      const el = own.current;
      if (!el) return;
      const apply = () => {
        const { transforms, live } = latest.current;
        if (transforms.length) el.style.transform = transformOf(transforms);
        for (const [k, mv] of live) (el.style as unknown as Record<string, string>)[k] = String(mv.get());
      };
      const values = [...parts.transforms.map(([, v]) => v), ...parts.live.map(([, v]) => v)].filter(isMotionValue);
      const offs = values.map((mv) => mv.on("change", () => frame.update(apply)));
      return () => {
        offs.forEach((off) => off());
        cancelFrame(apply);
      };
    });

    const initial: Record<string, unknown> = { ...parts.plain };
    if (parts.transforms.length) initial.transform = transformOf(parts.transforms);
    for (const [k, mv] of parts.live) initial[k] = mv.get();
    const Tag = tag;
    return (
      <Tag
        {...rest}
        ref={(el: HTMLElement | null) => {
          own.current = el;
          if (typeof forwarded === "function") forwarded(el);
          else if (forwarded) forwarded.current = el;
        }}
        style={initial as CSSProperties}
      />
    );
  });
}

export const motion = { div: create("div"), span: create("span") };
