"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, setAuthToken, type AuthUser } from "../lib/api";
import { THEMES, type ThemeId } from "../lib/theme";
import { useTheme } from "./ThemeProvider";

function initials(name?: string | null, email?: string) {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function roleLabel(role?: string) {
  if (!role) return "Member";
  return role.charAt(0) + role.slice(1).toLowerCase();
}

export function ProfileMenu() {
  const router = useRouter();
  const { themeId, setThemeId } = useTheme();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function onLogout() {
    setAuthToken(null);
    setOpen(false);
    router.push("/login");
    router.refresh();
  }

  const displayName = user?.name || "Account";
  const displayEmail = user?.email || "Loading…";
  const displayRole = roleLabel(user?.role);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-2 transition hover:border-[var(--line)] hover:bg-[var(--surface)] lg:pl-2.5"
      >
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold leading-tight text-[var(--navy)]">
            {displayName}
          </p>
          <p className="text-xs text-[var(--muted)]">{displayRole}</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-semibold text-[var(--accent)] lg:h-11 lg:w-11">
          {initials(user?.name, user?.email)}
        </div>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          className={`hidden text-[var(--muted)] transition sm:block ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[280px] overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-[0_16px_40px_rgba(27,37,89,0.12)]"
        >
          <div className="border-b border-[var(--line)] px-4 py-3">
            <p className="truncate text-sm font-semibold text-[var(--navy)]">
              {displayName}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{displayEmail}</p>
          </div>

          <div className="p-2">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--navy)] transition hover:bg-[var(--surface)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                  <path
                    d="M5 19c1.5-3 4-4.5 7-4.5S17.5 16 19 19"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              Profile
            </Link>

            <div className="mt-1 rounded-xl px-3 py-2.5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Theme color
              </p>
              <div className="flex flex-wrap items-center gap-2">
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
                      className={`h-7 w-7 rounded-full transition ${
                        active
                          ? "ring-2 ring-[var(--navy)] ring-offset-2"
                          : "opacity-85 hover:opacity-100"
                      }`}
                      style={{ background: theme.swatch }}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={onLogout}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path
                    d="M10 7V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-1"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M15 12H4m0 0 3-3m-3 3 3 3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Logout
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
