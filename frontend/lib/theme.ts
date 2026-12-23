export type ThemeId = "coral" | "violet" | "ocean" | "forest" | "rose";

export type ThemeTokens = {
  id: ThemeId;
  label: string;
  swatch: string;
  background: string;
  foreground: string;
  muted: string;
  sidebar: string;
  panel: string;
  line: string;
  navy: string;
  navySoft: string;
  accent: string;
  accentHover: string;
  surface: string;
  accentSoft: string;
};

export const THEMES: Record<ThemeId, ThemeTokens> = {
  coral: {
    id: "coral",
    label: "Coral",
    swatch: "#ff7a3d",
    background: "#eef2f7",
    foreground: "#1b2559",
    muted: "#6b7280",
    sidebar: "#ffffff",
    panel: "#ffffff",
    line: "#e6ebf2",
    navy: "#1b2559",
    navySoft: "#2a355f",
    accent: "#ff7a3d",
    accentHover: "#f06a2c",
    surface: "#f7f9fc",
    accentSoft: "#ffe8dc",
  },
  violet: {
    id: "violet",
    label: "Violet",
    swatch: "#6c5ce7",
    background: "#f4f2fb",
    foreground: "#2d2250",
    muted: "#6b7280",
    sidebar: "#ffffff",
    panel: "#ffffff",
    line: "#e8e4f4",
    navy: "#5b4cdb",
    navySoft: "#4a3cc4",
    accent: "#6c5ce7",
    accentHover: "#5a4bd4",
    surface: "#f7f5fc",
    accentSoft: "#ebe7ff",
  },
  ocean: {
    id: "ocean",
    label: "Ocean",
    swatch: "#0ea5e9",
    background: "#eef6fb",
    foreground: "#0f3d5e",
    muted: "#64748b",
    sidebar: "#ffffff",
    panel: "#ffffff",
    line: "#dbe7f0",
    navy: "#0f3d5e",
    navySoft: "#164e75",
    accent: "#0ea5e9",
    accentHover: "#0284c7",
    surface: "#f3f8fc",
    accentSoft: "#dff3fc",
  },
  forest: {
    id: "forest",
    label: "Forest",
    swatch: "#10b981",
    background: "#eef7f2",
    foreground: "#1f3d2f",
    muted: "#64748b",
    sidebar: "#ffffff",
    panel: "#ffffff",
    line: "#d9ebe1",
    navy: "#1f3d2f",
    navySoft: "#2a5240",
    accent: "#10b981",
    accentHover: "#059669",
    surface: "#f3faf6",
    accentSoft: "#dcf7ea",
  },
  rose: {
    id: "rose",
    label: "Rose",
    swatch: "#f43f5e",
    background: "#faf1f3",
    foreground: "#4a1d3a",
    muted: "#6b7280",
    sidebar: "#ffffff",
    panel: "#ffffff",
    line: "#f0dde3",
    navy: "#4a1d3a",
    navySoft: "#61274c",
    accent: "#f43f5e",
    accentHover: "#e11d48",
    surface: "#fcf5f7",
    accentSoft: "#ffe4ea",
  },
};

export const THEME_STORAGE_KEY = "cb_theme";
export const DEFAULT_THEME: ThemeId = "violet";

export function applyTheme(themeId: ThemeId) {
  if (typeof document === "undefined") return;
  const theme = THEMES[themeId] ?? THEMES[DEFAULT_THEME];
  const root = document.documentElement;
  root.dataset.theme = theme.id;
  root.style.setProperty("--background", theme.background);
  root.style.setProperty("--foreground", theme.foreground);
  root.style.setProperty("--muted", theme.muted);
  root.style.setProperty("--sidebar", theme.sidebar);
  root.style.setProperty("--panel", theme.panel);
  root.style.setProperty("--line", theme.line);
  root.style.setProperty("--navy", theme.navy);
  root.style.setProperty("--navy-soft", theme.navySoft);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--accent-hover", theme.accentHover);
  root.style.setProperty("--surface", theme.surface);
  root.style.setProperty("--accent-soft", theme.accentSoft);
}

export function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  const value = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (value && value in THEMES) return value as ThemeId;
  return DEFAULT_THEME;
}
