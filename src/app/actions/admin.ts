"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDb, tx } from "@/lib/db";
import { credit } from "@/lib/wallet";
import { runRenewals } from "@/lib/numbers";
import { getHasos } from "@/lib/services";

/** Manual credit (courtesy, payment received outside the app). Admins only. */
export async function addCreditAction(form: FormData) {
  const admin = await requireAdmin();
  const customerId = String(form.get("customerId") ?? "");
  const cents = Math.round(Number(String(form.get("amount") ?? "").replace(",", ".")) * 100);
  if (!customerId || !Number.isInteger(cents) || cents <= 0 || cents > 10_000_000) return;
  const db = getDb();
  await tx(db, (q) => credit(q, customerId, cents, "crédito manual", `admin:${admin.email}`));
  await runRenewals(db, getHasos(), { customerId });
  revalidatePath("/admin");
}
