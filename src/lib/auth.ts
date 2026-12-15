import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, newId, type Db } from "./db";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;
const COOKIE = "session";
const SESSION_DAYS = 30;

export type Customer = {
  id: string;
  email: string;
  name: string;
  taxId: string | null;
  cellphone: string | null;
  balanceCents: number;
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
  const { rows } = await getDb().query<{
    id: string; email: string; name: string; tax_id: string | null; cellphone: string | null; balance_cents: string;
  }>(
    `SELECT c.id, c.email, c.name, c.tax_id, c.cellphone, c.balance_cents
       FROM sessions s JOIN customers c ON c.id = s.customer_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  const c = rows[0];
  if (!c) return null;
  return {
    id: c.id, email: c.email, name: c.name, taxId: c.tax_id, cellphone: c.cellphone,
    balanceCents: Number(c.balance_cents), isAdmin: isAdminEmail(c.email),
  };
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
