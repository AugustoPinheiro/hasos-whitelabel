import { describe, expect, it } from "vitest";
import { addNumber, dialerToken, listNumbers, runRenewals } from "@/lib/numbers";
import { pricing } from "@/lib/config";
import { balanceOf, FakeHasos, seedCustomer, testDb } from "./helpers";

const DAY = 24 * 60 * 60 * 1000;
const PRICE = pricing.numberCents;

describe("adding a number", () => {
  it("charges the first period and creates it in Hasos", async () => {
    const db = await testDb();
    const id = await seedCustomer(db, "cus_1", PRICE);
    const hasos = new FakeHasos();
    const n = await addNumber(db, hasos, id);
    expect(n.hasosInstanceId).toBe("inst_1");
    expect(await balanceOf(db, id)).toBe(0);
  });

  it("needs the balance first", async () => {
    const db = await testDb();
    const id = await seedCustomer(db, "cus_1", PRICE - 1);
    await expect(addNumber(db, new FakeHasos(), id)).rejects.toThrow(/Saldo insuficiente/);
  });

  it("refunds when Hasos refuses, and leaves no number behind", async () => {
    const db = await testDb();
    const id = await seedCustomer(db, "cus_1", PRICE);
    const hasos = new FakeHasos();
    hasos.failCreate = true;
    await expect(addNumber(db, hasos, id)).rejects.toThrow(/voltou para a sua carteira/);
    expect(await balanceOf(db, id)).toBe(PRICE);
    expect(await listNumbers(db, id)).toEqual([]);
  });
});

describe("renewals", () => {
  it("renews back-to-back while there's money", async () => {
    const db = await testDb();
    const id = await seedCustomer(db, "cus_1", PRICE * 2);
    const n = await addNumber(db, new FakeHasos(), id);
    const r = await runRenewals(db, new FakeHasos(), { now: new Date(n.paidUntil.getTime() + 1000) });
    expect(r).toEqual({ renewed: 1, suspended: 0, reactivated: 0 });
    const [after] = await listNumbers(db, id);
    expect(after.paidUntil.getTime()).toBe(n.paidUntil.getTime() + pricing.billingDays * DAY);
  });

  it("suspends without money, cuts the dialer, and reactivates after a top-up", async () => {
    const db = await testDb();
    const id = await seedCustomer(db, "cus_1", PRICE);
    const hasos = new FakeHasos();
    const n = await addNumber(db, hasos, id);
    expect(await dialerToken(hasos, n)).toBe("tok_inst_1");

    const later = new Date(n.paidUntil.getTime() + 1000);
    expect(await runRenewals(db, hasos, { now: later })).toEqual({ renewed: 0, suspended: 1, reactivated: 0 });
    expect(hasos.revoked).toEqual(["tok_inst_1"]);
    const [suspended] = await listNumbers(db, id);
    expect(suspended.suspended).toBe(true);
    expect(await dialerToken(hasos, suspended)).toBeNull();

    // Running again doesn't charge or revoke twice.
    expect(await runRenewals(db, hasos, { now: later })).toEqual({ renewed: 0, suspended: 0, reactivated: 0 });

    await db.query("UPDATE customers SET balance_cents = $1 WHERE id = $2", [PRICE, id]);
    expect(await runRenewals(db, hasos, { customerId: id, now: later })).toEqual({ renewed: 0, suspended: 0, reactivated: 1 });
    const [back] = await listNumbers(db, id);
    expect(back.suspended).toBe(false);
    expect(back.paidUntil.getTime()).toBe(later.getTime() + pricing.billingDays * DAY);
  });
});
