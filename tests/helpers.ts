import { newDb } from "pg-mem";
import { migrate, type Db } from "@/lib/db";
import { HasosError, type HasosApi } from "@/lib/hasos";
import type { AbacatePayApi, Subscription } from "@/lib/abacatepay";

/** In-memory Postgres with the app's schema. */
export async function testDb(): Promise<Db> {
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool() as unknown as Db;
  await migrate(db);
  return db;
}

export async function seedCustomer(db: Db, id = "cus_1"): Promise<{ id: string; email: string; name: string }> {
  await db.query("INSERT INTO customers (id, email, name, password_hash) VALUES ($1, $2, 'Ana', 'x')", [id, `${id}@exemplo.com`]);
  return { id, email: `${id}@exemplo.com`, name: "Ana" };
}

/** Hasos stand-in that records what the app asked for. */
export class FakeHasos implements HasosApi {
  created = 0;
  failCreate = false;
  tokens = new Map<string, string[]>();
  revoked: string[] = [];
  trials: boolean[] = [];
  trialRefused = false;
  async createInstance(opts?: { trial?: boolean }) {
    if (this.failCreate) throw new Error("402 INSUFFICIENT_BALANCE");
    if (opts?.trial && this.trialRefused) throw new HasosError(402, "TRIAL_LIMIT", "limite");
    this.trials.push(opts?.trial === true);
    this.created++;
    return { id: `inst_${this.created}` };
  }
  deleted: string[] = [];
  async deleteInstance(id: string) { this.deleted.push(id); }
  async instance() { return { status: "CONNECTED", phone: "5511999990000" }; }
  async qr() { return { qr: "qr-data", status: "CONNECTING", error: null }; }
  async listTokens(id: string) { return this.tokens.get(id) ?? []; }
  async issueToken(id: string) {
    const token = `tok_${id}`;
    this.tokens.set(id, [token]);
    return token;
  }
  async revokeToken(id: string, token: string) {
    this.revoked.push(token);
    this.tokens.set(id, (this.tokens.get(id) ?? []).filter((t) => t !== token));
  }
  async calls() { return []; }
  async recording() { return { url: "https://example.com/rec.ogg", status: "READY" }; }
  async restart() {}
  async resellerWallet() { return { enabled: true, balanceCents: 100000, activeNumbers: 1, unitCents: 2990 }; }
}

/** AbacatePay stand-in: checkouts and the subscriptions they became. */
export class FakeAbacatePay implements AbacatePayApi {
  devMode = true;
  products: { externalId: string; trialDays: number }[] = [];
  checkouts: { id: string; externalId: string; productId: string; methods: string[] }[] = [];
  subscriptions = new Map<string, Subscription>();
  cancelled: string[] = [];
  async ensureProduct(p: { externalId: string; trialDays: number }) {
    this.products.push(p);
    return `prod_${p.externalId}`;
  }
  async createCustomer() { return "cust_1"; }
  async createCheckout(input: { productId: string; externalId: string; methods: ("CARD" | "PIX")[] }) {
    const id = `bill_${this.checkouts.length + 1}`;
    this.checkouts.push({ id, externalId: input.externalId, productId: input.productId, methods: input.methods });
    return { id, url: `https://pay.abacatepay.com/${id}`, status: "PENDING" };
  }
  async subscriptionOf(checkoutId: string) { return this.subscriptions.get(checkoutId) ?? null; }
  async cancelSubscription(id: string) { this.cancelled.push(id); }
  async portalUrl() { return "https://portal.abacatepay.com/x"; }
}
