import type { Db } from "./db";
import { appUrl, brand, formatBRL, pricing } from "./config";

/**
 * Transactional e-mails sent with Resend (https://resend.com), in your brand.
 * Without RESEND_API_KEY nothing is sent (handy in development). Each e-mail
 * has a key and goes out at most once, even when a webhook repeats.
 */

export type EmailKind = "welcome" | "trial_started" | "trial_ending" | "trial_converted" | "subscription_active" | "payment_failed" | "cancelled" | "checkout_abandoned" | "password_reset";

type Message = { subject: string; title: string; body: string[]; cta?: { label: string; href: string } };

const days = (n: number) => (n === 1 ? "1 dia" : `${n} dias`);

export function message(kind: EmailKind, data: { name: string; date?: Date; daysLeft?: number; url?: string }): Message {
  const first = data.name.split(" ")[0];
  const price = formatBRL(pricing.numberCents);
  const when = data.date?.toLocaleDateString("pt-BR") ?? "";
  const panel = `${appUrl()}/painel`;
  switch (kind) {
    case "welcome":
      return {
        subject: `Bem-vindo à ${brand.name}`,
        title: `Que bom ter você aqui, ${first}!`,
        body: [
          `Com a ${brand.name} você liga e atende pelo seu WhatsApp direto do computador, sem chip novo e sem aparelho extra.`,
          pricing.trialDays > 0
            ? `Comece agora o seu teste grátis de ${days(pricing.trialDays)}: você conecta o número em um minuto e só paga se continuar.`
            : "Ative o seu número e conecte o WhatsApp em um minuto.",
        ],
        cta: { label: pricing.trialDays > 0 ? "Começar teste grátis" : "Ativar meu número", href: panel },
      };
    case "trial_started":
      return {
        subject: `Seu teste grátis começou`,
        title: `${days(pricing.trialDays)} para ligar à vontade`,
        body: [
          "Seu teste grátis está ativo. Agora é só conectar o seu WhatsApp escaneando o QR Code no painel.",
          `Nada foi cobrado hoje. Em ${when}, se você continuar, começa a assinatura de ${price}/mês no cartão cadastrado. Você pode cancelar antes disso, sem custo.`,
        ],
        cta: { label: "Conectar meu WhatsApp", href: panel },
      };
    case "trial_ending":
      return {
        subject: `Seu teste grátis acaba em ${days(data.daysLeft ?? 2)}`,
        title: "Seu teste está quase no fim",
        body: [
          `Em ${when} o seu teste termina e a assinatura de ${price}/mês começa sozinha, no cartão cadastrado. Você não precisa fazer nada para continuar ligando.`,
          "Se preferir não continuar, cancele antes dessa data pela página Assinatura e nada será cobrado.",
        ],
        cta: { label: "Ver minha assinatura", href: `${panel}/assinatura` },
      };
    case "password_reset":
      return {
        subject: `Redefinir sua senha da ${brand.name}`,
        title: "Vamos criar uma senha nova",
        body: [
          `Alguém (provavelmente você) pediu para redefinir a senha da sua conta na ${brand.name}. O link abaixo vale por 1 hora e só pode ser usado uma vez.`,
          "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
        ],
        cta: { label: "Criar nova senha", href: data.url ?? `${appUrl()}/entrar` },
      };
    case "trial_converted":
      return {
        subject: "Seu teste acabou e sua assinatura está ativa",
        title: `Tudo certo, ${first}!`,
        body: [`O teste grátis terminou e a sua assinatura de ${price}/mês começou. Seu número continua funcionando normalmente.`, "Os recibos ficam na página Assinatura."],
        cta: { label: "Abrir o painel", href: panel },
      };
    case "subscription_active":
      return {
        subject: "Pagamento confirmado: seu número está ativo",
        title: "Pagamento confirmado",
        body: [`Sua assinatura de ${price}/mês está ativa. Conecte o seu WhatsApp pelo QR Code no painel para começar a ligar.`],
        cta: { label: "Conectar meu WhatsApp", href: panel },
      };
    case "payment_failed":
      return {
        subject: "Não conseguimos cobrar sua assinatura",
        title: "Atualize seu pagamento",
        body: [
          "A cobrança da sua assinatura não foi aprovada. Vamos tentar de novo nos próximos dias, e seu número continua funcionando enquanto isso.",
          "Para não perder o número, confira o cartão na página Assinatura → Cartão e faturas.",
        ],
        cta: { label: "Atualizar cartão", href: `${panel}/assinatura` },
      };
    case "cancelled":
      return {
        subject: "Sua assinatura foi cancelada",
        title: "Assinatura cancelada",
        body: [
          `A assinatura do seu número foi cancelada e as ligações foram desativadas. O número será removido em ${days(pricing.graceDays)}.`,
          "Mudou de ideia? É só adicionar um número de novo no painel.",
        ],
        cta: { label: "Abrir o painel", href: panel },
      };
    case "checkout_abandoned":
      return {
        subject: pricing.trialDays > 0 ? "Seu teste grátis está esperando" : "Falta pouco para ativar seu número",
        title: "Faltou só um passo",
        body: [
          pricing.trialDays > 0
            ? `Você começou a ativar o seu teste grátis de ${days(pricing.trialDays)}, mas não concluiu. Leva menos de um minuto e nada é cobrado hoje.`
            : "Você começou a ativar o seu número, mas não concluiu o pagamento.",
        ],
        cta: { label: "Concluir agora", href: data.url ?? panel },
      };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function renderHtml(m: Message): string {
  const color = brand.color;
  const logo = brand.logoUrl
    ? `<img src="${esc(brand.logoUrl)}" alt="${esc(brand.name)}" height="32" style="height:32px">`
    : `<span style="font-size:18px;font-weight:700;color:#0a0a0b">${esc(brand.name)}</span>`;
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0a0a0b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e8e8ec;border-radius:12px">
<tr><td style="padding:28px 32px 8px">${logo}</td></tr>
<tr><td style="padding:8px 32px 0"><h1 style="margin:16px 0 8px;font-size:22px;line-height:1.3">${esc(m.title)}</h1>
${m.body.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3f3f46">${esc(p)}</p>`).join("")}</td></tr>
${m.cta ? `<tr><td style="padding:8px 32px 28px"><a href="${esc(m.cta.href)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px">${esc(m.cta.label)}</a></td></tr>` : ""}
<tr><td style="padding:18px 32px;border-top:1px solid #e8e8ec;font-size:12px;color:#71717a">${esc(brand.name)}${brand.supportEmail ? ` · Dúvidas? <a href="mailto:${esc(brand.supportEmail)}" style="color:#71717a">${esc(brand.supportEmail)}</a>` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Whether e-mails can go out (password reset depends on it). */
export const emailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;

export async function sendEmail(
  db: Db, key: string, kind: EmailKind, to: { email: string; name: string }, data: { date?: Date; daysLeft?: number; url?: string } = {},
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;
  // Claim the key first: a concurrent duplicate sees the row and stops.
  // (the primary key turns a concurrent duplicate into an error).
  const { rows: sent } = await db.query("SELECT key FROM emails_sent WHERE key = $1", [key]);
  if (sent.length) return false;
  try {
    await db.query("INSERT INTO emails_sent (key) VALUES ($1)", [key]);
  } catch {
    return false;
  }
  const m = message(kind, { name: to.name, ...data });
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "idempotency-key": key.slice(0, 256) },
      body: JSON.stringify({ from, to: [to.email], subject: m.subject, html: renderHtml(m), ...(brand.supportEmail ? { reply_to: brand.supportEmail } : {}) }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    return true;
  } catch (err) {
    // Release the key so a later run can try again.
    await db.query("DELETE FROM emails_sent WHERE key = $1", [key]);
    console.error(`[email] ${kind} para ${to.email}:`, err);
    return false;
  }
}

/** E-mail for a number's status change (called by applyEvent). */
export async function notifyStatusChange(
  db: Db, numberId: string, prev: string, next: string, extra: { trialEndsAt?: Date | null; failedKey?: string },
): Promise<void> {
  if (prev === next && next !== "past_due") return;
  const { rows } = await db.query<{ email: string; name: string }>(
    "SELECT c.email, c.name FROM numbers n JOIN customers c ON c.id = n.customer_id WHERE n.id = $1",
    [numberId],
  );
  const to = rows[0];
  if (!to) return;
  if (next === "trial") await sendEmail(db, `trial_started:${numberId}`, "trial_started", to, { date: extra.trialEndsAt ?? undefined });
  else if (next === "active" && prev === "trial") await sendEmail(db, `trial_converted:${numberId}`, "trial_converted", to);
  else if (next === "active" && prev === "checkout") await sendEmail(db, `active:${numberId}`, "subscription_active", to);
  else if (next === "past_due") await sendEmail(db, `failed:${numberId}:${extra.failedKey ?? new Date().toISOString().slice(0, 10)}`, "payment_failed", to);
  else if (next === "cancelled") await sendEmail(db, `cancelled:${numberId}`, "cancelled", to);
}
