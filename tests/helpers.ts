import { newDb } from "pg-mem";
import { migrate, type Db } from "@/lib/db";
import type { HasosApi } from "@/lib/hasos";
import type { AbacatePayApi } from "@/lib/abacatepay";

/** In-memory Postgres with the app's schema. */
export async function testDb(): Promise<Db> {
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool() as unknown as Db;
  await migrate(db);
  return db;
}

export async function seedCustomer(db: Db, id = "cus_1", balanceCents = 0): Promise<string> {
  await db.query("INSERT INTO customers (id, email, name, password_hash, balance_cents) VALUES ($1, $2, 'Ana', 'x', $3)", [
    id, `${id}@exemplo.com`, balanceCents,
  ]);
  return id;
}

export async function balanceOf(db: Db, id: string): Promise<number> {
  const { rows } = await db.query<{ balance_cents: string }>("SELECT balance_cents FROM customers WHERE id = $1", [id]);
  return Number(rows[0].balance_cents);
}

/** Hasos stand-in that records what the app asked for. */
export class FakeHasos implements HasosApi {
  created = 0;
  failCreate = false;
  tokens = new Map<string, string[]>();
  revoked: string[] = [];
  async createInstance() {
    if (this.failCreate) throw new Error("402 INSUFFICIENT_BALANCE");
    this.created++;
    return { id: `inst_${this.created}` };
  }
  async deleteInstance() {}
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
  async resellerWallet() { return { enabled: true, balanceCents: 100000, activeNumbers: 1, unitCents: 2990 }; }
}

/** AbacatePay stand-in. */
export class FakeAbacatePay implements AbacatePayApi {
  pixStatus = "PENDING";
  cardStatus = "APPROVED";
  async createPix() {
    return { id: "pix_char_1", status: "PENDING", brCode: "000201...", brCodeBase64: "data:image/png;base64,AA", expiresAt: new Date(Date.now() + 3600_000).toISOString() };
  }
  async checkPix() { return { status: this.pixStatus }; }
  async createCard() {
    if (this.cardStatus === "DECLINED") throw new Error("Não foi possível processar o pagamento com este cartão");
    return { id: "card_1", status: this.cardStatus };
  }
}
