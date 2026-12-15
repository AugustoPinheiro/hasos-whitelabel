import { notFound, redirect } from "next/navigation";
import { CreditCard, Lock } from "lucide-react";
import { DEMO } from "@/lib/demo";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { applyEvent, getNumber } from "@/lib/numbers";
import { getHasos } from "@/lib/services";
import { brand, formatBRL, pricing } from "@/lib/config";

/** Demo only: stands in for AbacatePay's hosted checkout. 404 outside demo mode. */
export default async function DemoCheckout({ searchParams }: { searchParams: Promise<{ numero?: string }> }) {
  if (!DEMO) notFound();
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), (await searchParams).numero ?? "", customer.id);
  if (!number) notFound();

  async function pay() {
    "use server";
    if (!DEMO) return;
    await applyEvent(getDb(), getHasos(), number!.id, { kind: "started", subscriptionId: `subs_demo_${number!.id}`, trial: number!.withTrial });
    redirect(`/painel/numeros/${number!.id}?pagamento=ok`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="border-b border-border px-6 py-5">
          <p className="text-[12px] font-medium text-muted">Assinatura · {brand.name}</p>
          <p className="mt-1 text-[22px] font-semibold">{number.withTrial ? `${pricing.trialDays} dias grátis` : `${formatBRL(pricing.numberCents)}/mês`}</p>
          {number.withTrial ? <p className="text-[13px] text-muted">Depois {formatBRL(pricing.numberCents)}/mês · nada é cobrado hoje</p> : null}
        </div>
        <form action={pay} className="space-y-3 px-6 py-6">
          {["Nome no cartão|Ana Souza", "Número do cartão|4242 4242 4242 4242", "Validade|12/30", "CVV|123", "CPF|123.456.789-09"].map((f) => {
            const [label, value] = f.split("|");
            return (
              <label key={label} className="block text-[12.5px] font-medium text-muted">{label}
                <input readOnly defaultValue={value} className="mt-1 h-10 w-full rounded-md border border-border-strong px-3 font-mono text-[14px] text-foreground" />
              </label>
            );
          })}
          <button className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#16a34a] text-[15px] font-semibold text-white">
            <CreditCard size={16} /> {number.withTrial ? "Começar teste grátis" : "Assinar"}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[11.5px] text-muted"><Lock size={12} /> Página de demonstração. Nenhum pagamento é feito.</p>
        </form>
      </div>
    </main>
  );
}
