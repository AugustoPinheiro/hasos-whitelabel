"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { addNumber, getNumber, NumberError, removeNumber } from "@/lib/numbers";
import { getHasos } from "@/lib/services";

export async function addNumberAction() {
  const customer = await requireCustomer();
  let id: string;
  try {
    id = (await addNumber(getDb(), getHasos(), customer.id)).id;
  } catch (err) {
    const message = err instanceof NumberError ? err.message : "Não foi possível adicionar o número agora.";
    redirect(`/painel?erro=${encodeURIComponent(message)}`);
  }
  redirect(`/painel/numeros/${id}`);
}

export async function removeNumberAction(form: FormData) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), String(form.get("id")), customer.id);
  if (number) await removeNumber(getDb(), getHasos(), number);
  revalidatePath("/painel");
  redirect("/painel?ok=" + encodeURIComponent("Número removido."));
}
