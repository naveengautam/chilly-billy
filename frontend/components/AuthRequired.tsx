import Link from "next/link";

export function AuthRequired() {
  return (
    <div className="panel mx-auto max-w-lg p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--navy)] text-sm font-bold text-white">
        CB
      </div>
      <h3 className="mt-4 text-xl font-semibold text-[var(--navy)]">
        Sign in required
      </h3>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Your session expired or you are not authenticated. Continue to access
        the billing dashboard.
      </p>
      <Link href="/login" className="btn mt-5 inline-flex">
        Go to login
      </Link>
    </div>
  );
}
