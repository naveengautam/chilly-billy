export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { serverGet } from "../../lib/server-api";
import { InviteForm } from "./InviteForm";

type UserRow = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
};

export default async function UsersPage() {
  try {
    const users = await serverGet<UserRow[]>("/users");

    return (
      <AppShell title="Team & RBAC" subtitle="Manage workspace access">
        <InviteForm />
        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="font-medium">{user.name || "—"}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className="badge">{user.role}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Team & RBAC">
        <AuthRequired />
      </AppShell>
    );
  }
}
