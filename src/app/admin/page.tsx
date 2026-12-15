import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatBRL, pricing } from "@/lib/config";
import { getHasos } from "@/lib/services";
import { Card, inputClass, secondaryButtonClass } from "@/components/ui";
import PanelLayout from "@/app/painel/layout";
import { addCreditAction } from "@/app/actions/admin";

type Row = { id: string; name: string; email: string; balance_cents: string; numbers: string; suspended: string; created_at: Date };

export default async function AdminPage() {
  await requireAdmin();
  const { rows } = await getDb().query<Row>(`
    SELECT c.id, c.name, c.email, c.balance_cents, c.created_at,
           COUNT(n.id) AS numbers,
           COUNT(n.id) FILTER (WHERE n.suspended) AS suspended
      FROM customers c
      LEFT JOIN numbers n ON n.customer_id = c.id AND n.deleted_at IS NULL AND n.hasos_instance_id IS NOT NULL
     GROUP BY c.id ORDER BY c.created_at DESC LIMIT 500`);
  const hasos = await getHasos().resellerWallet().catch(() => null);
  const totalNumbers = rows.reduce((s, r) => s + Number(r.numbers), 0);
  const revenue = totalNumbers * pricing.numberCents;
  const cost = hasos ? totalNumbers * hasos.unitCents : null;

  return (
    <PanelLayout>
      <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
      <div className="grid gap-4 sm:grid-cols-4">
        <Card><p className="text-sm text-zinc-500">Clientes</p><p className="mt-1 font-mono text-3xl font-bold">{rows.length}</p></Card>
        <Card><p className="text-sm text-zinc-500">Números ativos</p><p className="mt-1 font-mono text-3xl font-bold">{totalNumbers}</p></Card>
        <Card><p className="text-sm text-zinc-500">Receita a cada {pricing.billingDays} dias</p><p className="mt-1 font-mono text-3xl font-bold">{formatBRL(revenue)}</p></Card>
        <Card>
          <p className="text-sm text-zinc-500">Saldo na Hasos</p>
          <p className="mt-1 font-mono text-3xl font-bold">{hasos ? formatBRL(hasos.balanceCents) : "—"}</p>
          {cost !== null ? <p className="mt-1 text-xs text-zinc-500">Custo dos números: {formatBRL(cost)} · margem {formatBRL(revenue - cost)}</p> : null}
        </Card>
      </div>
      <Card title="Clientes">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-zinc-500">
              <tr><th className="pb-2">Cliente</th><th className="pb-2">Saldo</th><th className="pb-2">Números</th><th className="pb-2">Desde</th><th className="pb-2 text-right">Dar crédito</th></tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5"><p className="font-medium">{r.name}</p><p className="text-xs text-zinc-500">{r.email}</p></td>
                  <td className="py-2.5 font-mono">{formatBRL(Number(r.balance_cents))}</td>
                  <td className="py-2.5">{r.numbers}{Number(r.suspended) > 0 ? <span className="ml-2 text-xs text-red-700">{r.suspended} suspenso(s)</span> : null}</td>
                  <td className="py-2.5 text-zinc-500">{new Date(r.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className="py-2.5">
                    <form action={addCreditAction} className="flex justify-end gap-2">
                      <input type="hidden" name="customerId" value={r.id} />
                      <input name="amount" inputMode="decimal" placeholder="R$" className={`${inputClass} w-24`} />
                      <button className={secondaryButtonClass}>Creditar</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PanelLayout>
  );
}
