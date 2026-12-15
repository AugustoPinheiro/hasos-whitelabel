import { newId, type Tx } from "./db";

/** Add money to the wallet and record it. Returns the new balance. */
export async function credit(q: Tx, customerId: string, cents: number, reason: string, ref?: string): Promise<number> {
  const { rows } = await q.query<{ balance_cents: string }>(
    "UPDATE customers SET balance_cents = balance_cents + $1::bigint WHERE id = $2 RETURNING balance_cents",
    [cents, customerId],
  );
  if (!rows[0]) throw new Error(`cliente ${customerId} não existe`);
  await q.query("INSERT INTO ledger (id, customer_id, delta_cents, reason, ref) VALUES ($1, $2, $3, $4, $5)", [
    newId("led"), customerId, cents, reason, ref ?? null,
  ]);
  return Number(rows[0].balance_cents);
}

/**
 * Take money from the wallet only if the balance covers it (checked and
 * changed in one statement, so two charges can't overdraw it). False when short.
 */
export async function debit(q: Tx, customerId: string, cents: number, reason: string, ref?: string): Promise<boolean> {
  const { rows } = await q.query(
    "UPDATE customers SET balance_cents = balance_cents - $1::bigint WHERE id = $2 AND balance_cents >= $1::bigint RETURNING balance_cents",
    [cents, customerId],
  );
  if (!rows[0]) return false;
  await q.query("INSERT INTO ledger (id, customer_id, delta_cents, reason, ref) VALUES ($1, $2, $3, $4, $5)", [
    newId("led"), customerId, -cents, reason, ref ?? null,
  ]);
  return true;
}

export type LedgerEntry = { id: string; deltaCents: number; reason: string; createdAt: Date };

export async function history(q: Tx, customerId: string, limit = 50): Promise<LedgerEntry[]> {
  const { rows } = await q.query<{ id: string; delta_cents: string; reason: string; created_at: Date }>(
    "SELECT id, delta_cents, reason, created_at FROM ledger WHERE customer_id = $1 ORDER BY created_at DESC LIMIT $2",
    [customerId, limit],
  );
  return rows.map((r) => ({ id: r.id, deltaCents: Number(r.delta_cents), reason: r.reason, createdAt: new Date(r.created_at) }));
}
