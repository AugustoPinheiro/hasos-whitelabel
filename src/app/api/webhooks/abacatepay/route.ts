import { getDb } from "@/lib/db";
import { verifyWebhook } from "@/lib/abacatepay";
import { handleWebhook } from "@/lib/webhook";
import { getAbacatePay, getHasos } from "@/lib/services";

/**
 * AbacatePay webhook (v2). Register in AbacatePay → Integração → Webhooks:
 * URL https://SEU-DOMINIO/api/webhooks/abacatepay, the same secret as
 * ABACATEPAY_WEBHOOK_SECRET, and the subscription.* events.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 256 * 1024) return Response.json({ error: "grande demais" }, { status: 413 });
  const genuine = verifyWebhook(
    raw,
    {
      secret: req.headers.get("x-webhook-secret") ?? new URL(req.url).searchParams.get("webhookSecret"),
      signature: req.headers.get("x-webhook-signature"),
    },
    process.env.ABACATEPAY_WEBHOOK_SECRET ?? "",
  );
  if (!genuine) return Response.json({ error: "assinatura inválida" }, { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return Response.json({ error: "json inválido" }, { status: 400 });
  }
  // A failure here returns 500 so AbacatePay retries the delivery.
  const outcome = await handleWebhook(getDb(), getHasos(), payload as never, getAbacatePay().devMode);
  return Response.json({ ok: true, outcome });
}
