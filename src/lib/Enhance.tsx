import { Component, Suspense, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { saveData, useMounted, useReducedMotion } from "./media";

// Every React Bits effect on the page goes through <Enhance>. The `fallback` is the real,
// accessible content (or a still image of the effect): it's what the prerendered HTML, screen
// readers, reduced-motion visitors and any browser where the effect fails get. The effect
// itself loads only in the browser, only when it's near the viewport (`when="visible"`), and
// unmounts again when it's far away so idle WebGL canvases don't keep the GPU busy.

type EnhanceProps = {
  fallback: ReactNode;
  children: () => ReactNode;
  /** "mount": as soon as the page is live. "visible": when the wrapper nears the viewport. */
  when?: "mount" | "visible";
  /** Skip the effect when the visitor prefers reduced motion. Default true. */
  motion?: boolean;
  /** Extra condition, e.g. desktop only. */
  enabled?: boolean;
  /** Keep the effect alive once it has mounted, even when scrolled far away. */
  keep?: boolean;
  /** How far outside the viewport to mount ("visible" only). */
  margin?: string;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  id?: string;
  "aria-hidden"?: boolean;
};

export function Enhance({
  fallback,
  children,
  when = "visible",
  motion = true,
  enabled = true,
  keep = false,
  margin = "40% 0px",
  as: Tag = "div",
  className,
  style,
  id,
  "aria-hidden": ariaHidden,
}: EnhanceProps) {
  const mounted = useMounted();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(when === "mount");
  const allowed = mounted && enabled && !(motion && reduced) && !saveData();

  useEffect(() => {
    if (!allowed || when !== "visible" || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
        else if (!keep) setNear(false);
      },
      { rootMargin: margin },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [allowed, when, keep, margin]);

  const live = allowed && near;
  return (
    <Tag ref={ref} className={className} style={style} id={id} aria-hidden={ariaHidden} data-live={live || undefined}>
      {live ? (
        <Fallback fallback={fallback}>
          <Suspense fallback={fallback}>{children()}</Suspense>
        </Fallback>
      ) : (
        fallback
      )}
    </Tag>
  );
}

// If an effect throws (no WebGL, an old browser), show the static version instead.
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    if (import.meta.env.DEV) console.warn("[Enhance] effect failed, showing the static version", error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
