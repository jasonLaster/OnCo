import { useEffect, useState } from "react";

/**
 * Shared light/dark theme state synchronized with `document.documentElement.dataset.theme`
 * and `localStorage.theme`. Starts false during SSR to prevent hydration mismatches, then
 * adopts the inline anti-FOUC script's decision on mount.
 */
export function useTheme(): [boolean, () => void] {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      const attr = document.documentElement.dataset.theme;
      const initial =
        saved === "dark"
          ? true
          : saved === "light"
            ? false
            : attr === "dark"
              ? true
              : attr === "light"
                ? false
                : (window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
      setDark(initial);
      document.documentElement.dataset.theme = initial ? "dark" : "light";
    } catch {
      /* ignore storage errors */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || typeof document === "undefined") return;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* ignore storage errors */
    }
  }, [dark, ready]);

  return [dark, () => setDark(d => !d)];
}
