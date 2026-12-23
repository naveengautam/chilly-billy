"use client";

import { THEMES, type ThemeId } from "../lib/theme";
import { useTheme } from "./ThemeProvider";

export function ThemePicker() {
  const { themeId, setThemeId } = useTheme();

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-xs font-medium text-[var(--muted)] sm:inline">
        Theme
      </span>
      <div className="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-2 py-1.5">
        {(Object.keys(THEMES) as ThemeId[]).map((id) => {
          const theme = THEMES[id];
          const active = themeId === id;
          return (
            <button
              key={id}
              type="button"
              title={theme.label}
              aria-label={`Switch to ${theme.label} theme`}
              aria-pressed={active}
              onClick={() => setThemeId(id)}
              className={`h-5 w-5 rounded-full transition ${
                active
                  ? "ring-2 ring-offset-2 ring-[var(--navy)]"
                  : "opacity-80 hover:opacity-100"
              }`}
              style={{ background: theme.swatch }}
            />
          );
        })}
      </div>
    </div>
  );
}
