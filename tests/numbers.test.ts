import { describe, expect, it } from "vitest";
import { applyEvent, dialerToken, getNumber, listNumbers, maintenance, reconcile, removeNumber, startCheckout } from "@/lib/numbers";
import { handleWebhook } from "@/lib/webhook";
import { FakeAbacatePay, FakeHasos, seedCustomer, testDb } from "./helpers";

const DAY = 86_400_000;

async function setup() {
  const db = await testDb();
  const customer = await seedCustomer(db);
  return { db, customer, abacate: new FakeAbacatePay(), hasos: new FakeHasos() };
}

const webhook = (event: string, numberId: string, checkoutId: string, subscriptionId = "subs_1") => ({
  event, devMode: true,
  data: { subscription: { id: subscriptionId, status: "ACTIVE" }, checkout: { id: checkoutId, externalId: numberId } },
});

describe("checkout", () => {
  it("first number gets the trial (card only); the second doesn't", async () => {
    const { db, customer, abacate, hasos } = await setup();
    const url = await startCheckout(db, abacate, customer);
    expect(url).toContain("bill_1");
    const [first] = await listNumbers(db, customer.id);
    expect(first).toMatchObject({ status: "checkout", withTrial: true });
    expect(abacate.checkouts[0].methods).toEqual(["CARD"]);
    expect(abacate.products[0].trialDays).toBe(7);

    await applyEvent(db, hasos, first.id, { kind: "started", subscriptionId: "subs_1", trial: true });
    await db.query("UPDATE numbers SET created_at = $1 WHERE id = $2", [new Date(Date.now() - 2 * 3600_000), first.id]);
    await startCheckout(db, abacate, customer);
    const second = (await listNumbers(db, customer.id)).find((n) => n.id !== first.id)!;
    expect(second.withTrial).toBe(false);
    expect(abacate.products.at(-1)!.trialDays).toBe(0);
  });

  it("reuses an open checkout instead of creating another", async () => {
    const { db, customer, abacate } = await setup();
    const a = await startCheckout(db, abacate, customer);
    const b = await startCheckout(db, abacate, customer);
    expect(b).toBe(a);
    expect(abacate.checkouts).toHaveLength(1);
  });
});

describe("subscription lifecycle", () => {
  it("trial creates the number once, even with duplicate webhooks", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    const event = webhook("subscription.trial_started", n.id, n.checkoutId!);
    await Promise.all([handleWebhook(db, hasos, event, true), handleWebhook(db, hasos, event, true)]);
    const after = (await getNumber(db, n.id, customer.id))!;
    expect(after.status).toBe("trial");
    expect(after.trialEndsAt!.getTime()).toBeGreaterThan(Date.now() + 6 * DAY);
    expect(hasos.created).toBe(1);
    expect(await dialerToken(hasos, after)).toBe(`tok_${after.hasosInstanceId}`);
  });

  it("a trial customer gets a Hasos trial number, removed right away if the trial is cancelled", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    await handleWebhook(db, hasos, webhook("subscription.trial_started", n.id, n.checkoutId!), true);
    expect(hasos.trials).toEqual([true]);
    const inst = (await getNumber(db, n.id, customer.id))!.hasosInstanceId!;
    await handleWebhook(db, hasos, webhook("subscription.cancelled", n.id, n.checkoutId!), true);
    expect(hasos.deleted).toContain(inst);
    expect(await listNumbers(db, customer.id)).toHaveLength(0);
  });

  it("when Hasos refuses the trial, the number is created as a regular one", async () => {
    const { db, customer, abacate, hasos } = await setup();
    hasos.trialRefused = true;
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    await handleWebhook(db, hasos, webhook("subscription.trial_started", n.id, n.checkoutId!), true);
    expect(hasos.trials).toEqual([false]);
    expect((await getNumber(db, n.id, customer.id))!.hasosInstanceId).toBeTruthy();
  });

  it("failed charge keeps it working; renewal fixes it; cancel cuts the dialer", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    await handleWebhook(db, hasos, webhook("subscription.completed", n.id, n.checkoutId!), true);
    const active = (await getNumber(db, n.id, customer.id))!;
    await dialerToken(hasos, active);

    await handleWebhook(db, hasos, webhook("subscription.payment_failed", n.id, n.checkoutId!), true);
    expect((await getNumber(db, n.id, customer.id))!.status).toBe("past_due");
    expect(await dialerToken(hasos, (await getNumber(db, n.id, customer.id))!)).not.toBeNull();

    await handleWebhook(db, hasos, webhook("subscription.renewed", n.id, n.checkoutId!), true);
    expect((await getNumber(db, n.id, customer.id))!.status).toBe("active");

    await handleWebhook(db, hasos, webhook("subscription.cancelled", n.id, n.checkoutId!), true);
    const cancelled = (await getNumber(db, n.id, customer.id))!;
    expect(cancelled.status).toBe("cancelled");
    expect(hasos.revoked).toEqual([`tok_${active.hasosInstanceId}`]);
    expect(await dialerToken(hasos, cancelled)).toBeNull();

    // A late "renewed" can't revive a cancelled number.
    await handleWebhook(db, hasos, webhook("subscription.renewed", n.id, n.checkoutId!), true);
    expect((await getNumber(db, n.id, customer.id))!.status).toBe("cancelled");
  });

  it("ignores forged or mismatched webhooks", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    expect(await handleWebhook(db, hasos, webhook("subscription.completed", n.id, "bill_other"), true)).toBe("ignored");
    expect(await handleWebhook(db, hasos, webhook("subscription.completed", n.id, n.checkoutId!), false)).toBe("ignored");
    expect(await handleWebhook(db, hasos, webhook("checkout.completed", n.id, n.checkoutId!), true)).toBe("ignored");
    expect((await getNumber(db, n.id, customer.id))!.status).toBe("checkout");
    expect(hasos.created).toBe(0);
  });

  it("if Hasos refuses, the number waits and the cron creates it later", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    hasos.failCreate = true;
    await applyEvent(db, hasos, n.id, { kind: "started", subscriptionId: "subs_1", trial: false });
    expect((await getNumber(db, n.id, customer.id))!.hasosInstanceId).toBeNull();
    hasos.failCreate = false;
    expect((await maintenance(db, abacate, hasos)).provisioned).toBe(1);
    expect((await getNumber(db, n.id, customer.id))!.hasosInstanceId).toBe("inst_1");
  });
});

describe("reconcile and maintenance", () => {
  it("polling finds the subscription when the webhook is late", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    expect((await reconcile(db, abacate, hasos, n))!.status).toBe("checkout");
    abacate.subscriptions.set(n.checkoutId!, { id: "subs_9", status: "ACTIVE", method: "CARD", trialEndsAt: new Date(Date.now() + 7 * DAY).toISOString(), checkoutId: n.checkoutId! });
    const after = (await reconcile(db, abacate, hasos, n))!;
    expect(after).toMatchObject({ status: "trial", subscriptionId: "subs_9", hasosInstanceId: "inst_1" });
  });

  it("removes cancelled numbers after the grace period and hides abandoned checkouts", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    await applyEvent(db, hasos, n.id, { kind: "started", subscriptionId: "subs_1", trial: false });
    await applyEvent(db, hasos, n.id, { kind: "cancelled", subscriptionId: "subs_1" });
    expect((await maintenance(db, abacate, hasos)).removed).toBe(0);
    expect((await maintenance(db, abacate, hasos, new Date(Date.now() + 4 * DAY))).removed).toBe(1);
    expect(hasos.deleted).toEqual(["inst_1"]);

    await db.query("UPDATE numbers SET created_at = $1 WHERE id = $2", [new Date(Date.now() - 2 * 3600_000), n.id]);
    await startCheckout(db, abacate, customer);
    expect((await maintenance(db, abacate, hasos, new Date(Date.now() + 2 * DAY))).expired).toBe(1);
    expect(await listNumbers(db, customer.id)).toHaveLength(0);
  });

  it("removing a number cancels the subscription and frees the Hasos number", async () => {
    const { db, customer, abacate, hasos } = await setup();
    await startCheckout(db, abacate, customer);
    const [n] = await listNumbers(db, customer.id);
    const active = (await applyEvent(db, hasos, n.id, { kind: "started", subscriptionId: "subs_1", trial: false }))!;
    await removeNumber(db, abacate, hasos, active);
    expect(abacate.cancelled).toEqual(["subs_1"]);
    expect(hasos.deleted).toEqual(["inst_1"]);
    expect(await listNumbers(db, customer.id)).toHaveLength(0);
  });
});
