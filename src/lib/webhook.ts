import type { Db } from "./db";
import type { HasosApi } from "./hasos";
import { applyEvent, type SubscriptionEvent } from "./numbers";

/**
 * AbacatePay webhook v2 payload (only the fields we use). The number is found
 * by the checkout's externalId, which is our number id.
 */
type Payload = {
  event?: string;
  devMode?: boolean;
  data?: {
    subscription?: { id?: string; status?: string };
    checkout?: { id?: string; externalId?: string | null; metadata?: Record<string, unknown> | null };
  };
};

const EVENTS: Record<string, (id: string) => SubscriptionEvent> = {
  "subscription.trial_started": (id) => ({ kind: "started", subscriptionId: id, trial: true }),
  "subscription.completed": (id) => ({ kind: "started", subscriptionId: id, trial: false }),
  "subscription.renewed": (id) => ({ kind: "paid", subscriptionId: id }),
  "subscription.payment_failed": (id) => ({ kind: "failed", subscriptionId: id }),
  "subscription.cancelled": (id) => ({ kind: "cancelled", subscriptionId: id }),
};

export type WebhookOutcome = "applied" | "ignored";

export async function handleWebhook(db: Db, hasos: HasosApi, payload: Payload, expectDevMode: boolean): Promise<WebhookOutcome> {
  const toEvent = payload.event ? EVENTS[payload.event] : undefined;
  if (!toEvent) return "ignored"; // checkout.completed and others: the subscription.* events cover them
  // A test-mode event never touches a production app (and vice versa).
  if (Boolean(payload.devMode) !== expectDevMode) return "ignored";
  const subscriptionId = payload.data?.subscription?.id;
  const checkout = payload.data?.checkout;
  const numberId = checkout?.externalId ?? (typeof checkout?.metadata?.numberId === "string" ? checkout.metadata.numberId : null);
  if (!subscriptionId || !numberId || !checkout?.id) return "ignored";

  // The checkout id must be the one we created for this number.
  const { rows } = await db.query<{ id: string }>("SELECT id FROM numbers WHERE id = $1 AND checkout_id = $2", [numberId, checkout.id]);
  if (!rows[0]) return "ignored";
  await applyEvent(db, hasos, numberId, toEvent(subscriptionId));
  return "applied";
}
