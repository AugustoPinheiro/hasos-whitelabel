"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { getNumber, NumberError, removeNumber, startCheckout } from "@/lib/numbers";
import { getAbacatePay, getHasos } from "@/lib/services";
import { rateLimited } from "@/lib/security";

const fail = (path: string, message: string) => redirect(`${path}?erro=${encodeURIComponent(message)}`);

/** "Adicionar número" / "Começar teste grátis": off to AbacatePay's checkout. */
export async function startCheckoutAction() {
  const customer = await requireCustomer();
  if (rateLimited(`checkout:${customer.id}`, 10, 10 * 60 * 1000)) fail("/painel/numeros", "Muitas tentativas. Aguarde alguns minutos.");
  let url: string;
  try {
    url = await startCheckout(getDb(), getAbacatePay(), customer);
  } catch (err) {
    console.error("[checkout]", err);
    return fail("/painel/numeros", "Não foi possível abrir o pagamento agora. Tente de novo em instantes.");
  }
  redirect(url);
}

/** AbacatePay's customer portal: change card, invoices, cancel. */
export async function portalAction(form: FormData) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), String(form.get("id")), customer.id);
  const { rows } = await getDb().query<{ abacate_customer_id: string | null }>("SELECT abacate_customer_id FROM customers WHERE id = $1", [customer.id]);
  const abacateCustomer = rows[0]?.abacate_customer_id;
  if (!number?.checkoutId || !abacateCustomer) return fail("/painel/assinatura", "Assinatura não encontrada.");
  let url: string;
  try {
    url = await getAbacatePay().portalUrl(abacateCustomer, number.checkoutId);
  } catch (err) {
    console.error("[portal]", err);
    return fail("/painel/assinatura", "Não foi possível abrir a página de pagamento agora.");
  }
  redirect(url);
}

export async function removeNumberAction(form: FormData) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), String(form.get("id")), customer.id);
  if (!number) return fail("/painel/numeros", "Número não encontrado.");
  try {
    await removeNumber(getDb(), getAbacatePay(), getHasos(), number);
  } catch (err) {
    return fail(`/painel/numeros/${number.id}`, err instanceof NumberError ? err.message : "Não foi possível remover agora.");
  }
  revalidatePath("/painel");
  redirect("/painel/numeros?ok=" + encodeURIComponent("Número removido e assinatura cancelada."));
}

/** Reconnect: asks WhatsApp for a new QR code. */
export async function reconnectAction(form: FormData) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), String(form.get("id")), customer.id);
  if (number?.hasosInstanceId && ["trial", "active", "past_due"].includes(number.status)) {
    await getHasos().restart(number.hasosInstanceId).catch((err) => console.error("[reconnect]", err));
  }
  redirect(`/painel/numeros/${number?.id ?? ""}`);
}
