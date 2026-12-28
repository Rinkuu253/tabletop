import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const KEY = "meja.theme";
const system = matchMedia("(prefers-color-scheme: dark)");
const saved = (): Theme | null => {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
};
let theme: Theme = saved() ?? (system.matches ? "dark" : "light");
const subs = new Set<() => void>();

function apply(t: Theme) {
  theme = t;
  document.documentElement.dataset.theme = t;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", t === "dark" ? "#0f1420" : "#f5f4ef");
  subs.forEach((f) => f());
}
apply(theme);
// Selama belum pernah dipilih manual, ikuti setelan perangkat
system.addEventListener("change", (e) => {
  if (!saved()) apply(e.matches ? "dark" : "light");
});

export const useTheme = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => theme,
  );
export const setTheme = (t: Theme) => {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* mode privat */
  }
  apply(t);
};

export function ThemeToggle() {
  const t = useTheme();
  const next: Theme = t === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className="theme"
      aria-label={next === "dark" ? "Pakai tema gelap" : "Pakai tema terang"}
      title={next === "dark" ? "Tema gelap" : "Tema terang"}
      onClick={() => setTheme(next)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {t === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4.500" />
            <path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800" />
          </>
        ) : (
          <path d="M20.500 14.200A8.500 8.500 0 0 1 9.800 3.500a8.500 8.500 0 1 0 10.700 10.700z" />
        )}
      </svg>
    </button>
  );
}
