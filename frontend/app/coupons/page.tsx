export const dynamic = "force-dynamic";

import { AppShell } from "../../components/AppShell";
import { AuthRequired } from "../../components/AuthRequired";
import { type Coupon } from "../../lib/api";
import { serverGet } from "../../lib/server-api";
import { CouponForm } from "./CouponForm";

type Account = { id: string };

export default async function CouponsPage() {
  try {
    const accounts = await serverGet<Account[]>("/accounts");
    const account = accounts[0];
    const coupons = account
      ? await serverGet<Coupon[]>(`/coupons?accountId=${account.id}`)
      : [];

    return (
      <AppShell
        title="Coupons"
        subtitle="Discounts and promo codes"
        action={<span className="badge">{coupons.length} codes</span>}
      >
        {account && <CouponForm accountId={account.id} />}
        <div className="mt-4 table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => (
                <tr key={coupon.id}>
                  <td className="font-medium">{coupon.code}</td>
                  <td>{coupon.type}</td>
                  <td>
                    {coupon.percentOff
                      ? `${coupon.percentOff}%`
                      : coupon.amountOffCents
                        ? `$${(coupon.amountOffCents / 100).toFixed(2)}`
                        : "—"}
                  </td>
                  <td>
                    <span
                      className={`badge ${coupon.active ? "badge-success" : "badge-warn"}`}
                    >
                      {coupon.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {coupons.length === 0 && (
            <p className="p-6 text-sm text-[var(--muted)]">No coupons yet.</p>
          )}
        </div>
      </AppShell>
    );
  } catch {
    return (
      <AppShell title="Coupons">
        <AuthRequired />
      </AppShell>
    );
  }
}
