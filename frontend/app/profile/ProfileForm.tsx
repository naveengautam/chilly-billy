"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type AuthUser } from "../../lib/api";

export function ProfileForm({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (password && password !== confirmPassword) {
      setError("New password and confirmation do not match");
      return;
    }

    if (password && password.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      const body: {
        name?: string;
        email?: string;
        password?: string;
        currentPassword?: string;
      } = {
        name: name.trim(),
        email: email.trim(),
      };

      if (password) {
        body.password = password;
        body.currentPassword = currentPassword;
      }

      await api.updateMe(body);
      setCurrentPassword("");
      setPassword("");
      setConfirmPassword("");
      setSuccess("Profile updated");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">Profile</h3>
          <p className="text-sm text-[var(--muted)]">
            View and update your account details.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Name</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Role</span>
            <input className="input bg-[var(--surface)]" value={user.role} disabled />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Workspace</span>
            <input
              className="input bg-[var(--surface)]"
              value={user.account?.name ?? ""}
              disabled
            />
          </label>
        </div>
      </section>

      <section className="panel space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-[var(--navy)]">
            Change password
          </h3>
          <p className="text-sm text-[var(--muted)]">
            Leave blank to keep your current password.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm md:col-span-2">
            <span className="font-medium text-[var(--navy)]">Current password</span>
            <input
              className="input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">New password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium text-[var(--navy)]">Confirm new password</span>
            <input
              className="input"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="flex justify-end">
        <button className="btn" disabled={loading}>
          {loading ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
