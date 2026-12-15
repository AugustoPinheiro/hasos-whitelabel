import { AlertTriangle, BatteryCharging, Lightbulb, Mail, ExternalLink, Smartphone, Sparkles, TrendingUp, Users, Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { formatBRL, pricing } from "@/lib/config";
import { getHasos } from "@/lib/services";
import { biggestLeak, funnel } from "@/lib/funnel";
import { AppShell } from "@/components/AppShell";
import { Badge, Banner, Card, CardHeader, PageHeader, Stat } from "@/components/ui";

export const metadata = { title: "Revenda" };

/** Where the reseller tops up their Hasos balance. */
const HASOS_BILLING_URL = "https://hasos.com.br/billing";

type Row = { id: string; name: string; email: string; created_at: Date; trial: string; active: string; past_due: string; cancelled: string };

export default async function AdminPage() {
  const admin = await requireAdmin();
  const { rows } = await getDb().query<Row>(`
    SELECT c.id, c.name, c.email, c.created_at,
           COUNT(n.id) FILTER (WHERE n.status = 'trial') AS trial,
           COUNT(n.id) FILTER (WHERE n.status = 'active') AS active,
           COUNT(n.id) FILTER (WHERE n.status = 'past_due') AS past_due,
           COUNT(n.id) FILTER (WHERE n.status = 'cancelled') AS cancelled
      FROM customers c
      LEFT JOIN numbers n ON n.customer_id = c.id AND n.deleted_at IS NULL
     GROUP BY c.id ORDER BY c.created_at DESC LIMIT 500`);
  const sum = (k: keyof Row) => rows.reduce((s, r) => s + Number(r[k]), 0);
  const [trial, active, pastDue] = [sum("trial"), sum("active"), sum("past_due")];
  const mrr = (active + pastDue) * pricing.numberCents;
  const wallet = await getHasos().resellerWallet().catch(() => null);
  const steps = await funnel(getDb(), 30);
  const leak = biggestLeak(steps);
  // Signed up in the last 14 days and never started: worth a personal message.
  const { rows: stalled } = await getDb().query<{ id: string; name: string; email: string; created_at: Date; went_to_checkout: boolean }>(`
    SELECT c.id, c.name, c.email, c.created_at, COUNT(n.id) > 0 AS went_to_checkout
      FROM customers c
      LEFT JOIN numbers n ON n.customer_id = c.id
     WHERE c.created_at >= now() - interval '14 days'
     GROUP BY c.id, c.name, c.email, c.created_at
    HAVING COUNT(CASE WHEN n.status <> 'checkout' THEN 1 END) = 0
     ORDER BY c.created_at DESC LIMIT 8`);
  const cost = wallet ? (active + pastDue + trial) * wallet.unitCents : null;
  const conversion = trial + active + pastDue > 0 ? Math.round(((active + pastDue) / (trial + active + pastDue)) * 100) : 0;

  // How long the Hasos balance lasts: from the API when available, else estimated here.
  const commit = wallet?.monthlyCommitCents ?? (wallet ? wallet.activeNumbers * wallet.unitCents : 0);
  const runway = wallet?.runway ?? (wallet ? {
    dueNext30DaysCents: commit,
    shortfallCents: Math.max(0, commit - wallet.balanceCents),
    runsOutAt: null,
    daysLeft: commit > 0 ? Math.floor((wallet.balanceCents / commit) * 30) : null,
    needsTopup: commit > wallet.balanceCents,
  } : null);

  return (
    <AppShell customer={admin}>
      <PageHeader title="Revenda" description="Seus clientes, sua receita e o seu saldo no Hasos." />

      {wallet && runway?.needsTopup ? (
        <Banner
          tone="danger"
          icon={<AlertTriangle size={16} />}
          action={<a href={HASOS_BILLING_URL} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold underline">Recarregar no Hasos <ExternalLink size={13} /></a>}
        >
          <b>Seu saldo no Hasos não cobre os próximos 30 dias.</b> Faltam {formatBRL(runway.shortfallCents)}
          {runway.runsOutAt ? `; ele acaba em ${new Date(runway.runsOutAt).toLocaleDateString("pt-BR")}` : ""}. Sem saldo, os números dos seus clientes são suspensos.
          {wallet.autoRecharge?.enabled ? " A recarga automática está ligada e deve cobrir isso." : ""}
        </Banner>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Receita mensal" value={formatBRL(mrr)} hint={`${active + pastDue} número(s) pagantes`} icon={<TrendingUp size={15} />} />
        <Stat label="Margem mensal" value={cost !== null ? formatBRL(mrr - (active + pastDue) * (wallet?.unitCents ?? 0)) : "—"} hint={wallet ? `custo Hasos de ${formatBRL(wallet.unitCents)} por número` : "conecte a chave do Hasos"} icon={<Wallet size={15} />} />
        <Stat label="Em teste grátis" value={trial} hint={`${conversion}% dos números já pagam`} icon={<Sparkles size={15} />} />
        <Stat label="Clientes" value={rows.length} hint={pastDue ? `${pastDue} com pagamento pendente` : "nenhum pagamento pendente"} icon={<Users size={15} />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Funil dos últimos 30 dias" description="De quem criou conta até quem está pagando." />
          <div className="space-y-3 px-5 py-5">
            {steps.map((st, i) => {
              const top = steps[0].count || 1;
              const pct = Math.round((st.count / top) * 100);
              const prev = i > 0 && steps[i - 1].count > 0 ? Math.round((st.count / steps[i - 1].count) * 100) : null;
              return (
                <div key={st.key}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="font-medium">{st.label}</span>
                    <span className="tabular-nums text-muted"><b className="text-foreground">{st.count}</b>{prev !== null ? ` · ${prev}% da etapa anterior` : ""}</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${steps[0].count ? Math.max(pct, st.count ? 2 : 0) : 0}%`, opacity: 1 - i * 0.18 }} />
                  </div>
                </div>
              );
            })}
            {leak ? (
              <div className="mt-2 flex gap-2.5 rounded-md bg-accent/10 px-3 py-3 text-[13px]">
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-accent" />
                <p><b>Onde você mais perde: {leak.from.label.toLowerCase()} → {leak.to.label.toLowerCase()}</b> ({leak.lost} pessoa{leak.lost === 1 ? "" : "s"}). {leak.tip}</p>
              </div>
            ) : steps[0].count === 0 ? (
              <p className="text-[13px] text-muted">Ninguém criou conta nos últimos 30 dias. Divulgue o link do seu site: cada cadastro aparece aqui.</p>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="Pararam no meio" description="Criaram conta nos últimos 14 dias e ainda não começaram. Uma mensagem sua converte mais que qualquer e-mail automático." />
          {stalled.length ? (
            <ul className="divide-y divide-border">
              {stalled.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{c.name}</span>
                    <span className="block text-[12px] text-muted">{c.went_to_checkout ? "Foi ao pagamento e não concluiu" : "Não ativou nenhum número"} · {new Date(c.created_at).toLocaleDateString("pt-BR")}</span>
                  </span>
                  <a href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Posso te ajudar a começar?")}`} className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-strong px-2.5 py-1.5 text-[12.5px] font-medium hover:bg-surface"><Mail size={13} /> Escrever</a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-5 text-[13px] text-muted">Ninguém parado no meio. 🎉</p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Clientes" description="Os mais recentes primeiro." />
          <div className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead className="border-b border-border text-left text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                <tr><th className="px-5 py-3">Cliente</th><th className="px-3 py-3">Números</th><th className="px-3 py-3 text-right">Paga por mês</th><th className="px-5 py-3 text-right">Desde</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface">
                    <td className="px-5 py-3"><p className="font-medium">{r.name}</p><p className="text-[12px] text-muted">{r.email}</p></td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {Number(r.active) ? <Badge tone="success">{r.active} ativo(s)</Badge> : null}
                        {Number(r.trial) ? <Badge tone="accent">{r.trial} em teste</Badge> : null}
                        {Number(r.past_due) ? <Badge tone="warn">{r.past_due} pendente(s)</Badge> : null}
                        {!Number(r.active) && !Number(r.trial) && !Number(r.past_due) ? <span className="text-muted-2">—</span> : null}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[12.5px]">{formatBRL((Number(r.active) + Number(r.past_due)) * pricing.numberCents)}</td>
                    <td className="px-5 py-3 text-right text-muted">{new Date(r.created_at).toLocaleDateString("pt-BR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Saldo no Hasos" description="Pré-pago: cada número custa por mês para você." />
            {wallet ? (
              <div className="space-y-4 px-5 py-5">
                <p className="text-[30px] font-semibold tracking-tight tabular-nums">{formatBRL(wallet.balanceCents)}</p>
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex justify-between"><dt className="text-muted">Vence nos próximos 30 dias</dt><dd className="font-medium tabular-nums">{formatBRL(runway?.dueNext30DaysCents ?? commit)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Dá para</dt><dd className="font-medium">{runway?.daysLeft == null ? "—" : runway.daysLeft >= 365 ? "mais de 1 ano" : `${runway.daysLeft} dias`}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Números no Hasos</dt><dd className="font-medium">{wallet.activeNumbers}{wallet.trialNumbers ? ` (+${wallet.trialNumbers} em teste)` : ""}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Custo de cada número</dt><dd className="font-medium">{formatBRL(wallet.unitCents)}/mês</dd></div>
                </dl>
                <div className="flex items-center gap-2 rounded-md bg-surface px-3 py-2.5 text-[12.5px]">
                  <BatteryCharging size={15} className={wallet.autoRecharge?.enabled ? "text-accent" : "text-muted"} />
                  {wallet.autoRecharge?.enabled
                    ? <span>Recarga automática ligada{wallet.autoRecharge.card ? ` no cartão final ${wallet.autoRecharge.card.last4}` : ""}.</span>
                    : <span className="text-muted">Recarga automática desligada. Ligue no Hasos para não ficar sem saldo.</span>}
                </div>
                <a href={HASOS_BILLING_URL} target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 rounded-md border border-border-strong py-2 text-[13px] font-medium hover:bg-surface">
                  Recarregar no Hasos <ExternalLink size={13} />
                </a>
              </div>
            ) : (
              <p className="px-5 py-5 text-[13px] text-muted">Não foi possível consultar o Hasos. Confira a HASOS_API_KEY.</p>
            )}
          </Card>
          <Card className="p-5 text-[12.5px] text-muted">
            <p className="flex items-center gap-2 font-medium text-foreground"><Smartphone size={14} /> Como o dinheiro anda</p>
            <p className="mt-2">Seus clientes pagam {formatBRL(pricing.numberCents)}/mês por número na sua conta AbacatePay. O Hasos desconta o custo de cada número do seu saldo pré-pago.</p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
