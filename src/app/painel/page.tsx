import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listNumbers } from "@/lib/numbers";
import { formatBRL, pricing } from "@/lib/config";
import { getHasos } from "@/lib/services";
import { Alert, buttonClass, Card, StatusBadge } from "@/components/ui";
import { addNumberAction } from "@/app/actions/numbers";

async function liveStatus(instanceId: string | null): Promise<{ status: string; phone: string }> {
  if (!instanceId) return { status: "CONNECTING", phone: "" };
  return getHasos().instance(instanceId).catch(() => ({ status: "UNKNOWN", phone: "" }));
}

export default async function NumbersPage({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const customer = await requireCustomer();
  const { erro, ok } = await searchParams;
  const numbers = await listNumbers(getDb(), customer.id);
  const live = await Promise.all(numbers.map((n) => liveStatus(n.hasosInstanceId)));
  const canAfford = customer.balanceCents >= pricing.numberCents;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Seus números</h1>
          <p className="text-sm text-zinc-500">
            Cada número custa {formatBRL(pricing.numberCents)} a cada {pricing.billingDays} dias, descontado da carteira.
          </p>
        </div>
        {canAfford ? (
          <form action={addNumberAction}><button className={buttonClass}>+ Adicionar número</button></form>
        ) : (
          <Link href="/painel/carteira" className={buttonClass}>Recarregar para adicionar</Link>
        )}
      </div>
      {erro ? <Alert>{erro}</Alert> : null}
      {ok ? <Alert kind="success">{ok}</Alert> : null}

      {numbers.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <p className="text-lg font-semibold">Nenhum número ainda</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
              {canAfford
                ? "Adicione um número e conecte o seu WhatsApp escaneando um QR Code."
                : `Coloque pelo menos ${formatBRL(pricing.numberCents)} na carteira para adicionar o primeiro número.`}
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {numbers.map((n, i) => {
            const status = n.suspended ? "suspended" : live[i].status === "CONNECTED" ? "connected" : live[i].status === "DISCONNECTED" ? "offline" : "pending";
            return (
              <Link key={n.id} href={`/painel/numeros/${n.id}`} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-[var(--brand)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-semibold">{live[i].phone ? `+${live[i].phone}` : "Número novo"}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {n.suspended ? "Recarregue a carteira para reativar" : `Pago até ${n.paidUntil.toLocaleDateString("pt-BR")}`}
                    </p>
                  </div>
                  <StatusBadge status={status} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
