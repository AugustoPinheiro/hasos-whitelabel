import QRCode from "qrcode";
import { currentCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getNumber } from "@/lib/numbers";
import { getHasos } from "@/lib/services";

/** Polled by the connect screen: the current QR (as an image) and status. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const customer = await currentCustomer();
  if (!customer) return Response.json({ error: "Faça login." }, { status: 401 });
  const number = await getNumber(getDb(), (await params).id, customer.id);
  if (!number?.hasosInstanceId || !["trial", "active", "past_due"].includes(number.status)) return Response.json({ error: "Número indisponível." }, { status: 404 });
  try {
    const { qr, status, error } = await getHasos().qr(number.hasosInstanceId);
    const image = qr ? await QRCode.toDataURL(qr, { margin: 1, width: 280 }) : null;
    return Response.json({ status, image, error });
  } catch {
    return Response.json({ status: "CONNECTING", image: null, error: null });
  }
}
