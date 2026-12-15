import { getDb } from "@/lib/db";
import { verifyWebhook } from "@/lib/abacatepay";
import { handleWebhookEvent } from "@/lib/payments";
import { runRenewals } from "@/lib/numbers";
import { getHasos } from "@/lib/services";

/**
 * AbacatePay webhook (v2). Register in AbacatePay → Integração → Webhooks:
 * URL https://SEU-DOMINIO/api/webhooks/abacatepay, the same secret as
 * ABACATEPAY_WEBHOOK_SECRET, event transparent.completed.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const url = new URL(req.url);
  const genuine = verifyWebhook(
    raw,
    {
      secret: req.headers.get("x-webhook-secret") ?? url.searchParams.get("webhookSecret"),
      signature: req.headers.get("x-webhook-signature"),
    },
    process.env.ABACATEPAY_WEBHOOK_SECRET ?? "",
  );
  if (!genuine) return Response.json({ error: "assinatura inválida" }, { status: 401 });

  const db = getDb();
  const customerId = await handleWebhookEvent(db, JSON.parse(raw));
  // A top-up brings suspended numbers back right away.
  if (customerId) await runRenewals(db, getHasos(), { customerId }).catch((err) => console.error("[webhook] renovação:", err));
  return Response.json({ ok: true });
}
