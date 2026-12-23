export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { money } from "../../lib/api";
import { serverGet } from "../../lib/server-api";

type Account = { id: string };
type Product = {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  prices: Array<{
    id: string;
    nickname?: string | null;
    currency: string;
    unitAmountCents: number;
    billingInterval: string;
    pricingModel: string;
  }>;
};

export default async function ProductsPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const products = account
      ? await serverGet<Product[]>(`/products?accountId=${account.id}`)
      : [];

    return (
      <AppShell
        title="Products"
        subtitle="Catalog and price books"
        action={<span className="badge">Catalog</span>}
      >
        <div className="space-y-4">
          {products.map((product) => (
            <div key={product.id} className="panel p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-[var(--navy)]">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {product.description || "No description"}
                  </p>
                </div>
                <span
                  className={`badge ${product.isActive ? "badge-success" : "badge-warn"}`}
                >
                  {product.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {product.prices.map((price) => (
                  <div
                    key={price.id}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4"
                  >
                    <p className="font-medium text-[var(--navy)]">
                      {price.nickname || price.billingInterval}
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[var(--navy)]">
                      {money(price.unitAmountCents, price.currency)}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {price.pricingModel} / {price.billingInterval.toLowerCase()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div className="panel p-6 text-sm text-[var(--muted)]">
              No products yet.
            </div>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Products">
        <AuthRequired />
      </AppShell>
    );
  }
}
