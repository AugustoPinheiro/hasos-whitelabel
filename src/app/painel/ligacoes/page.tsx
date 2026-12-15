import { Phone, PhoneIncoming, PhoneOutgoing, Play } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listNumbers } from "@/lib/numbers";
import { answered, fmtDuration, loadCalls, loadLines } from "@/lib/lines";
import { formatPhone } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Ligações" };

export default async function CallsPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const customer = await requireCustomer();
  const { tipo } = await searchParams;
  const lines = await loadLines((await listNumbers(getDb(), customer.id)).filter((n) => n.hasosInstanceId));
  let calls = await loadCalls(lines);
  if (tipo === "feitas") calls = calls.filter((c) => c.direction === "OUTGOING");
  if (tipo === "recebidas") calls = calls.filter((c) => c.direction === "INCOMING");
  if (tipo === "perdidas") calls = calls.filter((c) => !answered(c));
  const tabs = [["", "Todas"], ["feitas", "Feitas"], ["recebidas", "Recebidas"], ["perdidas", "Não atendidas"]];

  return (
    <>
      <PageHeader title="Ligações" description="Histórico de todos os seus números." />
      <div className="flex gap-1 rounded-lg border border-border bg-background p-1 text-[13px] font-medium sm:w-fit">
        {tabs.map(([key, label]) => (
          <a key={key} href={key ? `?tipo=${key}` : "?"} className={`rounded-md px-3 py-1.5 ${((tipo ?? "") === key) ? "bg-accent-subtle text-accent" : "text-muted hover:text-foreground"}`}>{label}</a>
        ))}
      </div>
      <Card>
        {calls.length === 0 ? (
          <EmptyState icon={<Phone size={18} />} title="Nenhuma ligação por aqui" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead className="border-b border-border text-left text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                <tr><th className="px-5 py-3">Contato</th><th className="px-3 py-3">Seu número</th><th className="px-3 py-3">Situação</th><th className="px-3 py-3">Quando</th><th className="px-3 py-3 text-right">Duração</th><th className="px-5 py-3 text-right">Gravação</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {calls.map((c) => (
                  <tr key={`${c.line.number.id}:${c.id}`} className="hover:bg-surface">
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-2.5 font-medium tabular-nums">
                        {c.direction === "OUTGOING" ? <PhoneOutgoing size={14} className="text-muted" /> : <PhoneIncoming size={14} className="text-muted" />}
                        {formatPhone(c.peerPhone)}
                      </span>
                    </td>
                    <td className="px-3 py-3 tabular-nums text-muted">{formatPhone(c.line.phone)}</td>
                    <td className="px-3 py-3">{answered(c) ? <Badge tone="success">Atendida</Badge> : <Badge tone="danger">Não atendida</Badge>}</td>
                    <td className="px-3 py-3 text-muted">{new Date(c.startedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="px-3 py-3 text-right font-mono text-[12.5px]">{fmtDuration(c.durationSec)}</td>
                    <td className="px-5 py-3 text-right">
                      {answered(c) ? (
                        <a href={`/api/ligacoes/${c.line.number.id}/${encodeURIComponent(c.id)}/gravacao`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent">
                          <Play size={13} /> Ouvir
                        </a>
                      ) : <span className="text-muted-2">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
