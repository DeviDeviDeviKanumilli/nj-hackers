import { useEffect, useState, useSyncExternalStore } from "react";

// Media queries as React state. The server (prerender) and the first client render use
// `serverValue`, so hydration always matches; the real value arrives right after.
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => serverValue,
  );
}

// Until we know better, assume motion is unwanted: static first, effects after.
export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)", true);

// A mouse or trackpad, as opposed to touch: pointer-driven effects only make sense here.
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)", false);

export const useDesktop = () => useMediaQuery("(min-width: 1000px)", true);

// WebGL2 effects fail silently without it (a blank canvas, no error for <Enhance> to catch),
// so they ask first. The probe runs once per page and frees its test context right away.
let webgl2: boolean | undefined;
function probeWebGL2(): boolean {
  if (webgl2 === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl2 = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl2 = false;
    }
  }
  return webgl2;
}
export function useWebGL2(): boolean {
  const mounted = useMounted();
  return mounted && probeWebGL2();
}

// False on the server and during hydration, true once the page is live in a browser.
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
