import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = themeColor.dataset[theme] ?? themeColor.content;
}

export function useTheme() {
  // The HTML sets the palette before paint. Read it after hydration so the markup matches.
  const [theme, setTheme] = useState<Theme | null>(null);
  const hasOverride = useRef(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nj-theme");
      hasOverride.current = saved === "light" || saved === "dark";
    } catch {}
    const device = matchMedia("(prefers-color-scheme: dark)");
    const followDevice = () => {
      if (hasOverride.current) return;
      const next = device.matches ? "dark" : "light";
      applyTheme(next);
      setTheme(next);
    };
    if (hasOverride.current) setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    else followDevice();
    device.addEventListener("change", followDevice);
    return () => device.removeEventListener("change", followDevice);
  }, []);

  const toggleTheme = (button: HTMLButtonElement) => {
    const root = document.documentElement;
    if (root.hasAttribute("data-theme-transition")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    hasOverride.current = true;
    const apply = () => {
      applyTheme(next);
      try { localStorage.setItem("nj-theme", next); } catch {}
      flushSync(() => setTheme(next));
    };

    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }

    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-radius", `${Math.ceil(radius)}px`);
    root.setAttribute("data-theme-transition", "");
    const finish = () => {
      root.removeAttribute("data-theme-transition");
      for (const name of ["--theme-x", "--theme-y", "--theme-radius"]) root.style.removeProperty(name);
    };
    document.startViewTransition(apply).finished.then(finish, finish);
  };

  return { theme, toggleTheme };
}
