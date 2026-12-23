"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../lib/api";

export function QuoteForm({
  accountId,
  customers,
}: {
  accountId: string;
  customers: Array<{ id: string; email: string }>;
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [title, setTitle] = useState("Enterprise annual agreement");
  const [description, setDescription] = useState("Custom Growth package");
  const [amount, setAmount] = useState("99000");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await api.createQuote({
        accountId,
        customerId,
        title,
        discountCents: 0,
        minimumCommitCents: Number(amount),
        prepaidCreditsCents: 0,
        lineItems: [
          {
            description,
            quantity: 1,
            unitAmountCents: Number(amount),
          },
        ],
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel grid gap-3 p-5 md:grid-cols-2">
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
      <input
        className="input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <input
        className="input"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        required
      />
      <input
        className="input"
        type="number"
        min={0}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        required
      />
      <button className="btn md:col-span-2" disabled={loading || !customerId}>
        {loading ? "Creating..." : "Create quote"}
      </button>
    </form>
  );
}
