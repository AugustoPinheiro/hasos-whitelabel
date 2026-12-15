import { getDb } from "@/lib/db";
import { runRenewals } from "@/lib/numbers";
import { getHasos } from "@/lib/services";
import { safeEqual } from "@/lib/security";

/**
 * Charges numbers whose period ended. Call it every hour with
 * `Authorization: Bearer $CRON_SECRET` (Vercel Cron sends it by itself).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "não autorizado" }, { status: 401 });
  }
  const result = await runRenewals(getDb(), getHasos());
  console.log("[renovar]", result);
  return Response.json(result);
}
