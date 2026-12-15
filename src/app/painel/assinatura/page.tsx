import Link from "next/link";
import { CreditCard, ShieldCheck } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listNumbers } from "@/lib/numbers";
import { loadLines } from "@/lib/lines";
import { formatPhone } from "@/lib/format";
import { brand, formatBRL, pricing } from "@/lib/config";
import { trialDaysLeft } from "@/lib/status";
import { Badge, Banner, buttonClass, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";
import { portalAction } from "@/app/actions/numbers";

export const metadata = { title: "Assinatura" };

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const customer = await requireCustomer();
  const { erro } = await searchParams;
  const lines = (await loadLines(await listNumbers(getDb(), customer.id))).filter((l) => l.number.status !== "checkout");
  const billed = lines.filter((l) => ["active", "past_due"].includes(l.number.status));
  const trials = lines.filter((l) => l.number.status === "trial");

  return (
    <>
      <PageHeader title="Assinatura" description="Cada número é uma assinatura mensal, cobrada automaticamente." />
      {erro ? <Banner tone="danger">{erro}</Banner> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Mensalidade" value={formatBRL(billed.length * pricing.numberCents)} hint={`${billed.length} número(s) × ${formatBRL(pricing.numberCents)}`} />
        <Stat label="Em teste grátis" value={trials.length} hint={trials[0]?.number.trialEndsAt ? `1ª cobrança em ${trials[0].number.trialEndsAt.toLocaleDateString("pt-BR")}` : "—"} />
        <Stat label="Forma de pagamento" value={<span className="flex items-center gap-2 text-lg"><CreditCard size={18} /> Cartão</span>} hint="Altere em “Cartão e faturas”" />
      </div>
      <Card>
        <CardHeader title="Suas assinaturas" description="Troque o cartão, veja recibos ou cancele pela página segura de pagamento." />
        {lines.length === 0 ? (
          <EmptyState icon={<CreditCard size={18} />} title="Nenhuma assinatura" action={<Link href="/painel/numeros" className={buttonClass()}>Adicionar número</Link>} />
        ) : (
          <ul className="divide-y divide-border">
            {lines.map((l) => {
              const n = l.number;
              const tone = n.status === "active" ? "success" : n.status === "trial" ? "accent" : n.status === "past_due" ? "warn" : "danger";
              const label = n.status === "active" ? "Ativa" : n.status === "trial" ? `Teste · ${trialDaysLeft(n)} dias` : n.status === "past_due" ? "Pagamento pendente" : "Cancelada";
              return (
                <li key={n.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold tabular-nums">{l.phone ? formatPhone(l.phone) : "Número novo"}</p>
                    <p className="text-[12.5px] text-muted">{formatBRL(pricing.numberCents)}/mês{n.status === "trial" && n.trialEndsAt ? ` a partir de ${n.trialEndsAt.toLocaleDateString("pt-BR")}` : ""}</p>
                  </div>
                  <Badge tone={tone} dot>{label}</Badge>
                  {n.status !== "cancelled" && n.subscriptionId ? (
                    <form action={portalAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <button className={buttonClass(n.status === "past_due" ? "primary" : "secondary", "sm")}>Cartão e faturas</button>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <p className="flex items-center gap-2 text-[12.5px] text-muted">
        <ShieldCheck size={14} /> Pagamentos processados com segurança pela AbacatePay. {brand.name} nunca vê o número do seu cartão.
      </p>
    </>
  );
}
