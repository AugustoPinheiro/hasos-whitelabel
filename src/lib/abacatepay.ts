import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * AbacatePay API v2 client (https://docs.abacatepay.com): monthly
 * subscriptions. Each WhatsApp number is one subscription the customer pays on
 * AbacatePay's hosted checkout (card, or Pix Automático); AbacatePay charges it
 * again every month and tells us by webhook. The API key stays on the server.
 */

const BASE_URL = "https://api.abacatepay.com/v2";

/**
 * Key AbacatePay signs every webhook body with (the same for all accounts),
 * published at https://docs.abacatepay.com/pages/notificacoes/seguranca.
 */
export const ABACATEPAY_SIGNING_KEY =
  "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";

export class AbacatePayError extends Error {}

export type SubscriptionCheckout = { id: string; url: string; status: string };
export type Subscription = { id: string; status: "PENDING" | "ACTIVE" | "CANCELLED"; method: string; trialEndsAt: string | null; checkoutId: string };

/** Everything the app uses from AbacatePay. Swapped for a fake in tests and in demo mode. */
export type AbacatePayApi = {
  /** Find (by our externalId) or create the monthly product. Returns its id. */
  ensureProduct(input: { externalId: string; name: string; priceCents: number; trialDays: number }): Promise<string>;
  createCustomer(input: { email: string; name: string }): Promise<string>;
  createCheckout(input: {
    productId: string; customerId: string; externalId: string; methods: ("CARD" | "PIX")[];
    completionUrl: string; returnUrl: string; metadata: Record<string, string>;
  }): Promise<SubscriptionCheckout>;
  /** The subscription a paid checkout became, if any. */
  subscriptionOf(checkoutId: string): Promise<Subscription | null>;
  cancelSubscription(id: string): Promise<void>;
  /** Link to AbacatePay's customer portal (change card, invoices, cancel). */
  portalUrl(customerId: string, checkoutId: string): Promise<string>;
  /** True for test keys (abc_dev_…): webhooks must then be devMode too. */
  devMode: boolean;
};

export function abacatePayClient(apiKey = process.env.ABACATEPAY_API_KEY ?? ""): AbacatePayApi {
  async function call<T>(path: string, body?: unknown): Promise<T> {
    if (!apiKey) throw new Error("ABACATEPAY_API_KEY não definida (veja .env.example)");
    const res = await fetch(`${BASE_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as { data?: T; error?: string | null };
    if (!res.ok || json.error || json.data === undefined) throw new AbacatePayError(json.error || `AbacatePay ${res.status}`);
    return json.data;
  }
  const q = (v: string) => encodeURIComponent(v);

  return {
    devMode: apiKey.startsWith("abc_dev_"),
    async ensureProduct({ externalId, name, priceCents, trialDays }) {
      try {
        return (await call<{ id: string }>(`/products/get?externalId=${q(externalId)}`)).id;
      } catch {
        const product = { externalId, name, price: priceCents, currency: "BRL", cycle: "MONTHLY", ...(trialDays > 0 ? { trialDays } : {}) };
        return (await call<{ id: string }>("/products/create", product)).id;
      }
    },
    createCustomer: async ({ email, name }) => (await call<{ id: string }>("/customers/create", { email, name })).id,
    createCheckout: ({ productId, customerId, externalId, methods, completionUrl, returnUrl, metadata }) =>
      call("/subscriptions/create", { items: [{ id: productId, quantity: 1 }], customerId, externalId, methods, completionUrl, returnUrl, metadata }),
    async subscriptionOf(checkoutId) {
      const list = await call<Subscription[]>(`/subscriptions/list?checkoutId=${q(checkoutId)}&limit=1`);
      return list[0] ?? null;
    },
    cancelSubscription: async (id) => { await call("/subscriptions/cancel", { id }); },
    portalUrl: async (customerId, checkoutId) => (await call<{ url: string }>("/customer-portal/create", { customerId, checkoutId })).url,
  };
}

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * A webhook is genuine when it carries our secret (X-Webhook-Secret, or the
 * ?webhookSecret= copy) AND its body matches X-Webhook-Signature: base64
 * HMAC-SHA256 of the raw body with AbacatePay's signing key.
 */
export function verifyWebhook(rawBody: string, headers: { secret: string | null; signature: string | null }, expectedSecret: string): boolean {
  if (!expectedSecret || !headers.secret || !headers.signature) return false;
  const expectedSignature = createHmac("sha256", ABACATEPAY_SIGNING_KEY).update(rawBody).digest("base64");
  return sameText(headers.secret, expectedSecret) && sameText(headers.signature, expectedSignature);
}
