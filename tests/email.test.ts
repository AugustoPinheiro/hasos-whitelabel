import { afterEach, describe, expect, it, vi } from "vitest";
import { message, renderHtml, sendEmail } from "@/lib/email";
import { testDb } from "./helpers";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("emails", () => {
  it("every kind renders, escaping the customer's name", () => {
    for (const kind of ["welcome", "trial_started", "trial_ending", "trial_converted", "subscription_active", "payment_failed", "cancelled", "checkout_abandoned", "password_reset"] as const) {
      const html = renderHtml(message(kind, { name: "<b>Ana</b> Souza", date: new Date(), daysLeft: 2 }));
      expect(html).not.toContain("<b>Ana</b>");
      expect(html).toContain("<!doctype html>");
    }
  });

  it("sends once per key, and frees the key when Resend fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "Marca <oi@marca.com>");
    const db = await testDb();
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 500 })).mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const to = { email: "ana@x.com", name: "Ana" };
    expect(await sendEmail(db, "welcome:1", "welcome", to)).toBe(false);
    expect(await sendEmail(db, "welcome:1", "welcome", to)).toBe(true);
    expect(await sendEmail(db, "welcome:1", "welcome", to)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does nothing without a Resend key", async () => {
    const db = await testDb();
    expect(await sendEmail(db, "k", "welcome", { email: "a@x.com", name: "A" })).toBe(false);
  });
});
