import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, newId, tx, type Db } from "./db";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;
const COOKIE = "session";
const SESSION_DAYS = 30;

export type Customer = {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${(await scryptAsync(password, salt, 64)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const candidate = await scryptAsync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Admins are listed by e-mail in ADMIN_EMAILS (comma-separated). */
export function isAdminEmail(email: string, admins = process.env.ADMIN_EMAILS ?? ""): boolean {
  return admins.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
}

export async function createCustomer(db: Db, input: { name: string; email: string; password: string }): Promise<string> {
  const id = newId("cus");
  await db.query("INSERT INTO customers (id, email, name, password_hash) VALUES ($1, $2, $3, $4)", [
    id, input.email.trim().toLowerCase(), input.name.trim(), await hashPassword(input.password),
  ]);
  return id;
}

export async function findLogin(db: Db, email: string, password: string): Promise<string | null> {
  const { rows } = await db.query<{ id: string; password_hash: string }>(
    "SELECT id, password_hash FROM customers WHERE email = $1",
    [email.trim().toLowerCase()],
  );
  return rows[0] && (await checkPassword(password, rows[0].password_hash)) ? rows[0].id : null;
}

const RESET_MINUTES = 60;

/**
 * "Esqueci minha senha", step 1: a single-use link token for this e-mail, or
 * null when there is no such account. The caller must answer the same either
 * way, so nobody can find out which e-mails have an account.
 */
export async function createPasswordReset(db: Db, email: string, now = new Date()): Promise<{ token: string; customer: { id: string; email: string; name: string } } | null> {
  const { rows } = await db.query<{ id: string; email: string; name: string }>(
    "SELECT id, email, name FROM customers WHERE email = $1",
    [email.trim().toLowerCase()],
  );
  const customer = rows[0];
  if (!customer) return null;
  const token = randomBytes(32).toString("base64url");
  await db.query("INSERT INTO password_resets (token_hash, customer_id, expires_at) VALUES ($1, $2, $3)", [
    sha256(token), customer.id, new Date(now.getTime() + RESET_MINUTES * 60 * 1000),
  ]);
  return { token, customer };
}

/** Whether a reset link is still usable (to show the form or a "link expirado" message). */
export async function resetTokenValid(db: Db, token: string, now = new Date()): Promise<boolean> {
  if (!token) return false;
  const { rows } = await db.query("SELECT 1 FROM password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > $2", [sha256(token), now]);
  return rows.length > 0;
}

/**
 * Step 2: set the new password. Burns this link and every other open link of
 * the account, and signs the account out everywhere (a stolen session dies
 * with the old password). Returns the customer id, or null if the link is
 * invalid, used or expired.
 */
export async function resetPassword(db: Db, token: string, password: string, now = new Date()): Promise<string | null> {
  if (!token) return null;
  const hash = await hashPassword(password);
  return tx(db, async (q) => {
    // Claim the link atomically: of two concurrent uses, only one updates the row.
    const { rows } = await q.query<{ customer_id: string }>(
      "UPDATE password_resets SET used_at = $2 WHERE token_hash = $1 AND used_at IS NULL AND expires_at > $2 RETURNING customer_id",
      [sha256(token), now],
    );
    const customerId = rows[0]?.customer_id;
    if (!customerId) return null;
    await q.query("UPDATE customers SET password_hash = $1 WHERE id = $2", [hash, customerId]);
    await q.query("UPDATE password_resets SET used_at = $2 WHERE customer_id = $1 AND used_at IS NULL", [customerId, now]);
    await q.query("DELETE FROM sessions WHERE customer_id = $1", [customerId]);
    return customerId;
  });
}

/** Start a session: random token in an httpOnly cookie, only its hash in the database. */
export async function startSession(customerId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await getDb().query("INSERT INTO sessions (token_hash, customer_id, expires_at) VALUES ($1, $2, $3)", [sha256(token), customerId, expires]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await getDb().query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  jar.delete(COOKIE);
}

export async function currentCustomer(): Promise<Customer | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { rows } = await getDb().query<{ id: string; email: string; name: string }>(
    `SELECT c.id, c.email, c.name
       FROM sessions s JOIN customers c ON c.id = s.customer_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  const c = rows[0];
  if (!c) return null;
  return { id: c.id, email: c.email, name: c.name, isAdmin: isAdminEmail(c.email) };
}

/** For pages behind login: the customer, or a redirect to /entrar. */
export async function requireCustomer(): Promise<Customer> {
  const customer = await currentCustomer();
  if (!customer) redirect("/entrar");
  return customer;
}

export async function requireAdmin(): Promise<Customer> {
  const customer = await requireCustomer();
  if (!customer.isAdmin) redirect("/painel");
  return customer;
}
