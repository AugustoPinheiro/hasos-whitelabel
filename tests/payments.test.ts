import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { confirmPayment, handleWebhookEvent, payWithCard, startPix, syncPix, getPayment } from "@/lib/payments";
import { ABACATEPAY_SIGNING_KEY, verifyWebhook } from "@/lib/abacatepay";
import { balanceOf, FakeAbacatePay, seedCustomer, testDb } from "./helpers";

const payer = { name: "Ana", email: "ana@exemplo.com", taxId: "529.982.247-25", cellphone: "11999999999" };

describe("Pix", () => {
  it("credits the wallet once, however many times the payment is reported", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    const abacate = new FakeAbacatePay();
    const pix = await startPix(db, abacate, id, 5000, "Marca");
    expect(pix.brCode).toBeTruthy();

    const event = { event: "transparent.completed", data: { transparent: { id: "pix_char_1", status: "PAID", amount: 5000 } } };
    expect(await handleWebhookEvent(db, event)).toBe(id);
    expect(await handleWebhookEvent(db, event)).toBeNull();
    expect(await confirmPayment(db, "pix_char_1")).toBeNull();
    expect(await balanceOf(db, id)).toBe(5000);
  });

  it("the status poll credits a Pix whose webhook never came", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    const abacate = new FakeAbacatePay();
    const pix = await startPix(db, abacate, id, 5000, "Marca");
    const stored = await getPayment(db, pix.id, id);
    expect(await syncPix(db, abacate, stored!)).toBeNull();
    abacate.pixStatus = "PAID";
    expect(await syncPix(db, abacate, stored!)).toBe(id);
    expect(await balanceOf(db, id)).toBe(5000);
  });

  it("refuses a top-up below the minimum", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    await expect(startPix(db, new FakeAbacatePay(), id, 100, "Marca")).rejects.toThrow(/mínimo/);
  });

  it("never credits more than what was paid", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    await startPix(db, new FakeAbacatePay(), id, 5000, "Marca");
    const short = { event: "transparent.completed", data: { transparent: { id: "pix_char_1", status: "PAID", amount: 100 } } };
    await expect(handleWebhookEvent(db, short)).rejects.toThrow();
    expect(await balanceOf(db, id)).toBe(0);
  });
});

describe("card", () => {
  it("an approved card is credited right away", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    const r = await payWithCard(db, new FakeAbacatePay(), { customerId: id, amountCents: 10000, token: "ctok_1", installments: 1, payer });
    expect(r.credited).toBe(true);
    expect(await balanceOf(db, id)).toBe(10000);
  });

  it("a declined card credits nothing and is marked failed", async () => {
    const db = await testDb();
    const id = await seedCustomer(db);
    const abacate = new FakeAbacatePay();
    abacate.cardStatus = "DECLINED";
    await expect(payWithCard(db, abacate, { customerId: id, amountCents: 10000, token: "ctok_1", installments: 1, payer })).rejects.toThrow();
    const { rows } = await db.query("SELECT status FROM payments");
    expect(rows[0].status).toBe("failed");
    expect(await balanceOf(db, id)).toBe(0);
  });
});

describe("webhook authenticity", () => {
  const body = JSON.stringify({ event: "transparent.completed" });
  const signature = createHmac("sha256", ABACATEPAY_SIGNING_KEY).update(body).digest("base64");

  it("accepts our secret with AbacatePay's signature", () => {
    expect(verifyWebhook(body, { secret: "s3cret", signature }, "s3cret")).toBe(true);
  });

  it("rejects a wrong secret, a forged signature or an altered body", () => {
    expect(verifyWebhook(body, { secret: "outro", signature }, "s3cret")).toBe(false);
    expect(verifyWebhook(body, { secret: "s3cret", signature: "forjada" }, "s3cret")).toBe(false);
    expect(verifyWebhook(`${body} `, { secret: "s3cret", signature }, "s3cret")).toBe(false);
    expect(verifyWebhook(body, { secret: null, signature }, "s3cret")).toBe(false);
  });
});
