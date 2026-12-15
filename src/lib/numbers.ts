import { newId, type Db } from "./db";
import { appUrl, brand, pricing } from "./config";
import type { AbacatePayApi } from "./abacatepay";
import { HasosError, type HasosApi } from "./hasos";
import { notifyStatusChange, sendEmail } from "./email";

/**
 * The life of a number. One number = one monthly AbacatePay subscription:
 *
 *   checkout ──paid / trial started──▶ trial | active ──charge failed──▶ past_due
 *       │                                   ▲                              │
 *       │                                   └────────── charge paid ───────┘
 *       └─ abandoned (24h) → deleted          any ── cancelled ──▶ cancelled
 *                                                    (dialer cut now, number removed after the grace period)
 *
 * Every transition is idempotent: webhooks may arrive twice or out of order,
 * and the same states are re-checked by polling, so nothing depends on a
 * single delivery.
 */

export type NumberStatus = "checkout" | "trial" | "active" | "past_due" | "cancelled";

export type NumberRow = {
  id: string;
  customerId: string;
  status: NumberStatus;
  withTrial: boolean;
  checkoutId: string | null;
  checkoutUrl: string | null;
  subscriptionId: string | null;
  trialEndsAt: Date | null;
  hasosInstanceId: string | null;
  cancelledAt: Date | null;
  createdAt: Date;
};

type Row = {
  id: string; customer_id: string; status: NumberStatus; with_trial: boolean; checkout_id: string | null; checkout_url: string | null;
  subscription_id: string | null; trial_ends_at: Date | null; hasos_instance_id: string | null; cancelled_at: Date | null; created_at: Date;
};

const date = (d: Date | null) => (d ? new Date(d) : null);
const toNumber = (r: Row): NumberRow => ({
  id: r.id, customerId: r.customer_id, status: r.status, withTrial: r.with_trial, checkoutId: r.checkout_id, checkoutUrl: r.checkout_url,
  subscriptionId: r.subscription_id, trialEndsAt: date(r.trial_ends_at), hasosInstanceId: r.hasos_instance_id,
  cancelledAt: date(r.cancelled_at), createdAt: new Date(r.created_at),
});

const DAY_MS = 24 * 60 * 60 * 1000;
/** States in which the number works (a failed charge keeps it on while AbacatePay retries). */
export const WORKING: NumberStatus[] = ["trial", "active", "past_due"];

export class NumberError extends Error {}

export async function listNumbers(db: Db, customerId: string): Promise<NumberRow[]> {
  const { rows } = await db.query<Row>(
    "SELECT * FROM numbers WHERE customer_id = $1 AND deleted_at IS NULL ORDER BY created_at",
    [customerId],
  );
  return rows.map(toNumber);
}

export async function getNumber(db: Db, id: string, customerId: string): Promise<NumberRow | null> {
  const { rows } = await db.query<Row>("SELECT * FROM numbers WHERE id = $1 AND customer_id = $2 AND deleted_at IS NULL", [id, customerId]);
  return rows[0] ? toNumber(rows[0]) : null;
}

async function loadNumber(db: Db, id: string): Promise<NumberRow | null> {
  const { rows } = await db.query<Row>("SELECT * FROM numbers WHERE id = $1 AND deleted_at IS NULL", [id]);
  return rows[0] ? toNumber(rows[0]) : null;
}

/** Product ids are cached: one product per price/trial combination. */
async function productId(db: Db, abacate: AbacatePayApi, withTrial: boolean): Promise<string> {
  const trialDays = withTrial ? pricing.trialDays : 0;
  const externalId = `numero-whatsapp-${pricing.numberCents}-trial${trialDays}`;
  const key = `abacatepay:product:${externalId}:${abacate.devMode ? "dev" : "prod"}`;
  const { rows } = await db.query<{ value: string }>("SELECT value FROM settings WHERE key = $1", [key]);
  if (rows[0]) return rows[0].value;
  const id = await abacate.ensureProduct({ externalId, name: `${brand.name}: número de WhatsApp`, priceCents: pricing.numberCents, trialDays });
  await db.query("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2", [key, id]);
  return id;
}

/** The free trial is for a customer's first number only. */
async function trialAvailable(db: Db, customerId: string): Promise<boolean> {
  if (pricing.trialDays === 0) return false;
  const { rows } = await db.query<{ n: string }>(
    "SELECT COUNT(*) AS n FROM numbers WHERE customer_id = $1 AND status <> 'checkout'",
    [customerId],
  );
  return Number(rows[0].n) === 0;
}

export async function offersTrial(db: Db, customerId: string): Promise<boolean> {
  return trialAvailable(db, customerId);
}

/**
 * Start adding a number: creates the subscription checkout on AbacatePay and
 * returns its URL. A checkout the customer opened in the last hour and didn't
 * pay is reused, so going back and forth doesn't pile them up.
 */
export async function startCheckout(
  db: Db, abacate: AbacatePayApi, customer: { id: string; email: string; name: string },
): Promise<string> {
  const { rows: open } = await db.query<Row>(
    "SELECT * FROM numbers WHERE customer_id = $1 AND status = 'checkout' AND deleted_at IS NULL AND created_at > $2 AND checkout_url IS NOT NULL ORDER BY created_at DESC LIMIT 1",
    [customer.id, new Date(Date.now() - 60 * 60 * 1000)],
  );
  if (open[0]?.checkout_url) return open[0].checkout_url;

  const { rows: c } = await db.query<{ abacate_customer_id: string | null }>("SELECT abacate_customer_id FROM customers WHERE id = $1", [customer.id]);
  let abacateCustomer = c[0]?.abacate_customer_id;
  if (!abacateCustomer) {
    abacateCustomer = await abacate.createCustomer({ email: customer.email, name: customer.name });
    await db.query("UPDATE customers SET abacate_customer_id = $2 WHERE id = $1", [customer.id, abacateCustomer]);
  }

  const withTrial = await trialAvailable(db, customer.id);
  const id = newId("num");
  const checkout = await abacate.createCheckout({
    productId: await productId(db, abacate, withTrial),
    customerId: abacateCustomer,
    externalId: id,
    // Pix Automático doesn't do free trials, so a trial checkout is card only.
    methods: pricing.pixAutomatico && !withTrial ? ["CARD", "PIX"] : ["CARD"],
    completionUrl: `${appUrl()}/painel/numeros/${id}?pagamento=ok`,
    returnUrl: `${appUrl()}/painel/numeros`,
    metadata: { numberId: id, customerId: customer.id },
  });
  await db.query(
    "INSERT INTO numbers (id, customer_id, with_trial, checkout_id, checkout_url) VALUES ($1, $2, $3, $4, $5)",
    [id, customer.id, withTrial, checkout.id, checkout.url],
  );
  return checkout.url;
}

export type SubscriptionEvent =
  | { kind: "started"; subscriptionId: string; trial: boolean }
  | { kind: "paid"; subscriptionId: string }
  | { kind: "failed"; subscriptionId: string }
  | { kind: "cancelled"; subscriptionId: string };

/**
 * Apply what AbacatePay says about a number's subscription. Cancelled is final
 * (a late "paid" can't bring it back); everything else is idempotent.
 */
export async function applyEvent(db: Db, hasos: HasosApi, numberId: string, event: SubscriptionEvent, now = new Date()): Promise<NumberRow | null> {
  const number = await loadNumber(db, numberId);
  if (!number || number.status === "cancelled") return number;
  if (number.subscriptionId && number.subscriptionId !== event.subscriptionId) {
    console.warn(`[numbers] evento de outra assinatura ignorado para ${numberId}`);
    return number;
  }

  if (event.kind === "cancelled") {
    await db.query("UPDATE numbers SET status = 'cancelled', cancelled_at = $2, subscription_id = $3 WHERE id = $1", [number.id, now, event.subscriptionId]);
    if (number.hasosInstanceId) await revokeAccess(hasos, number.hasosInstanceId).catch((err) => console.error(`[numbers] revogar ${number.id}:`, err));
    // Cancelled during the free trial: remove it from Hasos right away, so it
    // never costs you anything (no grace period for a number nobody paid for).
    if (number.status === "trial" && number.hasosInstanceId) {
      try {
        await hasos.deleteInstance(number.hasosInstanceId);
        await db.query("UPDATE numbers SET deleted_at = $2 WHERE id = $1", [number.id, now]);
      } catch (err) {
        console.error(`[numbers] remover teste cancelado ${number.id}:`, err); // the cron removes it later
      }
    }
    await notifyStatusChange(db, number.id, number.status, "cancelled", {}).catch(() => {});
    return loadNumber(db, number.id);
  }

  let status: NumberStatus = number.status;
  if (event.kind === "started") status = event.trial ? "trial" : "active";
  if (event.kind === "paid") status = "active";
  if (event.kind === "failed") status = number.status === "checkout" ? "checkout" : "past_due";
  const trialEndsAt = event.kind === "started" && event.trial && !number.trialEndsAt ? new Date(now.getTime() + pricing.trialDays * DAY_MS) : number.trialEndsAt;
  await db.query("UPDATE numbers SET status = $2, subscription_id = $3, trial_ends_at = $4 WHERE id = $1", [number.id, status, event.subscriptionId, trialEndsAt]);
  if (WORKING.includes(status)) await provision(db, hasos, number.id, now);
  await notifyStatusChange(db, number.id, number.status, status, { trialEndsAt }).catch(() => {});
  return loadNumber(db, number.id);
}

/**
 * Create the number in Hasos once it is paid for. The claim (provisioning_at)
 * makes sure two webhooks arriving together create it only once; a failed
 * attempt releases the claim and is retried by the next poll or cron run.
 */
export async function provision(db: Db, hasos: HasosApi, numberId: string, now = new Date()): Promise<void> {
  const { rows } = await db.query<Row>(
    `UPDATE numbers SET provisioning_at = $2
      WHERE id = $1 AND hasos_instance_id IS NULL AND status IN ('trial', 'active', 'past_due')
        AND (provisioning_at IS NULL OR provisioning_at < $3)
      RETURNING *`,
    [numberId, now, new Date(now.getTime() - 2 * 60 * 1000)],
  );
  if (!rows[0]) return;
  try {
    // A customer on a free trial gets a Hasos trial number too, so your balance
    // is only charged if the customer stays. When Hasos can't start one (trial
    // limit, package), the number is created as a regular paid one.
    const trial = rows[0].status === "trial";
    const instance = await hasos.createInstance({ trial }).catch((err) => {
      if (trial && err instanceof HasosError && (err.code === "TRIAL_LIMIT" || err.code === "TRIAL_UNAVAILABLE")) {
        return hasos.createInstance();
      }
      throw err;
    });
    await db.query("UPDATE numbers SET hasos_instance_id = $2 WHERE id = $1", [numberId, instance.id]);
  } catch (err) {
    await db.query("UPDATE numbers SET provisioning_at = NULL WHERE id = $1", [numberId]);
    console.error(`[numbers] Hasos recusou criar ${numberId}:`, err instanceof HasosError ? `${err.status} ${err.code} ${err.message}` : err);
  }
}

/**
 * Ask AbacatePay directly how a checkout is doing: the backstop for a late or
 * lost webhook (used by the "confirming payment" screen and by the cron).
 */
export async function reconcile(db: Db, abacate: AbacatePayApi, hasos: HasosApi, number: NumberRow, now = new Date()): Promise<NumberRow | null> {
  if (number.status === "checkout" && number.checkoutId) {
    const sub = await abacate.subscriptionOf(number.checkoutId);
    if (sub?.status === "ACTIVE") {
      const trial = !!sub.trialEndsAt && new Date(sub.trialEndsAt) > now;
      return applyEvent(db, hasos, number.id, { kind: "started", subscriptionId: sub.id, trial }, now);
    }
    if (sub?.status === "CANCELLED") return applyEvent(db, hasos, number.id, { kind: "cancelled", subscriptionId: sub.id }, now);
    return number;
  }
  if (WORKING.includes(number.status) && !number.hasosInstanceId) {
    await provision(db, hasos, number.id, now);
    return loadNumber(db, number.id);
  }
  return number;
}

/** Cut the dialer off: revoke every device token of the number. */
async function revokeAccess(hasos: HasosApi, instanceId: string): Promise<void> {
  for (const token of await hasos.listTokens(instanceId)) await hasos.revokeToken(instanceId, token);
}

/** Device token for the dialer, only while the number works. Reuses the existing one. */
export async function dialerToken(hasos: HasosApi, number: NumberRow): Promise<string | null> {
  if (!WORKING.includes(number.status) || !number.hasosInstanceId) return null;
  const [existing] = await hasos.listTokens(number.hasosInstanceId);
  return existing ?? hasos.issueToken(number.hasosInstanceId);
}

/** The customer removes a number: subscription cancelled now and the number removed. */
export async function removeNumber(db: Db, abacate: AbacatePayApi, hasos: HasosApi, number: NumberRow): Promise<void> {
  if (number.subscriptionId && number.status !== "cancelled") {
    await abacate.cancelSubscription(number.subscriptionId).catch((err) => {
      throw new NumberError(`Não foi possível cancelar a assinatura agora (${(err as Error).message}). Tente de novo.`);
    });
  }
  if (number.hasosInstanceId) await hasos.deleteInstance(number.hasosInstanceId);
  await db.query("UPDATE numbers SET status = 'cancelled', cancelled_at = COALESCE(cancelled_at, now()), deleted_at = now() WHERE id = $1", [number.id]);
}

export type MaintenanceResult = { reconciled: number; provisioned: number; removed: number; expired: number; reminders: number };

/**
 * Hourly housekeeping (/api/cron/manutencao):
 * - checkouts from the last 24h: ask AbacatePay (webhook backstop);
 * - paid numbers still without a Hasos number: try again;
 * - cancelled numbers past the grace period: removed from Hasos (stops your cost);
 * - checkouts abandoned for over 24h: hidden.
 */
export async function maintenance(db: Db, abacate: AbacatePayApi, hasos: HasosApi, now = new Date()): Promise<MaintenanceResult> {
  const result: MaintenanceResult = { reconciled: 0, provisioned: 0, removed: 0, expired: 0, reminders: 0 };
  const dayAgo = new Date(now.getTime() - DAY_MS);

  const { rows: pending } = await db.query<Row>("SELECT * FROM numbers WHERE deleted_at IS NULL AND status = 'checkout' AND created_at > $1", [dayAgo]);
  for (const n of pending.map(toNumber)) {
    const after = await reconcile(db, abacate, hasos, n, now).catch(() => n);
    if (after && after.status !== "checkout") result.reconciled++;
  }

  const { rows: unprovisioned } = await db.query<Row>(
    "SELECT * FROM numbers WHERE deleted_at IS NULL AND hasos_instance_id IS NULL AND status IN ('trial', 'active', 'past_due')",
  );
  for (const n of unprovisioned) {
    await provision(db, hasos, n.id, now);
    if ((await loadNumber(db, n.id))?.hasosInstanceId) result.provisioned++;
  }

  const { rows: cancelled } = await db.query<Row>(
    "SELECT * FROM numbers WHERE deleted_at IS NULL AND status = 'cancelled' AND cancelled_at <= $1",
    [new Date(now.getTime() - pricing.graceDays * DAY_MS)],
  );
  for (const n of cancelled.map(toNumber)) {
    try {
      if (n.hasosInstanceId) await hasos.deleteInstance(n.hasosInstanceId);
      await db.query("UPDATE numbers SET deleted_at = $2 WHERE id = $1", [n.id, now]);
      result.removed++;
    } catch (err) {
      console.error(`[manutencao] remover ${n.id}:`, err);
    }
  }

  // Reminders: trial ending within 2 days, and checkouts left unfinished for 2h+.
  const { rows: ending } = await db.query<Row & { email: string; name: string }>(
    `SELECT n.*, c.email, c.name FROM numbers n JOIN customers c ON c.id = n.customer_id
      WHERE n.deleted_at IS NULL AND n.status = 'trial' AND n.trial_ends_at > $1 AND n.trial_ends_at <= $2`,
    [now, new Date(now.getTime() + 2 * DAY_MS)],
  );
  for (const n of ending) {
    const daysLeft = Math.max(1, Math.ceil((new Date(n.trial_ends_at!).getTime() - now.getTime()) / DAY_MS));
    if (await sendEmail(db, `trial_ending:${n.id}`, "trial_ending", n, { date: new Date(n.trial_ends_at!), daysLeft })) result.reminders++;
  }
  const { rows: abandoned } = await db.query<Row & { email: string; name: string }>(
    `SELECT n.*, c.email, c.name FROM numbers n JOIN customers c ON c.id = n.customer_id
      WHERE n.deleted_at IS NULL AND n.status = 'checkout' AND n.created_at <= $1 AND n.created_at > $2`,
    [new Date(now.getTime() - 2 * 3600_000), dayAgo],
  );
  for (const n of abandoned) {
    // Only for customers who never got a number going.
    const { rows: started } = await db.query("SELECT id FROM numbers WHERE customer_id = $1 AND status <> 'checkout' LIMIT 1", [n.customer_id]);
    if (started.length) continue;
    if (await sendEmail(db, `checkout_abandoned:${n.customer_id}`, "checkout_abandoned", n, { url: n.checkout_url ?? undefined })) result.reminders++;
  }

  const expired = await db.query("UPDATE numbers SET deleted_at = $1 WHERE deleted_at IS NULL AND status = 'checkout' AND created_at <= $2", [now, dayAgo]);
  result.expired = expired.rowCount ?? 0;
  return result;
}
