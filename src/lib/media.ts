import { useEffect, useState } from "react";

// Media queries as React state. The server (prerender) and the first client render use
// `serverValue`, so hydration always matches; the real value arrives right after.
// NJ Hackers perf: state + effect rather than useSyncExternalStore, whose server snapshot
// Preact's compat layer doesn't support.
export function useMediaQuery(query: string, serverValue = false): boolean {
  const [matches, setMatches] = useState(serverValue);
  useEffect(() => {
    const list = matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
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

// NJ Hackers perf: true when the visitor has asked to save data (the browser's or OS's data
// saver) or is on a 2G-class connection. <Enhance> then keeps every effect's static version,
// so the page costs only its HTML, fonts and images.
export function saveData(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!connection && (connection.saveData === true || /(^|-)2g$/.test(connection.effectiveType ?? ""));
}

// False on the server and during hydration, true once the page is live in a browser.
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
