import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Health check for Docker, uptime monitors and load balancers: 200 when the app
 * and its database answer, 503 otherwise. Says nothing else on purpose.
 */
export async function GET() {
  try {
    await getDb().query("SELECT 1");
    return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
