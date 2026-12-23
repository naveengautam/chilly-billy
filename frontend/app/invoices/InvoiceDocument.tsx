import { money, type Account, type Invoice } from "../../lib/api";

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function InvoiceDocument({
  invoice,
  account,
}: {
  invoice: Invoice;
  account: Account;
}) {
  const lineItems = invoice.lineItems ?? [];
  const unit = (item: { quantity: number; amountCents: number }) =>
    item.quantity > 0 ? Math.round(item.amountCents / item.quantity) : 0;

  return (
    <article
      id="invoice-pdf-root"
      className="invoice-sheet relative overflow-hidden rounded-[1.75rem] border border-[#d9e1ef] bg-white text-[#1b2559] shadow-[0_24px_60px_rgba(27,37,89,0.08)]"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[linear-gradient(90deg,#1b2559_0%,#2a355f_45%,#ff7a3d_100%)]" />
      <div className="pointer-events-none absolute -right-16 top-24 h-56 w-56 rounded-full bg-[#fff1e8] blur-3xl" />
      <div className="pointer-events-none absolute -left-10 bottom-24 h-48 w-48 rounded-full bg-[#e8eefc] blur-3xl" />

      {(invoice.status === "PAID" || invoice.status === "VOID") && (
        <div
          className="pointer-events-none absolute right-10 top-28 rotate-[-18deg] rounded-xl border-4 px-6 py-2 text-2xl font-bold tracking-[0.2em] uppercase opacity-20"
          style={
            invoice.status === "PAID"
              ? { borderColor: "#10b981", color: "#059669" }
              : { borderColor: "#94a3b8", color: "#64748b" }
          }
        >
          {invoice.status}
        </div>
      )}

      <div className="relative p-8 sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[#e6ebf2] pb-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1b2559] text-lg font-bold text-white shadow-lg shadow-[#1b2559]/20">
              CB
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {account.name}
              </p>
              <p className="mt-1 text-sm text-[#6b7280]">
                Billing OS · chillybilly.local
              </p>
              <p className="mt-3 text-xs uppercase tracking-[0.18em] text-[#9aa3b5]">
                Issued by Chilly Billy
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#ff7a3d]">
              Invoice
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              {invoice.number}
            </h1>
            <div className="mt-3 inline-flex items-center rounded-full bg-[#eef2f7] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#1b2559]">
              {invoice.status}
            </div>
          </div>
        </header>

        <section className="mt-8 grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl bg-[linear-gradient(160deg,#f7f9fc_0%,#ffffff_70%)] p-5 ring-1 ring-[#e6ebf2]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9aa3b5]">
              Bill to
            </p>
            <p className="mt-3 text-xl font-semibold">
              {invoice.customer?.name || invoice.customer?.email || "Customer"}
            </p>
            {invoice.customer?.name && (
              <p className="mt-1 text-sm text-[#6b7280]">
                {invoice.customer.email}
              </p>
            )}
            <p className="mt-4 text-sm text-[#6b7280]">
              Customer ID · {invoice.customerId.slice(0, 10)}…
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <MetaCard label="Issue date" value={formatDate(invoice.createdAt)} />
            <MetaCard label="Due date" value={formatDate(invoice.dueDate)} />
            <MetaCard
              label="Currency"
              value={invoice.currency.toUpperCase()}
            />
            <MetaCard
              label="Paid on"
              value={formatDate(invoice.paidAt)}
            />
          </div>
        </section>

        {invoice.subscription?.price?.product?.name && (
          <div className="mt-6 rounded-2xl border border-dashed border-[#d9e1ef] bg-[#fbfcfe] px-4 py-3 text-sm text-[#6b7280]">
            Linked subscription ·{" "}
            <span className="font-medium text-[#1b2559]">
              {invoice.subscription.price.product.name}
              {invoice.subscription.price.nickname
                ? ` (${invoice.subscription.price.nickname})`
                : ""}
            </span>
          </div>
        )}

        <section className="mt-8 overflow-hidden rounded-3xl border border-[#e6ebf2]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[#1b2559] text-white">
              <tr>
                <th className="px-5 py-4 font-semibold">Description</th>
                <th className="px-4 py-4 font-semibold">Qty</th>
                <th className="px-4 py-4 font-semibold">Unit</th>
                <th className="px-5 py-4 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lineItems.map((item, index) => (
                <tr
                  key={item.id ?? `${invoice.id}-${index}`}
                  className={index % 2 === 0 ? "bg-white" : "bg-[#f8fafc]"}
                >
                  <td className="px-5 py-4 font-medium">{item.description}</td>
                  <td className="px-4 py-4 text-[#6b7280]">{item.quantity}</td>
                  <td className="px-4 py-4 text-[#6b7280]">
                    {money(unit(item), invoice.currency)}
                  </td>
                  <td className="px-5 py-4 text-right font-semibold">
                    {money(item.amountCents, invoice.currency)}
                  </td>
                </tr>
              ))}
              {lineItems.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-[#6b7280]"
                  >
                    No line items on this invoice.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="rounded-3xl border border-[#e6ebf2] bg-[#fbfcfe] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9aa3b5]">
                Payment terms
              </p>
              <p className="mt-3 text-sm leading-6 text-[#4b5567]">
                Payment is due by the stated due date. Offline remittances can
                be recorded as manual payments. Online collection uses the
                billing checkout flow configured for this workspace.
              </p>
            </div>

            <div className="rounded-3xl border border-[#e6ebf2] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9aa3b5]">
                Applied adjustments
              </p>
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  Coupon ·{" "}
                  <span className="font-medium">
                    {invoice.coupon?.code || "None"}
                  </span>
                </p>
                <p>
                  Tax ·{" "}
                  <span className="font-medium">
                    {invoice.taxRate
                      ? `${invoice.taxRate.name} (${invoice.taxRate.percentage}%)`
                      : "None"}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-[linear-gradient(165deg,#1b2559_0%,#2a355f_55%,#33406a_100%)] p-6 text-white shadow-xl shadow-[#1b2559]/20">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
              Amount summary
            </p>
            <div className="mt-5 space-y-3 text-sm">
              <SummaryRow
                label="Subtotal"
                value={money(invoice.subtotalCents ?? 0, invoice.currency)}
              />
              <SummaryRow
                label="Discount"
                value={`-${money(invoice.discountCents ?? 0, invoice.currency)}`}
              />
              <SummaryRow
                label="Tax"
                value={money(invoice.taxCents ?? 0, invoice.currency)}
              />
              <div className="border-t border-white/15 pt-4">
                <div className="flex items-end justify-between gap-4">
                  <span className="text-sm uppercase tracking-[0.16em] text-[#ffb38a]">
                    Total due
                  </span>
                  <span className="text-3xl font-semibold tracking-tight">
                    {money(invoice.totalCents, invoice.currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {invoice.payments && invoice.payments.length > 0 && (
          <section className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9aa3b5]">
              Payments
            </p>
            <div className="mt-3 overflow-hidden rounded-3xl border border-[#e6ebf2]">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-[#f8fafc] text-[#6b7280]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Provider</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.payments.map((payment) => (
                    <tr key={payment.id} className="border-t border-[#e6ebf2]">
                      <td className="px-4 py-3 capitalize">{payment.provider}</td>
                      <td className="px-4 py-3">{payment.status}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6b7280]">
                        {payment.providerPaymentId || "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {money(payment.amountCents, invoice.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#e6ebf2] pt-6 text-xs text-[#9aa3b5]">
          <p>Thank you for your business with {account.name}.</p>
          <p>Document ID · {invoice.id}</p>
        </footer>
      </div>
    </article>
  );
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e6ebf2] bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9aa3b5]">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-white/80">
      <span>{label}</span>
      <span className="font-medium text-white">{value}</span>
    </div>
  );
}
