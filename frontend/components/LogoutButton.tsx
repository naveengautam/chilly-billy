"use client";

import { useRouter } from "next/navigation";
import { setAuthToken } from "../lib/api";

export function LogoutButton() {
  const router = useRouter();

  function onLogout() {
    setAuthToken(null);
    router.push("/login");
    router.refresh();
  }

  return (
    <button className="btn btn-secondary w-full" onClick={onLogout}>
      Logout
    </button>
  );
}
