import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * AbacatePay API v2 client (https://docs.abacatepay.com): Pix QR code and card
 * charges of the checkout transparente. The API key stays on the server; the
 * card number is typed into AbacatePay's own form (abacatepay.js) and only a
 * one-time token reaches us.
 */

const BASE_URL = "https://api.abacatepay.com/v2";

/**
 * Key AbacatePay signs every webhook body with (the same for all accounts),
 * published at https://docs.abacatepay.com/pages/notificacoes/seguranca.
 */
export const ABACATEPAY_SIGNING_KEY =
  "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";

export class AbacatePayError extends Error {}

export type PixCharge = { id: string; status: string; brCode: string; brCodeBase64: string; expiresAt: string };
export type CardCharge = { id: string; status: string; brand?: string; lastFour?: string };
export type Payer = { name: string; email: string; taxId: string; cellphone: string };

/** Charge statuses that mean the money is ours (Pix: PAID; card: APPROVED, then PAID). */
export const PAID_STATUSES = new Set(["PAID", "APPROVED"]);

export type AbacatePayApi = {
  createPix(input: { amountCents: number; externalId: string; description: string }): Promise<PixCharge>;
  checkPix(id: string): Promise<{ status: string }>;
  createCard(input: { amountCents: number; token: string; installments: number; customer: Payer; paymentId: string }): Promise<CardCharge>;
};

export function abacatePayClient(apiKey = process.env.ABACATEPAY_API_KEY): AbacatePayApi {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!apiKey) throw new Error("ABACATEPAY_API_KEY não definida (veja .env.example)");
    const res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { data?: T; error?: string | null; success?: boolean };
    if (!res.ok || body.error || !body.data) throw new AbacatePayError(body.error || `AbacatePay ${res.status}`);
    return body.data;
  }

  return {
    createPix: ({ amountCents, externalId, description }) =>
      call("/transparents/create", {
        method: "POST",
        body: JSON.stringify({
          method: "PIX",
          data: { amount: amountCents, description, externalId, expiresIn: 3600, metadata: { paymentId: externalId } },
        }),
      }),
    checkPix: (id) => call(`/transparents/check?id=${encodeURIComponent(id)}`),
    createCard: ({ amountCents, token, installments, customer, paymentId }) =>
      call("/transparents/create", {
        method: "POST",
        body: JSON.stringify({
          method: "CARD",
          data: { amount: amountCents, token, installmentCount: installments, customer, metadata: { paymentId } },
        }),
      }),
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
