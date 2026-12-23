export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type EmailMessage } from "../../lib/api";
import { serverGet } from "../../lib/server-api";

type Account = { id: string };

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function MessagesPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const messages = account
      ? await serverGet<EmailMessage[]>(
          `/inbox/messages?accountId=${account.id}`,
        )
      : [];

    return (
      <AppShell
        title="Messages"
        subtitle="Invoice reminders and billing emails"
        action={<span className="badge">{messages.length} emails</span>}
      >
        <div className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-5 py-4">
            <h3 className="text-lg font-semibold text-[var(--navy)]">
              Email activity
            </h3>
            <p className="text-sm text-[var(--muted)]">
              Logged outbound messages for receipts, reminders, and notices.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-[var(--surface)] text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">To</th>
                  <th className="px-4 py-3 font-medium">Template</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Sent</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr
                    key={message.id}
                    className="border-t border-[var(--line)] hover:bg-[var(--surface)]/70"
                  >
                    <td className="px-5 py-4 font-semibold text-[var(--navy)]">
                      {message.subject}
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {message.toEmail}
                    </td>
                    <td className="px-4 py-4">{message.template}</td>
                    <td className="px-4 py-4">
                      <span className="badge">{message.status}</span>
                    </td>
                    <td className="px-4 py-4 text-[var(--muted)]">
                      {formatWhen(message.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {messages.length === 0 && (
              <p className="px-5 py-8 text-sm text-[var(--muted)]">
                No messages yet. Send an invoice reminder to generate one.
              </p>
            )}
          </div>
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Messages">
        <AuthRequired />
      </AppShell>
    );
  }
}
