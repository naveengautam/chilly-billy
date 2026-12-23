export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { QuoteActions } from "./QuoteActions";
import { QuoteForm } from "./QuoteForm";

type Account = { id: string };
type Customer = { id: string; email: string };
type Product = {
  id: string;
  name: string;
  prices: Array<{ id: string; nickname?: string | null; unitAmountCents: number }>;
};
type Quote = {
  id: string;
  number: string;
  title: string;
  status: string;
  totalCents: number;
  currency: string;
  customer?: { email: string };
};

export default async function QuotesPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const [customers, products, quotes] = account
      ? await Promise.all([
          serverGet<Customer[]>(`/customers?accountId=${account.id}`),
          serverGet<Product[]>(`/products?accountId=${account.id}`),
          serverGet<Quote[]>("/quotes"),
        ])
      : [[], [], []];

    return (
      <AppShell
        title="Quotes"
        subtitle="Custom pricing and acceptance"
        action={<span className="badge">{quotes.length} quotes</span>}
      >
        {account && (
          <QuoteForm accountId={account.id} customers={customers} />
        )}
        <div className="mt-4 space-y-3">
          {quotes.map((quote) => (
            <div key={quote.id} className="panel space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-[var(--navy)]">
                    {quote.number} · {quote.title}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {quote.customer?.email} ·{" "}
                    {money(quote.totalCents, quote.currency)}
                  </p>
                </div>
                <span
                  className={`badge ${
                    quote.status === "ACCEPTED"
                      ? "badge-success"
                      : quote.status === "SENT"
                        ? "badge-warn"
                        : ""
                  }`}
                >
                  {quote.status}
                </span>
              </div>
              <QuoteActions quoteId={quote.id} products={products} />
            </div>
          ))}
          {quotes.length === 0 && (
            <div className="panel p-6 text-sm text-[var(--muted)]">
              No quotes yet.
            </div>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Quotes">
        <AuthRequired />
      </AppShell>
    );
  }
}
