"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { clientIp, rateLimited } from "@/lib/security";
import { sendEmail } from "@/lib/email";
import { getDb } from "@/lib/db";
import { createCustomer, createPasswordReset, endSession, findLogin, resetPassword, startSession } from "@/lib/auth";
import { appUrl } from "@/lib/config";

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
  redirect("/painel?bem-vindo=1");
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

/** "Esqueci minha senha": same answer whether or not the e-mail has an account. */
export async function requestPasswordReset(form: FormData) {
  const email = String(form.get("email") ?? "").trim().slice(0, 200);
  if (!/^\S+@\S+\.\S+$/.test(email)) back("/entrar/esqueci", "Digite um e-mail válido.");
  // Per IP and, tighter, per e-mail: nobody gets their inbox flooded with links.
  const ip = clientIp(await headers());
  const HOUR = 60 * 60 * 1000;
  if (rateLimited(`reset:ip:${ip}`, 10, HOUR)) back("/entrar/esqueci", "Muitas tentativas. Aguarde alguns minutos.");
  if (!rateLimited(`reset:email:${email.toLowerCase()}`, 3, HOUR)) {
    const reset = await createPasswordReset(getDb(), email);
    if (reset) {
      const key = `reset:${createHash("sha256").update(reset.token).digest("hex").slice(0, 32)}`;
      const url = `${appUrl()}/entrar/nova-senha?token=${encodeURIComponent(reset.token)}`;
      await sendEmail(getDb(), key, "password_reset", reset.customer, { url }).catch(() => {});
    }
  }
  redirect(`/entrar/esqueci?enviado=1`);
}

export async function setNewPassword(form: FormData) {
  const token = String(form.get("token") ?? "").slice(0, 200);
  const password = String(form.get("password") ?? "");
  const again = `/entrar/nova-senha?token=${encodeURIComponent(token)}&erro=`;
  if (await tooMany("reset-set")) redirect(again + encodeURIComponent("Muitas tentativas. Aguarde alguns minutos."));
  if (password.length < 8 || password.length > 200) redirect(again + encodeURIComponent("A senha precisa ter de 8 a 200 caracteres."));
  if (password !== String(form.get("confirm") ?? "")) redirect(again + encodeURIComponent("As duas senhas não são iguais."));
  const id = await resetPassword(getDb(), token, password);
  if (!id) back("/entrar/esqueci", "Esse link expirou ou já foi usado. Peça um novo.");
  await startSession(id as string);
  redirect("/painel");
}
