import { getDb } from "@/lib/db";
import { maintenance } from "@/lib/numbers";
import { getAbacatePay, getHasos } from "@/lib/services";
import { safeEqual } from "@/lib/security";

/**
 * Hourly housekeeping (see maintenance() in lib/numbers.ts). Call it with
 * `Authorization: Bearer $CRON_SECRET` (Vercel Cron sends it by itself).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "não autorizado" }, { status: 401 });
  }
  const result = await maintenance(getDb(), getAbacatePay(), getHasos());
  console.log("[manutencao]", result);
  return Response.json(result);
}
