import { currentCustomer } from "@/lib/auth";
import { rateLimited, sameOrigin } from "@/lib/security";
import { getDb } from "@/lib/db";
import { payWithCard } from "@/lib/payments";
import { runRenewals } from "@/lib/numbers";
import { getAbacatePay, getHasos } from "@/lib/services";

export async function POST(req: Request) {
  const customer = await currentCustomer();
  if (!sameOrigin(req)) return Response.json({ error: "Origem não permitida." }, { status: 403 });
  if (!customer) return Response.json({ error: "Faça login." }, { status: 401 });
  // Stops card testing and Pix spam: 10 payment attempts per customer per 10 minutes.
  if (rateLimited(`pay:${customer.id}`, 10, 10 * 60 * 1000)) return Response.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { amountCents?: number; token?: string; installments?: number; taxId?: string; cellphone?: string };
  const taxId = String(body.taxId ?? "").trim();
  const cellphone = String(body.cellphone ?? "").trim();
  if (!body.token || !taxId || !cellphone) return Response.json({ error: "Preencha CPF/CNPJ, celular e o cartão." }, { status: 400 });

  const db = getDb();
  // Kept for the next payment, so the customer doesn't type them again.
  await db.query("UPDATE customers SET tax_id = $2, cellphone = $3 WHERE id = $1", [customer.id, taxId, cellphone]);
  try {
    const result = await payWithCard(db, getAbacatePay(), {
      customerId: customer.id,
      amountCents: Number(body.amountCents),
      token: body.token,
      installments: Number(body.installments ?? 1),
      payer: { name: customer.name, email: customer.email, taxId, cellphone },
    });
    if (result.credited) await runRenewals(db, getHasos(), { customerId: customer.id });
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: (err as Error).message || "Pagamento recusado." }, { status: 402 });
  }
}
