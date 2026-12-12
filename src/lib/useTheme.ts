import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

export function useTheme() {
  // The HTML sets the palette before paint. Read it after hydration so the markup matches.
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  const toggleTheme = (button: HTMLButtonElement) => {
    const root = document.documentElement;
    if (root.hasAttribute("data-theme-transition")) return;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      const icon = document.querySelector<HTMLLinkElement>("#site-icon");
      const chrome = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (icon) icon.href = icon.dataset[next] ?? icon.href;
      if (chrome) chrome.content = chrome.dataset[next] ?? chrome.content;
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
