import { newId, tx, type Db } from "./db";
import { credit } from "./wallet";
import { pricing } from "./config";
import { AbacatePayError, PAID_STATUSES, type AbacatePayApi, type Payer } from "./abacatepay";

export type Payment = {
  id: string;
  customerId: string;
  method: "pix" | "card";
  amountCents: number;
  status: "pending" | "paid" | "failed";
  brCode: string | null;
  brCodeImage: string | null;
  expiresAt: Date | null;
};

type Row = {
  id: string; customer_id: string; method: Payment["method"]; amount_cents: string; status: Payment["status"];
  br_code: string | null; br_code_image: string | null; expires_at: Date | null; provider_id: string | null;
};

const toPayment = (r: Row): Payment => ({
  id: r.id, customerId: r.customer_id, method: r.method, amountCents: Number(r.amount_cents), status: r.status,
  brCode: r.br_code, brCodeImage: r.br_code_image, expiresAt: r.expires_at ? new Date(r.expires_at) : null,
});

/** Amount check shared by Pix and card: null when OK, else the message to show. */
export function topupError(amountCents: number): string | null {
  if (!Number.isInteger(amountCents) || amountCents < pricing.minTopupCents) {
    return `O valor mínimo de recarga é ${(pricing.minTopupCents / 100).toFixed(2).replace(".", ",")} reais.`;
  }
  if (amountCents > pricing.maxTopupCents) {
    return `O valor máximo de recarga é ${(pricing.maxTopupCents / 100).toFixed(2).replace(".", ",")} reais.`;
  }
  return null;
}

export async function getPayment(db: Db, id: string, customerId: string): Promise<(Payment & { providerId: string | null }) | null> {
  const { rows } = await db.query<Row>("SELECT * FROM payments WHERE id = $1 AND customer_id = $2", [id, customerId]);
  return rows[0] ? { ...toPayment(rows[0]), providerId: rows[0].provider_id } : null;
}

/** Create a Pix QR code for a top-up. The wallet is credited when it's paid. */
export async function startPix(db: Db, abacate: AbacatePayApi, customerId: string, amountCents: number, brandName: string): Promise<Payment> {
  const invalid = topupError(amountCents);
  if (invalid) throw new AbacatePayError(invalid);
  const id = newId("pay");
  await db.query("INSERT INTO payments (id, customer_id, method, amount_cents) VALUES ($1, $2, 'pix', $3)", [id, customerId, amountCents]);
  const pix = await abacate.createPix({ amountCents, externalId: id, description: `Créditos ${brandName}`.slice(0, 100) });
  const { rows } = await db.query<Row>(
    "UPDATE payments SET provider_id = $2, br_code = $3, br_code_image = $4, expires_at = $5 WHERE id = $1 RETURNING *",
    [id, pix.id, pix.brCode, pix.brCodeBase64, pix.expiresAt],
  );
  return toPayment(rows[0]);
}

/**
 * Mark a charge paid and credit its amount, exactly once: the webhook, the
 * status poll and the card response can all report the same payment. Returns
 * the customer credited, or null when it was already paid (or unknown).
 */
export async function confirmPayment(db: Db, providerId: string, paidAmountCents?: number): Promise<string | null> {
  return tx(db, async (q) => {
    const { rows } = await q.query<{ id: string; customer_id: string; amount_cents: string }>(
      "UPDATE payments SET status = 'paid', paid_at = now() WHERE provider_id = $1 AND status <> 'paid' RETURNING id, customer_id, amount_cents",
      [providerId],
    );
    const p = rows[0];
    if (!p) return null;
    const amount = Number(p.amount_cents);
    // Never credit more than what was actually charged.
    if (paidAmountCents !== undefined && paidAmountCents < amount) {
      throw new Error(`pagamento ${p.id}: pago ${paidAmountCents}, esperado ${amount}`);
    }
    await credit(q, p.customer_id, amount, "recarga", p.id);
    return p.customer_id;
  });
}

/** Ask AbacatePay about a pending Pix (backstop for a missed webhook). */
export async function syncPix(db: Db, abacate: AbacatePayApi, payment: { providerId: string | null; status: string; method: string }): Promise<string | null> {
  if (payment.status !== "pending" || payment.method !== "pix" || !payment.providerId) return null;
  const { status } = await abacate.checkPix(payment.providerId);
  return PAID_STATUSES.has(status) ? confirmPayment(db, payment.providerId) : null;
}

/**
 * Charge a card tokenized by abacatepay.js. Approved → credited right away;
 * declined → the payment is marked failed and the error message is thrown.
 */
export async function payWithCard(
  db: Db,
  abacate: AbacatePayApi,
  input: { customerId: string; amountCents: number; token: string; installments: number; payer: Payer },
): Promise<{ paymentId: string; credited: boolean }> {
  const invalid = topupError(input.amountCents);
  if (invalid) throw new AbacatePayError(invalid);
  const installments = Math.min(Math.max(1, Math.floor(input.installments)), pricing.maxInstallments);
  const id = newId("pay");
  await db.query("INSERT INTO payments (id, customer_id, method, amount_cents) VALUES ($1, $2, 'card', $3)", [id, input.customerId, input.amountCents]);
  try {
    const charge = await abacate.createCard({ amountCents: input.amountCents, token: input.token, installments, customer: input.payer, paymentId: id });
    await db.query("UPDATE payments SET provider_id = $2 WHERE id = $1", [id, charge.id]);
    const credited = PAID_STATUSES.has(charge.status) ? (await confirmPayment(db, charge.id)) !== null : false;
    return { paymentId: id, credited };
  } catch (err) {
    await db.query("UPDATE payments SET status = 'failed' WHERE id = $1", [id]);
    throw err;
  }
}

/** A verified AbacatePay webhook body. Returns the customer credited, if any. */
export async function handleWebhookEvent(db: Db, event: unknown): Promise<string | null> {
  const e = event as { event?: string; data?: { transparent?: { id?: string; status?: string; amount?: number } } };
  const charge = e.data?.transparent;
  if (e.event !== "transparent.completed" || !charge?.id || !PAID_STATUSES.has(charge.status ?? "")) return null;
  return confirmPayment(db, charge.id, typeof charge.amount === "number" ? charge.amount : undefined);
}
