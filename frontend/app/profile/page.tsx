export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type AuthUser } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { ProfileForm } from "./ProfileForm";

export default async function ProfilePage() {
  try {
    const user = await serverGet<AuthUser>("/auth/me");

    return (
      <AppShell
        title="Profile"
        subtitle="View and update your personal account settings"
      >
        <ProfileForm user={user} />
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Profile">
        <AuthRequired />
      </AppShell>
    );
  }
}
