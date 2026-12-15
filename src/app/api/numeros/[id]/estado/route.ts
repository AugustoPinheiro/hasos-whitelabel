import { currentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getNumber, reconcile } from "@/lib/numbers";
import { getAbacatePay, getHasos } from "@/lib/services";
import { rateLimited } from "@/lib/security";

/** Polled by the "confirming payment" screen; asks AbacatePay in case the webhook is late. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const customer = await currentCustomer();
  if (!customer) return Response.json({ error: "Faça login." }, { status: 401 });
  const db = getDb();
  const number = await getNumber(db, (await params).id, customer.id);
  if (!number) return Response.json({ error: "Número não encontrado." }, { status: 404 });
  if (number.status !== "checkout" || rateLimited(`estado:${customer.id}`, 40, 60_000)) return Response.json({ status: number.status });
  const after = await reconcile(db, getAbacatePay(), getHasos(), number).catch(() => number);
  return Response.json({ status: after?.status ?? number.status });
}
