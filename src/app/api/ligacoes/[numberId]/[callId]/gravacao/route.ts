import { currentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getNumber } from "@/lib/numbers";
import { getHasos } from "@/lib/services";

/**
 * Opens a call recording. The call must belong to one of the customer's own
 * numbers: checked against that number's call list before asking Hasos.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ numberId: string; callId: string }> }) {
  const customer = await currentCustomer();
  if (!customer) return new Response("Faça login.", { status: 401 });
  const { numberId, callId } = await params;
  const number = await getNumber(getDb(), numberId, customer.id);
  if (!number?.hasosInstanceId) return new Response("Ligação não encontrada.", { status: 404 });
  const hasos = getHasos();
  const calls = await hasos.calls(number.hasosInstanceId).catch(() => []);
  if (!calls.some((c) => c.id === callId)) return new Response("Ligação não encontrada.", { status: 404 });
  const rec = await hasos.recording(callId).catch(() => null);
  if (!rec?.url) return new Response("A gravação desta ligação não está disponível.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return Response.redirect(rec.url, 302);
}
