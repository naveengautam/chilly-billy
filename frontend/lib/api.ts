function getApiBaseUrl() {
  if (typeof window === "undefined") {
    return (
      process.env.INTERNAL_API_BASE_URL ??
      process.env.NEXT_PUBLIC_API_BASE_URL ??
      "http://localhost:4000/api/v1"
    );
  }

  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1"
  );
}

function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("cb_token");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export type Account = {
  id: string;
  name: string;
  slug: string;
};

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  account: Account;
};

export type Product = {
  id: string;
  accountId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  prices: Price[];
};

export type Price = {
  id: string;
  productId: string;
  nickname?: string | null;
  currency: string;
  unitAmountCents: number;
  billingInterval: string;
  pricingModel: string;
  isActive: boolean;
};

export type Customer = {
  id: string;
  accountId: string;
  email: string;
  name: string;
  companyName?: string | null;
  phone?: string | null;
  taxId?: string | null;
  currency?: string;
  paymentTerms?: string;
  paymentMethod?: string | null;
  externalRef?: string | null;
  notes?: string | null;
  tags?: string[];
  billingStreet?: string | null;
  billingCity?: string | null;
  billingState?: string | null;
  billingPostalCode?: string | null;
  billingCountry?: string | null;
  shippingStreet?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  shippingPostalCode?: string | null;
  shippingCountry?: string | null;
  createdAt?: string;
};

export type Subscription = {
  id: string;
  accountId: string;
  customerId: string;
  priceId: string;
  status: string;
  quantity: number;
  customer?: Customer;
  price?: Price & { product?: { name: string } };
  invoice?: Invoice | null;
};

export type Invoice = {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  currency: string;
  customerId: string;
  accountId?: string;
  subscriptionId?: string | null;
  subtotalCents?: number;
  discountCents?: number;
  taxCents?: number;
  dueDate?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  customer?: Customer;
  coupon?: Coupon | null;
  taxRate?: TaxRate | null;
  payments?: Array<{
    id: string;
    status: string;
    provider: string;
    amountCents: number;
    providerPaymentId?: string | null;
    createdAt?: string;
  }>;
  lineItems?: Array<{
    id?: string;
    description: string;
    quantity: number;
    amountCents: number;
  }>;
  subscription?: {
    id: string;
    status: string;
    price?: {
      nickname?: string | null;
      product?: { name: string };
    };
  } | null;
};

export type Coupon = {
  id: string;
  code: string;
  type: string;
  percentOff?: number | null;
  amountOffCents?: number | null;
  active: boolean;
};

export type TaxRate = {
  id: string;
  name: string;
  percentage: number;
  inclusive: boolean;
  active: boolean;
};

export type AnalyticsOverview = {
  customers: number;
  activeSubscriptions: number;
  pastDueSubscriptions: number;
  openInvoiceCount: number;
  openInvoiceCents: number;
  paidInvoiceCount: number;
  paidInvoiceCents: number;
  mrrCents: number;
};

export type InboxNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  tone: "info" | "warn" | "danger";
};

export type InboxMessage = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  status: string;
  template: string;
  toEmail: string;
};

export type Payment = {
  id: string;
  status: string;
  amountCents: number;
  currency: string;
  provider: string;
  providerPaymentId?: string | null;
  failureReason?: string | null;
  createdAt: string;
  customer?: Customer;
  invoice?: { id: string; number: string; status: string };
};

export type InboxSummary = {
  notifications: InboxNotification[];
  messages: InboxMessage[];
  wallet: {
    recentPayments: Payment[];
    succeededCents: number;
    pendingCents: number;
    failedCount: number;
    currency: string;
  };
  counts: {
    notifications: number;
    messages: number;
    wallet: number;
  };
};

export type DunningJob = {
  id: string;
  status: string;
  attemptCount: number;
  nextRetryAt?: string | null;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Customer;
  invoice?: Invoice;
  subscription?: Subscription;
};

export type EmailMessage = {
  id: string;
  toEmail: string;
  subject: string;
  template: string;
  status: string;
  provider: string;
  createdAt: string;
  payload?: Record<string, unknown> | null;
};

export const api = {
  register: (body: {
    accountName: string;
    accountSlug: string;
    email: string;
    password: string;
    name?: string;
  }) =>
    request<{ accessToken: string; user: AuthUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ accessToken: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: () => request<AuthUser>("/auth/me"),
  updateMe: (body: {
    name?: string;
    email?: string;
    password?: string;
    currentPassword?: string;
  }) =>
    request<AuthUser>("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  getAccounts: () => request<Account[]>("/accounts"),
  getProducts: (accountId: string) =>
    request<Product[]>(`/products?accountId=${accountId}`),
  getCustomers: (accountId: string) =>
    request<Customer[]>(`/customers?accountId=${accountId}`),
  createCustomer: (body: Record<string, unknown>) =>
    request<Customer>("/customers", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getSubscriptions: (accountId: string) =>
    request<Subscription[]>(`/subscriptions?accountId=${accountId}`),
  createSubscription: (body: {
    accountId: string;
    customerId: string;
    priceId: string;
    quantity?: number;
    couponCode?: string;
  }) =>
    request<Subscription>("/subscriptions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  changePlan: (id: string, body: { priceId: string; quantity?: number }) =>
    request(`/subscriptions/${id}/change-plan`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  cancelSubscription: (id: string, immediately = false) =>
    request<Subscription>(
      `/subscriptions/${id}/cancel?immediately=${immediately}`,
      { method: "POST" },
    ),
  getInvoices: (accountId: string) =>
    request<Invoice[]>(`/invoices?accountId=${accountId}`),
  getInvoice: (id: string) => request<Invoice>(`/invoices/${id}`),
  createInvoice: (body: {
    accountId: string;
    customerId: string;
    currency?: string;
    couponCode?: string;
    taxRateId?: string;
    applyDefaultTax?: boolean;
    dueDate?: string;
    issueNow?: boolean;
    notes?: string;
    lineItems: Array<{
      description: string;
      quantity: number;
      unitAmountCents: number;
    }>;
  }) =>
    request<Invoice>("/invoices", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  issueInvoice: (id: string) =>
    request<Invoice>(`/invoices/${id}/issue`, { method: "POST" }),
  sendInvoiceReminder: (id: string) =>
    request(`/invoices/${id}/send-reminder`, { method: "POST" }),
  voidInvoice: (id: string) =>
    request<Invoice>(`/invoices/${id}/void`, { method: "POST" }),
  markInvoicePaid: (
    id: string,
    body?: { provider?: string; reference?: string; note?: string },
  ) =>
    request<Invoice>(`/invoices/${id}/mark-paid`, {
      method: "POST",
      body: JSON.stringify(body ?? {}),
    }),
  createCheckout: (invoiceId: string) =>
    request<{ mode: string; checkoutUrl: string; message?: string }>(
      "/billing/checkout",
      {
        method: "POST",
        body: JSON.stringify({ invoiceId }),
      },
    ),
  getAnalytics: (accountId: string) =>
    request<AnalyticsOverview>(`/analytics/overview?accountId=${accountId}`),
  getCoupons: (accountId: string) =>
    request<Coupon[]>(`/coupons?accountId=${accountId}`),
  createCoupon: (body: {
    accountId: string;
    code: string;
    type: "PERCENT" | "FIXED";
    percentOff?: number;
    amountOffCents?: number;
  }) =>
    request<Coupon>("/coupons", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getTaxRates: (accountId: string) =>
    request<TaxRate[]>(`/tax-rates?accountId=${accountId}`),
  createTaxRate: (body: {
    accountId: string;
    name: string;
    percentage: number;
    setAsDefault?: boolean;
  }) =>
    request<TaxRate>("/tax-rates", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getUsageEvents: (accountId: string) =>
    request(`/usage/events?accountId=${accountId}`),
  createUsageEvent: (body: {
    accountId: string;
    customerId: string;
    subscriptionId?: string;
    priceId?: string;
    eventName: string;
    quantity?: number;
    idempotencyKey?: string;
  }) =>
    request("/usage/events", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getPayments: (accountId: string) =>
    request<Payment[]>(`/payments?accountId=${accountId}`),
  getDunningJobs: (accountId: string) =>
    request<DunningJob[]>(`/dunning?accountId=${accountId}`),
  getInboxSummary: (accountId: string) =>
    request<InboxSummary>(`/inbox/summary?accountId=${accountId}`),
  getMessages: (accountId: string) =>
    request<EmailMessage[]>(`/inbox/messages?accountId=${accountId}`),
  enqueueDunning: (invoiceId: string) =>
    request(`/dunning/invoices/${invoiceId}/enqueue`, { method: "POST" }),
  processDunning: () =>
    request("/dunning/process?force=true", { method: "POST" }),
  getUsers: () => request("/users"),
  inviteUser: (body: {
    email: string;
    password: string;
    name?: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
  }) =>
    request("/users/invite", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getQuotes: () => request("/quotes"),
  createQuote: (body: Record<string, unknown>) =>
    request("/quotes", { method: "POST", body: JSON.stringify(body) }),
  sendQuote: (id: string) =>
    request(`/quotes/${id}/send`, { method: "POST" }),
  acceptQuote: (id: string, priceId?: string) =>
    request(`/quotes/${id}/accept`, {
      method: "POST",
      body: JSON.stringify({ priceId }),
    }),
  getAccountingExports: () => request("/accounting/exports"),
  exportInvoiceAccounting: (invoiceId: string, provider = "GENERIC") =>
    request("/accounting/exports", {
      method: "POST",
      body: JSON.stringify({ invoiceId, provider }),
    }),
  getRevenueSchedules: () => request("/revenue/schedules"),
  getDeferredRevenue: () => request("/revenue/deferred"),
  createRevenueSchedule: (invoiceId: string, months = 12) =>
    request("/revenue/schedules", {
      method: "POST",
      body: JSON.stringify({ invoiceId, months }),
    }),
  recognizeRevenueDue: () =>
    request("/revenue/recognize-due", { method: "POST" }),
};

export function money(cents: number, currency = "usd") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function setAuthToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (!token) {
    window.localStorage.removeItem("cb_token");
    document.cookie = "cb_token=; Max-Age=0; path=/";
    return;
  }
  window.localStorage.setItem("cb_token", token);
  document.cookie = `cb_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}`;
}
