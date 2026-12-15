import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { dialerToken, getNumber } from "@/lib/numbers";
import { getHasos } from "@/lib/services";
import { formatBRL, pricing } from "@/lib/config";
import { Alert, Card, StatusBadge } from "@/components/ui";
import { ConnectNumber } from "@/components/ConnectNumber";
import { Dialer } from "@/components/Dialer";
import { removeNumberAction } from "@/app/actions/numbers";

const duration = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "—");

export default async function NumberPage({ params }: { params: Promise<{ id: string }> }) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), (await params).id, customer.id);
  if (!number?.hasosInstanceId) notFound();
  const hasos = getHasos();
  const live = await hasos.instance(number.hasosInstanceId).catch(() => ({ status: "UNKNOWN", phone: "" }));
  const connected = live.status === "CONNECTED";
  const token = connected ? await dialerToken(hasos, number) : null;
  const calls = await hasos.calls(number.hasosInstanceId).catch(() => []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/painel" className="text-sm text-zinc-500 hover:text-zinc-800">← Números</Link>
          <h1 className="mt-1 font-mono text-2xl font-bold">{live.phone ? `+${live.phone}` : "Conectar número"}</h1>
        </div>
        <StatusBadge status={number.suspended ? "suspended" : connected ? "connected" : "pending"} />
      </div>

      {number.suspended ? (
        <Alert>
          Este número está suspenso por falta de saldo. <Link href="/painel/carteira" className="font-semibold underline">Recarregue a carteira</Link>{" "}
          ({formatBRL(pricing.numberCents)}) e ele volta na hora.
        </Alert>
      ) : connected && token ? (
        <Card title="Discador"><Dialer token={token} /></Card>
      ) : (
        <Card title="Conecte o seu WhatsApp"><ConnectNumber numberId={number.id} /></Card>
      )}

      <Card title="Últimas ligações">
        {calls.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma ligação ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-zinc-500">
              <tr><th className="pb-2">Contato</th><th className="pb-2">Tipo</th><th className="pb-2">Quando</th><th className="pb-2 text-right">Duração</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {calls.slice(0, 20).map((c) => (
                <tr key={c.id}>
                  <td className="py-2 font-mono">+{c.peerPhone}</td>
                  <td className="py-2">{c.direction === "OUTGOING" ? "Feita" : "Recebida"}</td>
                  <td className="py-2 text-zinc-500">{new Date(c.startedAt).toLocaleString("pt-BR")}</td>
                  <td className="py-2 text-right font-mono">{duration(c.durationSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Remover número">
        <form action={removeNumberAction} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="id" value={number.id} />
          <p className="text-sm text-zinc-500">Desconecta o WhatsApp e para de cobrar. O período já pago não é devolvido.</p>
          <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Remover</button>
        </form>
      </Card>
    </>
  );
}
