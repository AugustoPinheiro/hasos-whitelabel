import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { history } from "@/lib/wallet";
import { listNumbers } from "@/lib/numbers";
import { formatBRL, pricing } from "@/lib/config";
import { Card } from "@/components/ui";
import { TopUp } from "@/components/TopUp";

export default async function WalletPage() {
  const customer = await requireCustomer();
  const db = getDb();
  const [entries, numbers] = await Promise.all([history(db, customer.id), listNumbers(db, customer.id)]);
  const monthly = numbers.length * pricing.numberCents;

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Carteira</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-zinc-500">Saldo</p><p className="mt-1 font-mono text-3xl font-bold">{formatBRL(customer.balanceCents)}</p></Card>
        <Card><p className="text-sm text-zinc-500">Números</p><p className="mt-1 font-mono text-3xl font-bold">{numbers.length}</p></Card>
        <Card>
          <p className="text-sm text-zinc-500">Custo a cada {pricing.billingDays} dias</p>
          <p className="mt-1 font-mono text-3xl font-bold">{formatBRL(monthly)}</p>
        </Card>
      </div>

      <Card title="Adicionar créditos">
        <TopUp
          minCents={pricing.minTopupCents}
          maxInstallments={pricing.maxInstallments}
          payer={{ name: customer.name, email: customer.email, taxId: customer.taxId ?? "", cellphone: customer.cellphone ?? "" }}
          publicKey={process.env.NEXT_PUBLIC_ABACATEPAY_PUBLIC_KEY ?? ""}
        />
      </Card>

      <Card title="Extrato">
        {entries.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma movimentação ainda.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 text-sm">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center justify-between py-2.5">
                <span className="capitalize">{e.reason}</span>
                <span className="flex items-center gap-4">
                  <span className="text-zinc-500">{e.createdAt.toLocaleString("pt-BR")}</span>
                  <span className={`w-28 text-right font-mono font-semibold ${e.deltaCents > 0 ? "text-green-700" : "text-zinc-800"}`}>
                    {e.deltaCents > 0 ? "+" : ""}{formatBRL(e.deltaCents)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
