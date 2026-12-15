import type { Db } from "./db";

export type FunnelStep = { key: "signup" | "checkout" | "started" | "paying"; label: string; hint: string; count: number };

/**
 * Where the reseller loses people, for customers who signed up in the last
 * `days` days: created an account → went to payment → started (trial or paid)
 * → paying today.
 */
export async function funnel(db: Db, days = 30, now = new Date()): Promise<FunnelStep[]> {
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const { rows } = await db.query<{ signup: string; checkout: string; started: string; paying: string }>(
    `SELECT COUNT(DISTINCT c.id) AS signup,
            COUNT(DISTINCT n.customer_id) AS checkout,
            COUNT(DISTINCT CASE WHEN n.status <> 'checkout' THEN n.customer_id END) AS started,
            COUNT(DISTINCT CASE WHEN n.status IN ('active', 'past_due') THEN n.customer_id END) AS paying
       FROM customers c
       LEFT JOIN numbers n ON n.customer_id = c.id
      WHERE c.created_at >= $1`,
    [since],
  );
  const r = rows[0] ?? { signup: "0", checkout: "0", started: "0", paying: "0" };
  return [
    { key: "signup", label: "Criaram conta", hint: "Nos últimos dias", count: Number(r.signup) },
    { key: "checkout", label: "Foram ao pagamento", hint: "Clicaram para ativar um número", count: Number(r.checkout) },
    { key: "started", label: "Começaram", hint: "Teste grátis ou primeiro pagamento", count: Number(r.started) },
    { key: "paying", label: "Pagando hoje", hint: "Assinatura ativa", count: Number(r.paying) },
  ];
}

/** The step that loses the most people, with a suggestion of what to do. */
export function biggestLeak(steps: FunnelStep[]): { from: FunnelStep; to: FunnelStep; lost: number; tip: string } | null {
  let worst: { from: FunnelStep; to: FunnelStep; lost: number } | null = null;
  for (let i = 1; i < steps.length; i++) {
    const lost = steps[i - 1].count - steps[i].count;
    if (lost > 0 && (!worst || lost > worst.lost)) worst = { from: steps[i - 1], to: steps[i], lost };
  }
  if (!worst) return null;
  const TIPS: Record<FunnelStep["key"], string> = {
    signup: "",
    checkout: "Muita gente cria conta e não ativa o número. Chame essas pessoas no WhatsApp: em geral é dúvida, não falta de interesse.",
    started: "Muita gente vai ao pagamento e não conclui. O e-mail de lembrete já sai sozinho; uma mensagem sua no WhatsApp recupera mais.",
    paying: "Muita gente testa e não continua. Ligue para quem está em teste e ainda não conectou o WhatsApp: quem faz a primeira ligação costuma ficar.",
  };
  return { ...worst, tip: TIPS[worst.to.key] };
}
