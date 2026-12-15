/**
 * Fills a local database with demo customers for `npm run demo`.
 * Refuses to run against anything that is not localhost.
 */
import { getDb, migrate } from "../src/lib/db";
import { createCustomer } from "../src/lib/auth";

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("demo-seed só roda num Postgres local (DATABASE_URL em localhost).");
  process.exit(1);
}

const db = getDb();
await migrate(db);
await db.query("TRUNCATE numbers, sessions, customers, emails_sent, settings");

const day = 86_400_000;
type Seed = { phone: string; status: "trial" | "active" | "past_due"; trialDays?: number };
const people: { name: string; email: string; numbers: Seed[]; daysAgo: number }[] = [
  { name: "Ana Souza", email: "ana@demo.local", daysAgo: 40, numbers: [{ phone: "5511940028922", status: "active" }, { phone: "5511955554444", status: "active" }] },
  { name: "Carla Mendes", email: "carla@clinicasorriso.com.br", daysAgo: 21, numbers: [{ phone: "5511987001122", status: "active" }] },
  { name: "Rafael Souza", email: "rafael@imobiliariasol.com.br", daysAgo: 12, numbers: [{ phone: "5521991234455", status: "active" }, { phone: "5521992223344", status: "past_due" }] },
  { name: "Juliana Prado", email: "juliana@escolaviva.com.br", daysAgo: 3, numbers: [{ phone: "5531993216547", status: "trial", trialDays: 4 }] },
  { name: "Marcos Lima", email: "marcos@autopecasml.com.br", daysAgo: 0, numbers: [] },
  { name: "Você (admin)", email: "admin@demo.local", daysAgo: 60, numbers: [] },
];

let i = 0;
for (const p of people) {
  const id = await createCustomer(db, { name: p.name, email: p.email, password: "demo12345" });
  await db.query("UPDATE customers SET created_at = $2, abacate_customer_id = 'cust_demo' WHERE id = $1", [id, new Date(Date.now() - p.daysAgo * day)]);
  for (const n of p.numbers) {
    i++;
    await db.query(
      `INSERT INTO numbers (id, customer_id, status, with_trial, checkout_id, subscription_id, trial_ends_at, hasos_instance_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        `num_demo_${i}`, id, n.status, n.status === "trial", `bill_demo_${i}`, `subs_demo_${i}`,
        n.trialDays ? new Date(Date.now() + n.trialDays * day) : null, `demo_inst_on_${n.phone}`, new Date(Date.now() - p.daysAgo * day),
      ],
    );
  }
}
console.log("Demo pronta. Cliente: ana@demo.local · Revenda: admin@demo.local · senha demo12345");
process.exit(0);
