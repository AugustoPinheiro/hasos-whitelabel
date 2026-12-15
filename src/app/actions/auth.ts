"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { clientIp, rateLimited } from "@/lib/security";
import { sendEmail } from "@/lib/email";
import { getDb } from "@/lib/db";
import { createCustomer, endSession, findLogin, startSession } from "@/lib/auth";

const back = (path: string, message: string) => redirect(`${path}?erro=${encodeURIComponent(message)}`);

/** 10 attempts per 15 minutes per IP (and per e-mail on login). */
async function tooMany(kind: string, email = ""): Promise<boolean> {
  const ip = clientIp(await headers());
  const WINDOW = 15 * 60 * 1000;
  return rateLimited(`${kind}:ip:${ip}`, 10, WINDOW) || (!!email && rateLimited(`${kind}:email:${email.toLowerCase()}`, 10, WINDOW));
}

export async function signUp(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (await tooMany("signup")) back("/cadastro", "Muitas tentativas. Aguarde alguns minutos.");
  if (!name || name.length > 120 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200) back("/cadastro", "Preencha nome e um e-mail válido.");
  if (password.length < 8 || password.length > 200) back("/cadastro", "A senha precisa ter de 8 a 200 caracteres.");
  let id: string;
  try {
    id = await createCustomer(getDb(), { name, email, password });
  } catch {
    return back("/cadastro", "Já existe uma conta com esse e-mail.");
  }
  await sendEmail(getDb(), `welcome:${id}`, "welcome", { email: email.toLowerCase(), name }).catch(() => {});
  await startSession(id);
  redirect("/painel");
}

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").slice(0, 200);
  if (await tooMany("login", email)) back("/entrar", "Muitas tentativas. Aguarde alguns minutos.");
  const id = await findLogin(getDb(), email, String(form.get("password") ?? "").slice(0, 200));
  if (!id) back("/entrar", "E-mail ou senha incorretos.");
  await startSession(id as string);
  redirect("/painel");
}

export async function signOut() {
  await endSession();
  redirect("/");
}
