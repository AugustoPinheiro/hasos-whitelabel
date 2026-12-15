import Link from "next/link";
import { ArrowRight, Check, Clock, PhoneIncoming, PhoneOutgoing, QrCode, Smartphone, Sparkles } from "lucide-react";
import { requireCustomer } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listNumbers, offersTrial, WORKING } from "@/lib/numbers";
import { answered, fmtDuration, loadCalls, loadLines } from "@/lib/lines";
import { formatPhone } from "@/lib/format";
import { formatBRL, pricing } from "@/lib/config";
import { numberBadge } from "@/lib/status";
import { Badge, buttonClass, Card, CardHeader, EmptyState, PageHeader, Stat } from "@/components/ui";
import { startCheckoutAction } from "@/app/actions/numbers";
import { FunnelTracks } from "@/components/FunnelTracks";

export const metadata = { title: "Painel" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ "bem-vindo"?: string }> }) {
  const customer = await requireCustomer();
  const db = getDb();
  const numbers = await listNumbers(db, customer.id);
  const tracks = <FunnelTracks numbers={numbers} signupId={(await searchParams)["bem-vindo"] === "1" ? customer.id : undefined} />;
  const lines = await loadLines(numbers.filter((n) => n.status !== "checkout"));
  const working = lines.filter((l) => WORKING.includes(l.number.status));
  const connected = working.filter((l) => l.connection === "CONNECTED");
  const firstName = customer.name.split(" ")[0];

  // First steps until there is a connected number.
  if (connected.length === 0) {
    const trial = await offersTrial(db, customer.id);
    const pending = working[0];
    const steps = [
      { done: true, title: "Conta criada", body: "Pronto, você já está dentro." },
      {
        done: working.length > 0,
        title: trial ? `Comece o teste grátis de ${pricing.trialDays} dias` : "Ative o seu número",
        body: trial
          ? `Cadastre o cartão na página segura de pagamento. Nada é cobrado hoje; depois são ${formatBRL(pricing.numberCents)}/mês e você cancela quando quiser.`
          : `${formatBRL(pricing.numberCents)}/mês por número, com ligações inclusas. Cancele quando quiser.`,
      },
      { done: false, title: "Conecte o seu WhatsApp", body: "Escaneie o QR Code com o celular, como no WhatsApp Web." },
      { done: false, title: "Faça a primeira ligação", body: "Pelo discador, direto do navegador." },
    ];
    const current = steps.findIndex((s) => !s.done);
    return (
      <>
        {tracks}
        <PageHeader title={`Olá, ${firstName} 👋`} description="Faltam poucos passos para você ligar pelo WhatsApp direto do computador." />
        <Card>
          <ol className="divide-y divide-border">
            {steps.map((s, i) => (
              <li key={s.title} className={`flex gap-4 px-5 py-5 ${i === current ? "bg-accent-subtle/60" : ""}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${s.done ? "bg-accent text-accent-foreground" : i === current ? "border-2 border-accent text-accent" : "border border-border-strong text-muted"}`}>
                  {s.done ? <Check size={15} strokeWidth={3} /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-[14.5px] font-semibold ${!s.done && i !== current ? "text-muted" : ""}`}>{s.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{s.body}</p>
                  {i === current && i === 1 ? (
                    <form action={startCheckoutAction} className="mt-4">
                      <button className={buttonClass("primary", "lg")}>
                        {trial ? <><Sparkles size={16} /> Começar teste grátis</> : <>Ativar número <ArrowRight size={16} /></>}
                      </button>
                    </form>
                  ) : null}
                  {i === current && i === 2 && pending ? (
                    <Link href={`/painel/numeros/${pending.number.id}`} className={`${buttonClass("primary", "lg")} mt-4`}>
                      <QrCode size={16} /> Conectar agora
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </>
    );
  }

  const calls = await loadCalls(lines);
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const month = calls.filter((c) => new Date(c.startedAt) >= monthStart);
  const minutes = Math.round(month.reduce((s, c) => s + (c.durationSec ?? 0), 0) / 60);
  const rate = month.length ? Math.round((month.filter(answered).length / month.length) * 100) : 0;

  return (
    <>
      {tracks}
      <PageHeader
        title={`Olá, ${firstName} 👋`}
        description="Resumo das suas ligações neste mês."
        action={<Link href="/painel/discador" className={buttonClass()}><PhoneOutgoing size={16} /> Abrir discador</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Ligações no mês" value={month.length} icon={<PhoneOutgoing size={15} />} />
        <Stat label="Minutos falados" value={minutes} icon={<Clock size={15} />} />
        <Stat label="Taxa de atendimento" value={`${rate}%`} hint="ligações com conversa" icon={<PhoneIncoming size={15} />} />
        <Stat label="Números conectados" value={`${connected.length}/${working.length}`} icon={<Smartphone size={15} />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader title="Últimas ligações" action={<Link href="/painel/ligacoes" className="text-[13px] font-medium text-accent">Ver todas</Link>} />
          {calls.length === 0 ? (
            <EmptyState icon={<PhoneOutgoing size={18} />} title="Nenhuma ligação ainda" action={<Link href="/painel/discador" className={buttonClass()}>Fazer a primeira</Link>} />
          ) : (
            <ul className="divide-y divide-border">
              {calls.slice(0, 7).map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full ${answered(c) ? "bg-accent-subtle text-accent" : "bg-danger-subtle text-danger"}`}>
                    {c.direction === "OUTGOING" ? <PhoneOutgoing size={14} /> : <PhoneIncoming size={14} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium tabular-nums">{formatPhone(c.peerPhone)}</p>
                    <p className="text-[12px] text-muted">{c.direction === "OUTGOING" ? "Feita" : "Recebida"} · {new Date(c.startedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</p>
                  </div>
                  <span className="font-mono text-[12.5px] text-muted">{answered(c) ? fmtDuration(c.durationSec) : "Não atendida"}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Seus números" action={<Link href="/painel/numeros" className="text-[13px] font-medium text-accent">Gerenciar</Link>} />
          <ul className="divide-y divide-border">
            {working.map((l) => {
              const badge = numberBadge(l.number, l.connection);
              return (
                <li key={l.number.id}>
                  <Link href={`/painel/numeros/${l.number.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-surface">
                    <span className="text-[13.5px] font-medium tabular-nums">{l.phone ? formatPhone(l.phone) : "Número novo"}</span>
                    <Badge tone={badge.tone} dot>{badge.label}</Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
