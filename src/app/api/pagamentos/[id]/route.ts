import { currentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getPayment, syncPix } from "@/lib/payments";
import { runRenewals } from "@/lib/numbers";
import { getAbacatePay, getHasos } from "@/lib/services";

/** Polled while the Pix screen is open; also asks AbacatePay in case the webhook is late. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const customer = await currentCustomer();
  if (!customer) return Response.json({ error: "Faça login." }, { status: 401 });
  const db = getDb();
  const payment = await getPayment(db, (await params).id, customer.id);
  if (!payment) return Response.json({ error: "Pagamento não encontrado." }, { status: 404 });
  const credited = await syncPix(db, getAbacatePay(), payment).catch(() => null);
  if (credited) await runRenewals(db, getHasos(), { customerId: credited });
  return Response.json({ status: credited ? "paid" : payment.status });
}
