"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, setAuthToken } from "../../lib/api";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("demo@chillybilly.local");
  const [password, setPassword] = useState("password123");
  const [accountName, setAccountName] = useState("");
  const [accountSlug, setAccountSlug] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result =
        mode === "login"
          ? await api.login({ email, password })
          : await api.register({
              accountName,
              accountSlug,
              email,
              password,
              name: name || undefined,
            });
      setAuthToken(result.accessToken);
      router.push(nextPath.startsWith("/") ? nextPath : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--background)] px-4">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute left-10 top-16 h-64 w-64 rounded-full bg-[#dbe4ff] blur-3xl" />
        <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-[#ffe1d1] blur-3xl" />
      </div>

      <form
        onSubmit={onSubmit}
        className="panel relative z-10 w-full max-w-md space-y-4 p-8"
      >
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--navy)] text-sm font-bold text-white">
            CB
          </div>
          <h1 className="mt-4 text-2xl font-semibold text-[var(--navy)]">
            {mode === "login" ? "Welcome back" : "Create your workspace"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Sign in to access your billing dashboard
          </p>
        </div>

        {mode === "register" && (
          <>
            <input
              className="input"
              placeholder="Account name"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              required
            />
            <input
              className="input"
              placeholder="Account slug"
              value={accountSlug}
              onChange={(e) => setAccountSlug(e.target.value)}
              required
            />
            <input
              className="input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </>
        )}

        <input
          className="input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button className="btn w-full" disabled={loading}>
          {loading
            ? "Please wait..."
            : mode === "login"
              ? "Continue"
              : "Create account"}
        </button>
        <button
          type="button"
          className="btn btn-secondary w-full"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "Need an account? Register" : "Have an account? Log in"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <p className="text-center text-xs text-[var(--muted)]">
          Demo: demo@chillybilly.local / password123
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
