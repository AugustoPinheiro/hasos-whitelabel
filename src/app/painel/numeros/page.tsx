import Link from "next/link";
import { ChevronRight, Plus, Smartphone, Sparkles } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listNumbers, offersTrial } from "@/lib/numbers";
import { loadLines } from "@/lib/lines";
import { formatPhone } from "@/lib/format";
import { formatBRL, pricing } from "@/lib/config";
import { numberBadge, trialDaysLeft } from "@/lib/status";
import { Badge, Banner, buttonClass, Card, EmptyState, PageHeader } from "@/components/ui";
import { startCheckoutAction } from "@/app/actions/numbers";

export const metadata = { title: "Números" };

export default async function NumbersPage({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const customer = await requireCustomer();
  const { erro, ok } = await searchParams;
  const db = getDb();
  const numbers = await listNumbers(db, customer.id);
  const lines = await loadLines(numbers);
  const trial = await offersTrial(db, customer.id);
  const add = (
    <form action={startCheckoutAction}>
      <button className={buttonClass()}>{trial ? <><Sparkles size={16} /> Testar grátis por {pricing.trialDays} dias</> : <><Plus size={16} /> Adicionar número</>}</button>
    </form>
  );

  return (
    <>
      <PageHeader title="Números" description={`${formatBRL(pricing.numberCents)}/mês por número de WhatsApp, com ligações inclusas.`} action={add} />
      {erro ? <Banner tone="danger">{erro}</Banner> : null}
      {ok ? <Banner tone="accent">{ok}</Banner> : null}
      <Card>
        {lines.length === 0 ? (
          <EmptyState icon={<Smartphone size={18} />} title="Nenhum número ainda" action={add}>
            {trial ? `Teste grátis por ${pricing.trialDays} dias. Nada é cobrado hoje.` : "Adicione um número e conecte o seu WhatsApp em um minuto."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-border">
            {lines.map((l) => {
              const badge = numberBadge(l.number, l.connection);
              const days = trialDaysLeft(l.number);
              const sub =
                l.number.status === "checkout" ? "Pagamento não concluído" :
                l.number.status === "trial" ? `Teste grátis · ${days === 1 ? "falta 1 dia" : `faltam ${days} dias`}` :
                l.number.status === "cancelled" ? "Assinatura cancelada" :
                `${formatBRL(pricing.numberCents)}/mês`;
              const href = l.number.status === "checkout" && l.number.checkoutUrl ? l.number.checkoutUrl : `/painel/numeros/${l.number.id}`;
              return (
                <li key={l.number.id}>
                  <Link href={href} className="flex items-center gap-4 px-5 py-4 hover:bg-surface">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-muted"><Smartphone size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14.5px] font-semibold tabular-nums">{l.phone ? formatPhone(l.phone) : l.number.status === "checkout" ? "Concluir pagamento" : "Número novo"}</p>
                      <p className="text-[12.5px] text-muted">{sub}</p>
                    </div>
                    <Badge tone={badge.tone} dot>{badge.label}</Badge>
                    <ChevronRight size={16} className="text-muted-2" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
