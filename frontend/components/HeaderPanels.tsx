"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, money, type InboxSummary } from "../lib/api";

type PanelId = "notifications" | "messages" | "wallet";

const READ_KEY = "cb_inbox_read_ids";

function readSeenIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(parsed);
  } catch {
    return new Set();
  }
}

function writeSeenIds(ids: Set<string>) {
  window.localStorage.setItem(READ_KEY, JSON.stringify([...ids]));
}

function formatWhen(value: string | Date) {
  const date = new Date(value);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function HeaderPanels() {
  const [accountId, setAccountId] = useState<string | null>(null);
  const [summary, setSummary] = useState<InboxSummary | null>(null);
  const [open, setOpen] = useState<PanelId | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSeenIds(readSeenIds());
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const accounts = await api.getAccounts();
        const id = accounts[0]?.id;
        if (!id || cancelled) return;
        setAccountId(id);
        const data = await api.getInboxSummary(id);
        if (!cancelled) setSummary(data);
      } catch {
        if (!cancelled) setSummary(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(null);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function markPanelRead(panel: PanelId) {
    if (!summary) return;
    const ids =
      panel === "notifications"
        ? summary.notifications.map((item) => item.id)
        : panel === "messages"
          ? summary.messages.map((item) => item.id)
          : summary.wallet.recentPayments.map((item) => `pay-${item.id}`);
    const next = new Set(seenIds);
    ids.forEach((id) => next.add(id));
    setSeenIds(next);
    writeSeenIds(next);
  }

  function toggle(panel: PanelId) {
    const next = open === panel ? null : panel;
    setOpen(next);
    if (next) markPanelRead(next);
  }

  const notificationUnread =
    summary?.notifications.filter((item) => !seenIds.has(item.id)).length ?? 0;
  const messageUnread =
    summary?.messages.filter((item) => !seenIds.has(item.id)).length ?? 0;
  const walletUnread =
    summary?.wallet.recentPayments.filter(
      (item) => !seenIds.has(`pay-${item.id}`),
    ).length ?? 0;

  return (
    <div className="relative flex items-center gap-2.5 lg:gap-3" ref={rootRef}>
      <PanelButton
        label="Notifications"
        badge={notificationUnread}
        badgeClass="bg-[#ff8a4c]"
        active={open === "notifications"}
        onClick={() => toggle("notifications")}
      >
        <path
          d="M6 9a6 6 0 1 1 12 0c0 3.2 1.2 4.6 2 5.5H4c.8-.9 2-2.3 2-5.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M10 18a2 2 0 0 0 4 0"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </PanelButton>

      <PanelButton
        label="Messages"
        badge={messageUnread}
        badgeClass="bg-[#22c55e]"
        active={open === "messages"}
        onClick={() => toggle("messages")}
      >
        <path
          d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H9l-4 3v-3.5A2.5 2.5 0 0 1 4 13.5v-7Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </PanelButton>

      <PanelButton
        label="Wallet"
        badge={walletUnread}
        badgeClass="bg-[var(--accent)]"
        active={open === "wallet"}
        onClick={() => toggle("wallet")}
      >
        <rect
          x="3.5"
          y="6.5"
          width="17"
          height="11"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.8" />
      </PanelButton>

      {open && summary ? (
        <div className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-[340px] overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-[0_16px_40px_rgba(27,37,89,0.12)]">
          {open === "notifications" && (
            <PanelFrame
              title="Notifications"
              href="/notifications"
              empty="No billing alerts right now."
              count={summary.notifications.length}
            >
              {summary.notifications.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(null)}
                  className="block border-b border-[var(--line)] px-4 py-3 transition last:border-b-0 hover:bg-[var(--surface)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--navy)]">
                      {item.title}
                    </p>
                    <ToneDot tone={item.tone} />
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">{item.body}</p>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {formatWhen(item.createdAt)}
                  </p>
                </Link>
              ))}
            </PanelFrame>
          )}

          {open === "messages" && (
            <PanelFrame
              title="Messages"
              href="/messages"
              empty="No reminder or billing emails yet."
              count={summary.messages.length}
            >
              {summary.messages.slice(0, 8).map((item) => (
                <Link
                  key={item.id}
                  href="/messages"
                  onClick={() => setOpen(null)}
                  className="block border-b border-[var(--line)] px-4 py-3 transition last:border-b-0 hover:bg-[var(--surface)]"
                >
                  <p className="text-sm font-semibold text-[var(--navy)]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">{item.body}</p>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {formatWhen(item.createdAt)}
                  </p>
                </Link>
              ))}
            </PanelFrame>
          )}

          {open === "wallet" && (
            <PanelFrame
              title="Cards & payments"
              href="/payments"
              empty="No payment activity yet."
              count={summary.wallet.recentPayments.length}
            >
              <div className="grid grid-cols-3 gap-2 border-b border-[var(--line)] px-4 py-3">
                <Stat
                  label="Collected"
                  value={money(
                    summary.wallet.succeededCents,
                    summary.wallet.currency,
                  )}
                />
                <Stat
                  label="Pending"
                  value={money(
                    summary.wallet.pendingCents,
                    summary.wallet.currency,
                  )}
                />
                <Stat label="Failed" value={String(summary.wallet.failedCount)} />
              </div>
              {summary.wallet.recentPayments.slice(0, 6).map((payment) => (
                <Link
                  key={payment.id}
                  href="/payments"
                  onClick={() => setOpen(null)}
                  className="block border-b border-[var(--line)] px-4 py-3 transition last:border-b-0 hover:bg-[var(--surface)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--navy)]">
                      {payment.customer?.name ||
                        payment.customer?.email ||
                        "Customer"}
                    </p>
                    <p className="text-sm font-semibold text-[var(--navy)]">
                      {money(payment.amountCents, payment.currency)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {payment.status} · {payment.invoice?.number || "Invoice"} ·{" "}
                    {payment.provider}
                  </p>
                </Link>
              ))}
            </PanelFrame>
          )}
        </div>
      ) : null}

      {open && !summary ? (
        <div className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-[280px] rounded-2xl border border-[var(--line)] bg-white px-4 py-5 text-sm text-[var(--muted)] shadow-lg">
          {accountId ? "Loading…" : "Sign in to load inbox activity."}
        </div>
      ) : null}
    </div>
  );
}

function PanelButton({
  children,
  label,
  badge,
  badgeClass,
  active,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  badge: number;
  badgeClass: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={active}
      onClick={onClick}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full border text-[var(--navy)] transition ${
        active
          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
          : "border-[var(--line)] hover:bg-[var(--surface)]"
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
        {children}
      </svg>
      {badge > 0 ? (
        <span
          className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${badgeClass}`}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </button>
  );
}

function PanelFrame({
  title,
  href,
  empty,
  count,
  children,
}: {
  title: string;
  href: string;
  empty: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <p className="text-sm font-semibold text-[var(--navy)]">{title}</p>
        <Link
          href={href}
          className="text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          View all
        </Link>
      </div>
      <div className="max-h-[360px] overflow-y-auto">
        {count > 0 ? (
          children
        ) : (
          <p className="px-4 py-6 text-sm text-[var(--muted)]">{empty}</p>
        )}
      </div>
    </>
  );
}

function ToneDot({ tone }: { tone: "info" | "warn" | "danger" }) {
  const color =
    tone === "danger"
      ? "bg-red-500"
      : tone === "warn"
        ? "bg-[#ff8a4c]"
        : "bg-[var(--accent)]";
  return <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${color}`} />;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--surface)] px-2 py-2 text-center">
      <p className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-1 truncate text-xs font-semibold text-[var(--navy)]">
        {value}
      </p>
    </div>
  );
}
