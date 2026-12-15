import { newId, tx, type Db } from "./db";
import { credit, debit } from "./wallet";
import { pricing } from "./config";
import { HasosError, type HasosApi } from "./hasos";

export type NumberRow = {
  id: string;
  customerId: string;
  hasosInstanceId: string | null;
  paidUntil: Date;
  suspended: boolean;
  createdAt: Date;
};

type Row = { id: string; customer_id: string; hasos_instance_id: string | null; paid_until: Date; suspended: boolean; created_at: Date };

const toNumber = (r: Row): NumberRow => ({
  id: r.id, customerId: r.customer_id, hasosInstanceId: r.hasos_instance_id,
  paidUntil: new Date(r.paid_until), suspended: r.suspended, createdAt: new Date(r.created_at),
});

const DAY_MS = 24 * 60 * 60 * 1000;
const periodFrom = (start: Date) => new Date(start.getTime() + pricing.billingDays * DAY_MS);

export class NumberError extends Error {}

export async function listNumbers(db: Db, customerId: string): Promise<NumberRow[]> {
  const { rows } = await db.query<Row>(
    "SELECT * FROM numbers WHERE customer_id = $1 AND deleted_at IS NULL AND hasos_instance_id IS NOT NULL ORDER BY created_at",
    [customerId],
  );
  return rows.map(toNumber);
}

export async function getNumber(db: Db, id: string, customerId: string): Promise<NumberRow | null> {
  const { rows } = await db.query<Row>(
    "SELECT * FROM numbers WHERE id = $1 AND customer_id = $2 AND deleted_at IS NULL AND hasos_instance_id IS NOT NULL",
    [id, customerId],
  );
  return rows[0] ? toNumber(rows[0]) : null;
}

/**
 * Add a number: charge the first period from the wallet, then create it in
 * Hasos. If Hasos refuses (e.g. the reseller's own Hasos balance is short), the
 * charge is refunded and nothing is left behind.
 */
export async function addNumber(db: Db, hasos: HasosApi, customerId: string, now = new Date()): Promise<NumberRow> {
  const id = newId("num");
  const charged = await tx(db, async (q) => {
    if (!(await debit(q, customerId, pricing.numberCents, "número", id))) return false;
    await q.query("INSERT INTO numbers (id, customer_id, paid_until) VALUES ($1, $2, $3)", [id, customerId, periodFrom(now)]);
    return true;
  });
  if (!charged) throw new NumberError("Saldo insuficiente. Recarregue a carteira para adicionar um número.");

  try {
    const instance = await hasos.createInstance();
    const { rows } = await db.query<Row>("UPDATE numbers SET hasos_instance_id = $2 WHERE id = $1 RETURNING *", [id, instance.id]);
    return toNumber(rows[0]);
  } catch (err) {
    await tx(db, async (q) => {
      await q.query("UPDATE numbers SET deleted_at = now() WHERE id = $1", [id]);
      await credit(q, customerId, pricing.numberCents, "estorno de número", id);
    });
    console.error(`[numbers] Hasos recusou criar o número ${id}:`, err instanceof HasosError ? `${err.status} ${err.code} ${err.message}` : err);
    throw new NumberError("Não foi possível criar o número agora. O valor voltou para a sua carteira. Tente novamente mais tarde.");
  }
}

/** Remove a number for good (disconnects WhatsApp). The current period isn't refunded. */
export async function removeNumber(db: Db, hasos: HasosApi, number: NumberRow): Promise<void> {
  if (number.hasosInstanceId) await hasos.deleteInstance(number.hasosInstanceId);
  await db.query("UPDATE numbers SET deleted_at = now() WHERE id = $1", [number.id]);
}

/** Cut the dialer off: revoke every device token of the number. */
async function revokeAccess(hasos: HasosApi, instanceId: string): Promise<void> {
  for (const token of await hasos.listTokens(instanceId)) await hasos.revokeToken(instanceId, token);
}

/**
 * Device token for the dialer, only while the number is paid. Reuses the
 * existing one so tokens don't pile up in Hasos.
 */
export async function dialerToken(hasos: HasosApi, number: NumberRow): Promise<string | null> {
  if (number.suspended || !number.hasosInstanceId) return null;
  const [existing] = await hasos.listTokens(number.hasosInstanceId);
  return existing ?? hasos.issueToken(number.hasosInstanceId);
}

export type RenewalResult = { renewed: number; suspended: number; reactivated: number };

/**
 * Charge every number whose period ended (all customers, or one after a
 * top-up). Paid → a new period; short balance → suspended and its dialer
 * access revoked. A suspended number comes back on the next pass with money.
 * Safe to run as often as you like.
 */
export async function runRenewals(db: Db, hasos: HasosApi, opts: { customerId?: string; now?: Date } = {}): Promise<RenewalResult> {
  const now = opts.now ?? new Date();
  const due = "deleted_at IS NULL AND hasos_instance_id IS NOT NULL AND paid_until <= $1";
  const { rows } = opts.customerId
    ? await db.query<Row>(`SELECT * FROM numbers WHERE customer_id = $2 AND ${due} ORDER BY paid_until`, [now, opts.customerId])
    : await db.query<Row>(`SELECT * FROM numbers WHERE ${due} ORDER BY paid_until`, [now]);
  const result: RenewalResult = { renewed: 0, suspended: 0, reactivated: 0 };
  for (const n of rows.map(toNumber)) {
    // Renew back-to-back; a number that was suspended starts a fresh period now.
    const nextPaidUntil = periodFrom(n.suspended ? now : n.paidUntil);
    const paid = await tx(db, async (q) => {
      if (!(await debit(q, n.customerId, pricing.numberCents, "renovação de número", n.id))) return false;
      await q.query("UPDATE numbers SET paid_until = $2, suspended = false WHERE id = $1", [n.id, nextPaidUntil]);
      return true;
    });
    if (paid) {
      if (n.suspended) result.reactivated++;
      else result.renewed++;
    } else if (!n.suspended) {
      await db.query("UPDATE numbers SET suspended = true WHERE id = $1", [n.id]);
      await revokeAccess(hasos, n.hasosInstanceId as string).catch((err) => console.error(`[renewals] revogar ${n.id}:`, err));
      result.suspended++;
    }
  }
  return result;
}
