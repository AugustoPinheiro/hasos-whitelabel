import { describe, expect, it } from "vitest";
import { checkPassword, createCustomer, createPasswordReset, resetPassword, resetTokenValid } from "@/lib/auth";
import { clientIp } from "@/lib/security";
import { testDb } from "./helpers";

const T0 = new Date("2026-12-15T12:00:00Z");
const later = (min: number) => new Date(T0.getTime() + min * 60_000);

async function setup() {
  const db = await testDb();
  const id = await createCustomer(db, { name: "Ana Souza", email: "Ana@Exemplo.com", password: "senha-antiga" });
  await db.query("INSERT INTO sessions (token_hash, customer_id, expires_at) VALUES ('h1', $1, $2)", [id, later(60 * 24)]);
  return { db, id };
}

const hashOf = async (db: Awaited<ReturnType<typeof setup>>["db"], id: string) =>
  (await db.query<{ password_hash: string }>("SELECT password_hash FROM customers WHERE id = $1", [id])).rows[0].password_hash;

describe("esqueci minha senha", () => {
  it("unknown e-mail gets no link (and the caller answers the same)", async () => {
    const { db } = await setup();
    expect(await createPasswordReset(db, "ninguem@exemplo.com", T0)).toBeNull();
  });

  it("a link sets the new password once, burns other links and ends every session", async () => {
    const { db, id } = await setup();
    const a = (await createPasswordReset(db, "  ana@exemplo.com ", T0))!;
    const b = (await createPasswordReset(db, "ana@exemplo.com", T0))!;
    expect(a.customer.id).toBe(id);
    // Only the hash is stored.
    const { rows } = await db.query<{ token_hash: string }>("SELECT token_hash FROM password_resets");
    expect(rows.map((r) => r.token_hash)).not.toContain(a.token);

    expect(await resetTokenValid(db, a.token, later(5))).toBe(true);
    expect(await resetPassword(db, a.token, "senha-nova-123", later(5))).toBe(id);
    expect(await checkPassword("senha-nova-123", await hashOf(db, id))).toBe(true);
    expect(await checkPassword("senha-antiga", await hashOf(db, id))).toBe(false);
    expect((await db.query("SELECT 1 FROM sessions WHERE customer_id = $1", [id])).rows).toHaveLength(0);

    expect(await resetPassword(db, a.token, "outra-senha-999", later(6))).toBeNull();
    expect(await resetPassword(db, b.token, "outra-senha-999", later(6))).toBeNull();
    expect(await checkPassword("senha-nova-123", await hashOf(db, id))).toBe(true);
  });

  it("expires after 1 hour and rejects made-up tokens", async () => {
    const { db, id } = await setup();
    const r = (await createPasswordReset(db, "ana@exemplo.com", T0))!;
    expect(await resetTokenValid(db, r.token, later(61))).toBe(false);
    expect(await resetPassword(db, r.token, "senha-nova-123", later(61))).toBeNull();
    expect(await resetPassword(db, "inventado", "senha-nova-123", later(1))).toBeNull();
    expect(await resetPassword(db, "", "senha-nova-123", later(1))).toBeNull();
    expect(await checkPassword("senha-antiga", await hashOf(db, id))).toBe(true);
  });
});

describe("client IP for rate limits", () => {
  const h = (xff?: string) => new Headers(xff ? { "x-forwarded-for": xff } : {});
  it("takes the address our proxy wrote, not one the client made up", () => {
    expect(clientIp(h("6.6.6.6, 1.2.3.4"), 1)).toBe("1.2.3.4");
    expect(clientIp(h("1.2.3.4"), 1)).toBe("1.2.3.4");
    expect(clientIp(h("6.6.6.6, 1.2.3.4, 10.0.0.1"), 2)).toBe("1.2.3.4");
    expect(clientIp(h("1.2.3.4"), 3)).toBe("1.2.3.4");
    expect(clientIp(h(), 1)).toBe("local");
  });
});
