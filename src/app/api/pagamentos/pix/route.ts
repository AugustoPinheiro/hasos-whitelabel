import { currentCustomer } from "@/lib/auth";
import { rateLimited, sameOrigin } from "@/lib/security";
import { getDb } from "@/lib/db";
import { brand } from "@/lib/config";
import { startPix } from "@/lib/payments";
import { AbacatePayError } from "@/lib/abacatepay";
import { getAbacatePay } from "@/lib/services";

export async function POST(req: Request) {
  const customer = await currentCustomer();
  if (!sameOrigin(req)) return Response.json({ error: "Origem não permitida." }, { status: 403 });
  if (!customer) return Response.json({ error: "Faça login." }, { status: 401 });
  // Stops card testing and Pix spam: 10 payment attempts per customer per 10 minutes.
  if (rateLimited(`pay:${customer.id}`, 10, 10 * 60 * 1000)) return Response.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });
  const { amountCents } = (await req.json().catch(() => ({}))) as { amountCents?: number };
  try {
    const pix = await startPix(getDb(), getAbacatePay(), customer.id, Number(amountCents), brand.name);
    return Response.json({ id: pix.id, brCode: pix.brCode, brCodeImage: pix.brCodeImage });
  } catch (err) {
    console.error("[pix]", err);
    const message = err instanceof AbacatePayError ? err.message : "Não foi possível gerar o Pix agora.";
    return Response.json({ error: message }, { status: 400 });
  }
}
