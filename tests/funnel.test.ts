import { describe, expect, it } from "vitest";
import { biggestLeak, funnel } from "@/lib/funnel";
import { testDb } from "./helpers";

describe("funil da revenda", () => {
  it("counts customers per step, only recent sign-ups, and finds the leak", async () => {
    const db = await testDb();
    const now = new Date("2026-12-15T12:00:00Z");
    const recent = new Date("2026-12-10T12:00:00Z");
    const old = new Date("2026-10-01T12:00:00Z");
    const add = (id: string, at: Date) => db.query("INSERT INTO customers (id, email, name, password_hash, created_at) VALUES ($1, $2, 'X', 'x', $3)", [id, `${id}@x.com`, at]);
    const num = (id: string, cus: string, status: string) => db.query("INSERT INTO numbers (id, customer_id, status) VALUES ($1, $2, $3)", [id, cus, status]);
    for (const id of ["a", "b", "c", "d", "e"]) await add(id, recent);
    await add("velho", old);
    await num("n1", "a", "active");
    await num("n2", "a", "trial"); // same customer counted once
    await num("n3", "b", "trial");
    await num("n4", "c", "checkout");
    await num("n5", "velho", "active"); // signed up before the window

    const steps = await funnel(db, 30, now);
    expect(steps.map((s) => s.count)).toEqual([5, 3, 2, 1]);
    const leak = biggestLeak(steps)!;
    expect(leak.from.key).toBe("signup");
    expect(leak.to.key).toBe("checkout");
    expect(leak.lost).toBe(2);
    expect(leak.tip).toMatch(/WhatsApp/);
  });

  it("no leak when nobody signed up", async () => {
    const db = await testDb();
    expect(biggestLeak(await funnel(db))).toBeNull();
  });
});
