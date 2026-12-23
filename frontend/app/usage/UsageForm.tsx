"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, type Customer, type Subscription } from "../../lib/api";

export function UsageForm({
  accountId,
  customers,
  subscriptions,
}: {
  accountId: string;
  customers: Customer[];
  subscriptions: Subscription[];
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [subscriptionId, setSubscriptionId] = useState(
    subscriptions[0]?.id ?? "",
  );
  const [eventName, setEventName] = useState("api_call");
  const [quantity, setQuantity] = useState("10");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await api.createUsageEvent({
        accountId,
        customerId,
        subscriptionId: subscriptionId || undefined,
        eventName,
        quantity: Number(quantity),
        idempotencyKey: `ui-${Date.now()}`,
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-3 p-5 md:grid-cols-5">
      <select
        className="input"
        value={customerId}
        onChange={(e) => setCustomerId(e.target.value)}
      >
        {customers.map((customer) => (
          <option key={customer.id} value={customer.id}>
            {customer.email}
          </option>
        ))}
      </select>
      <select
        className="input"
        value={subscriptionId}
        onChange={(e) => setSubscriptionId(e.target.value)}
      >
        {subscriptions.map((subscription) => (
          <option key={subscription.id} value={subscription.id}>
            {subscription.id.slice(0, 8)}...
          </option>
        ))}
      </select>
      <input
        className="input"
        value={eventName}
        onChange={(e) => setEventName(e.target.value)}
      />
      <input
        className="input"
        type="number"
        min={1}
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
      />
      <button className="btn" disabled={loading || !customerId}>
        {loading ? "Sending..." : "Ingest event"}
      </button>
    </form>
  );
}
