import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, PhoneOutgoing, RefreshCw, Trash2 } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { dialerToken, getNumber, WORKING } from "@/lib/numbers";
import { loadCalls, loadLines, fmtDuration, answered } from "@/lib/lines";
import { getHasos } from "@/lib/services";
import { formatBRL, pricing } from "@/lib/config";
import { formatPhone } from "@/lib/format";
import { numberBadge, trialDaysLeft } from "@/lib/status";
import { DEMO } from "@/lib/demo";
import { Badge, Banner, buttonClass, Card, CardHeader } from "@/components/ui";
import { ConnectNumber } from "@/components/ConnectNumber";
import { ConfirmingPayment } from "@/components/ConfirmingPayment";
import { FunnelTracks } from "@/components/FunnelTracks";
import { Dialer } from "@/components/Dialer";
import { portalAction, reconnectAction, removeNumberAction } from "@/app/actions/numbers";

export const metadata = { title: "Número" };

export default async function NumberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string }> }) {
  const customer = await requireCustomer();
  const number = await getNumber(getDb(), (await params).id, customer.id);
  if (!number) notFound();
  const { erro } = await searchParams;
  const [line] = await loadLines([number]);
  const badge = numberBadge(number, line.connection);
  const working = WORKING.includes(number.status) && !!number.hasosInstanceId;
  const connected = working && line.connection === "CONNECTED";
  const token = connected ? await dialerToken(getHasos(), number).catch(() => null) : null;
  const calls = connected ? (await loadCalls([line])).slice(0, 10) : [];

  return (
    <>
      <div>
        <Link href="/painel/numeros" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-foreground"><ArrowLeft size={14} /> Números</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[22px] font-semibold tracking-tight tabular-nums">{line.phone ? formatPhone(line.phone) : "Seu novo número"}</h1>
          <Badge tone={badge.tone} dot>{badge.label}</Badge>
        </div>
      </div>
      {erro ? <Banner tone="danger">{erro}</Banner> : null}
      <FunnelTracks numbers={[number]} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {number.status === "checkout" ? (
            <Card><ConfirmingPayment numberId={number.id} checkoutUrl={number.checkoutUrl} /></Card>
          ) : number.status === "cancelled" ? (
            <Card className="p-6 text-[13.5px] text-muted">
              Este número foi cancelado e as ligações estão desativadas. Para voltar a usar, <Link href="/painel/numeros" className="font-medium text-accent">adicione um número</Link>.
            </Card>
          ) : !working ? (
            <Card className="p-6 text-[13.5px] text-muted">Estamos preparando o seu número. Isso leva poucos segundos; atualize a página.</Card>
          ) : connected && token ? (
            <Card>
              <CardHeader title="Discador" description="Ligue e atenda pelo navegador." />
              <div className="p-5"><Dialer lines={[{ id: number.id, label: formatPhone(line.phone), token }]} demo={DEMO} /></div>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Conecte o seu WhatsApp" description="Leva menos de um minuto." />
              <div className="p-5"><ConnectNumber numberId={number.id} /></div>
            </Card>
          )}

          {connected ? (
            <Card>
              <CardHeader title="Últimas ligações deste número" action={<Link href="/painel/ligacoes" className="text-[13px] font-medium text-accent">Ver todas</Link>} />
              {calls.length === 0 ? (
                <p className="px-5 py-6 text-[13.5px] text-muted">Nenhuma ligação ainda.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {calls.map((c) => (
                    <li key={c.id} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                      <span className="tabular-nums">{formatPhone(c.peerPhone)}</span>
                      <span className="text-muted">{c.direction === "OUTGOING" ? "Feita" : "Recebida"} · {new Date(c.startedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                      <span className="font-mono text-[12.5px] text-muted">{answered(c) ? fmtDuration(c.durationSec) : "—"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Assinatura" />
            <dl className="space-y-3 px-5 py-4 text-[13.5px]">
              <div className="flex justify-between"><dt className="text-muted">Plano</dt><dd className="font-medium">{formatBRL(pricing.numberCents)}/mês</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Situação</dt><dd className="font-medium">
                {number.status === "trial" ? `Teste grátis (${trialDaysLeft(number)} dias)` : number.status === "active" ? "Ativa" : number.status === "past_due" ? "Pagamento pendente" : number.status === "cancelled" ? "Cancelada" : "Aguardando pagamento"}
              </dd></div>
              {number.status === "trial" && number.trialEndsAt ? (
                <div className="flex justify-between"><dt className="text-muted">Primeira cobrança</dt><dd className="font-medium">{number.trialEndsAt.toLocaleDateString("pt-BR")}</dd></div>
              ) : null}
            </dl>
            {number.subscriptionId && number.status !== "cancelled" ? (
              <form action={portalAction} className="border-t border-border px-5 py-4">
                <input type="hidden" name="id" value={number.id} />
                <button className={buttonClass("secondary", "md", "w-full")}><CreditCard size={15} /> Cartão e faturas</button>
              </form>
            ) : null}
          </Card>
          {working ? (
            <Card>
              <CardHeader title="Conexão" />
              <div className="space-y-3 px-5 py-4">
                {connected ? <Link href="/painel/discador" className={buttonClass("secondary", "md", "w-full")}><PhoneOutgoing size={15} /> Abrir discador</Link> : null}
                <form action={reconnectAction}>
                  <input type="hidden" name="id" value={number.id} />
                  <button className={buttonClass("ghost", "md", "w-full")}><RefreshCw size={15} /> Reconectar WhatsApp</button>
                </form>
              </div>
            </Card>
          ) : null}
          {number.status !== "checkout" && number.status !== "cancelled" ? (
            <Card>
              <CardHeader title="Remover número" description="Cancela a assinatura agora e desconecta o WhatsApp. O mês em curso não é devolvido." />
              <form action={removeNumberAction} className="px-5 py-4">
                <input type="hidden" name="id" value={number.id} />
                <button className={buttonClass("danger", "md", "w-full")}><Trash2 size={15} /> Remover e cancelar</button>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
