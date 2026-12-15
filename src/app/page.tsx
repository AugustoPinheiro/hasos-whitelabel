import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Briefcase, Building2, Check, Globe, Headphones, HeartPulse, History, MessageCircle, PhoneIncoming, QrCode, ShieldCheck, Smartphone, Sparkles, Store, Users, Wallet } from "lucide-react";
import { brand, formatBRL, pricing } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { buttonClass, Logo } from "@/components/ui";
import { HeroDialer } from "@/components/HeroDialer";
import { ProductPreview } from "@/components/ProductPreview";
import { PriceCalculator } from "@/components/PriceCalculator";
import { WhatsAppCTA } from "@/components/WhatsAppCTA";
import { copy, salesWhatsAppUrl, testimonials } from "@/lib/marketing";

const trial = pricing.trialDays > 0;
const cta = trial ? `Testar grátis por ${pricing.trialDays} dias` : "Começar agora";
// The line under every main button: what happens, how long, what it costs.
const reassurance = trial ? "Leva 30 segundos. Nada é cobrado hoje e você cancela com 1 clique." : "Leva 30 segundos. Sem fidelidade, cancele com 1 clique.";

const STEPS = [
  { icon: Users, title: "Crie sua conta", body: "Só nome, e-mail e senha. Leva 30 segundos." },
  { icon: QrCode, title: "Conecte o WhatsApp", body: "Escaneie o QR Code com o celular, como no WhatsApp Web." },
  { icon: Headphones, title: "Ligue pelo computador", body: "Faça e atenda ligações de voz direto do navegador." },
];

const FEATURES = [
  { icon: Smartphone, title: "Seu número de sempre", body: "Os clientes veem o seu WhatsApp, o mesmo que já conhecem. Sem chip novo." },
  { icon: Globe, title: "Direto do navegador", body: "Nada para instalar. Funciona no Chrome, Edge ou Safari, com fone ou no viva-voz." },
  { icon: PhoneIncoming, title: "Receba ligações", body: "Com o painel aberto, as ligações chegam no computador e você atende com um clique." },
  { icon: History, title: "Histórico e gravações", body: "Todas as ligações num lugar só, com duração e gravação para ouvir depois." },
  { icon: Users, title: "Vários números", body: "Coloque um número para cada vendedor ou setor e acompanhe tudo no mesmo painel." },
  { icon: ShieldCheck, title: "Seguro", body: "Pagamento por cartão processado pela AbacatePay. Seus dados ficam protegidos." },
];

const AUDIENCE = [
  { icon: Briefcase, title: "Times de vendas", body: "Cada vendedor liga do próprio número, e você acompanha as ligações de todos no painel." },
  { icon: HeartPulse, title: "Clínicas e consultórios", body: "Confirme consultas e retorne pacientes pelo WhatsApp que eles já têm salvo." },
  { icon: Building2, title: "Imobiliárias", body: "Retorne o interessado na hora, do computador, sem passar o seu celular pessoal." },
  { icon: Store, title: "Lojas e atendimento", body: "Atenda e retorne clientes pelo computador, com histórico de tudo o que foi falado." },
];

const WHY = [
  { icon: BadgeCheck, title: "O cliente sabe quem é", body: "A ligação chega com o seu nome e a sua foto do WhatsApp, não como um número desconhecido." },
  { icon: MessageCircle, title: "Do jeito que ele já fala com você", body: "Vocês já conversam pelo WhatsApp. Ligar por ele é o caminho mais natural." },
  { icon: Wallet, title: "Sem conta de telefone", body: "As ligações vão pela internet e estão inclusas na mensalidade. Sem tarifa por minuto." },
];

const FAQ = [
  ["Preciso de um chip ou celular novo?", "Não. Você usa o WhatsApp que já tem: o computador vira um aparelho conectado, como no WhatsApp Web."],
  ["O celular precisa ficar ligado?", "Só para conectar pela primeira vez. Depois, as ligações funcionam pelo computador."],
  ...(trial
    ? ([[`Como funciona o teste grátis?`, `Você cadastra o cartão e usa por ${pricing.trialDays} dias sem pagar nada. Se continuar, a assinatura de ${formatBRL(pricing.numberCents)}/mês começa sozinha; se cancelar antes, nada é cobrado.`]] as [string, string][])
    : []),
  ["Posso cancelar quando quiser?", "Sim. Sem multa e sem fidelidade, direto no painel."],
  ["As ligações têm limite?", "As ligações de voz pelo WhatsApp estão inclusas na mensalidade do número."],
  ["Funciona no celular também?", "Sim. O painel e o discador funcionam no navegador do celular, além do computador."],
  ["Posso ter mais de um número?", "Pode. Cada número tem a sua mensalidade, e todos aparecem no mesmo painel."],
  ["Preciso de conhecimento técnico?", "Não. Se você usa o WhatsApp Web, você consegue: é só escanear o QR Code."],
];

export default async function Home() {
  if (await currentCustomer()) redirect("/painel");
  const whatsapp = salesWhatsAppUrl();
  const quotes = testimonials();
  const cut = copy.headline.indexOf(". ");
  const headline = cut > 0 ? [copy.headline.slice(0, cut + 1), copy.headline.slice(cut + 2)] : [copy.headline];
  return (
    <div className="site min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#05070b]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo inverted />
          <nav className="hidden items-center gap-7 text-[13.5px] text-muted md:flex">
            <a href="#como-funciona" className="hover:text-foreground">Como funciona</a>
            <a href="#recursos" className="hover:text-foreground">Recursos</a>
            <a href="#preco" className="hover:text-foreground">Preço</a>
            <a href="#duvidas" className="hover:text-foreground">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/entrar" className="px-3 text-[13.5px] font-medium text-foreground-secondary hover:text-foreground">Entrar</Link>
            <Link href="/cadastro" className={buttonClass("primary", "sm")}>{trial ? "Testar grátis" : "Criar conta"}</Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_60%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-24 pt-20 lg:grid-cols-[1.15fr_1fr] lg:pt-28">
          <div>
            {trial ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[12.5px] font-medium text-accent">
                <Sparkles size={13} /> {pricing.trialDays} dias grátis · cancele quando quiser
              </span>
            ) : null}
            <h1 className="mt-6 text-balance text-[38px] font-semibold leading-[1.08] tracking-tight text-white sm:text-[48px]">
              {/* Two sentences: the problem in white, the answer in the brand color. */}
              {headline[1] ? <>{headline[0]} <span className="text-accent">{headline[1]}</span></> : headline[0]}
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">{copy.subheadline}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/cadastro" className={buttonClass("primary", "lg")}>{cta} <ArrowRight size={17} /></Link>
              {whatsapp ? (
                <WhatsAppCTA href={whatsapp} className={buttonClass("outline", "lg", "border-white/15 text-foreground hover:bg-white/5")}><MessageCircle size={17} /> Falar no WhatsApp</WhatsAppCTA>
              ) : (
                <a href="#como-funciona" className={buttonClass("outline", "lg", "border-white/15 text-foreground hover:bg-white/5")}>Ver como funciona</a>
              )}
            </div>
            <p className="mt-3 text-[13px] text-muted">{reassurance}</p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
              {["Sem instalar nada", "Seu número de sempre", trial ? "Ligações inclusas" : `${formatBRL(pricing.numberCents)}/mês por número`].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check size={14} className="text-accent" /> {t}</li>
              ))}
            </ul>
          </div>
          <HeroDialer />
        </div>
      </section>

      <section className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Por dentro</p>
            <h2 className="mt-3 text-[32px] font-semibold tracking-tight text-white">Todas as suas ligações num painel só</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">Quem ligou, quanto tempo durou, quem atendeu e a gravação para ouvir depois. Sem planilha e sem anotação perdida.</p>
          </div>
          <div className="mx-auto mt-12 max-w-4xl"><ProductPreview /></div>
        </div>
      </section>

      {quotes.length ? (
        <section className="border-t border-white/5 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Quem usa</p>
            <h2 className="mt-3 max-w-xl text-[32px] font-semibold tracking-tight text-white">O que dizem os nossos clientes</h2>
            <div className={`mt-12 grid gap-4 ${quotes.length > 1 ? "md:grid-cols-2" : ""} ${quotes.length > 2 ? "lg:grid-cols-3" : ""}`}>
              {quotes.map((q) => (
                <figure key={q.name + q.quote.slice(0, 20)} className="flex flex-col rounded-2xl border border-white/10 bg-surface p-6">
                  <blockquote className="flex-1 text-[15px] leading-relaxed text-foreground-secondary">“{q.quote}”</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/15 text-[14px] font-semibold text-accent">{(q.name.match(/\p{L}+/gu) ?? ["?"]).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>
                    <span>
                      <span className="block text-[14px] font-semibold text-white">{q.name}</span>
                      {q.role ? <span className="block text-[12.5px] text-muted">{q.role}</span> : null}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Por que pelo WhatsApp</p>
          <h2 className="mt-3 max-w-2xl text-[32px] font-semibold tracking-tight text-white">Por que o seu cliente atende</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {WHY.map((w) => (
              <div key={w.title} className="rounded-2xl border border-white/10 bg-surface p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"><w.icon size={19} /></span>
                <h3 className="mt-5 text-[17px] font-semibold text-white">{w.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{w.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Como funciona</p>
          <h2 className="mt-3 max-w-xl text-[32px] font-semibold tracking-tight text-white">Do cadastro à primeira ligação em menos de 2 minutos</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-white/10 bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"><s.icon size={19} /></span>
                  <span className="font-mono text-[12px] text-muted-2">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[17px] font-semibold text-white">{s.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Para quem é</p>
          <h2 className="mt-3 max-w-xl text-[32px] font-semibold tracking-tight text-white">Para quem vende e atende pelo WhatsApp</h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCE.map((a) => (
              <div key={a.title} className="rounded-2xl border border-white/10 bg-surface p-6">
                <a.icon size={20} className="text-accent" />
                <h3 className="mt-4 text-[16px] font-semibold text-white">{a.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="recursos" className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Recursos</p>
          <h2 className="mt-3 max-w-xl text-[32px] font-semibold tracking-tight text-white">Tudo para vender e atender por ligação</h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-[#05070b] p-7">
                <f.icon size={20} className="text-accent" />
                <h3 className="mt-4 text-[16px] font-semibold text-white">{f.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="preco" className="border-t border-white/5 py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.18em] text-accent">Preço</p>
            <h2 className="mt-3 text-[32px] font-semibold tracking-tight text-white">Um preço por número. Ligações inclusas.</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">Sem taxa de adesão, sem fidelidade e sem cobrança por minuto. Adicione ou remova números quando quiser.</p>
          </div>
          <div className="rounded-3xl border border-accent/30 bg-surface p-8 shadow-[0_0_80px_-30px_var(--accent)]">
            <p className="text-[14px] font-medium text-foreground-secondary">Por número de WhatsApp</p>
            <p className="mt-3 flex items-baseline gap-1.5 text-white">
              <span className="text-[48px] font-semibold tracking-tight">{formatBRL(pricing.numberCents)}</span>
              <span className="text-muted">/mês</span>
            </p>
            {trial ? <p className="mt-1 text-[13.5px] text-accent">{pricing.trialDays} dias grátis no primeiro número</p> : null}
            <PriceCalculator unitCents={pricing.numberCents} />
            <ul className="mt-6 space-y-3 text-[14px] text-foreground-secondary">
              {["Ligações de voz ilimitadas", "Discador no navegador", "Receber ligações no computador", "Histórico e gravações", "Cancele quando quiser"].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><Check size={16} className="text-accent" /> {t}</li>
              ))}
            </ul>
            <Link href="/cadastro" className={buttonClass("primary", "lg", "mt-8 w-full")}>{cta}</Link>
            <p className="mt-3 text-center text-[12.5px] text-muted">{reassurance}</p>
            {whatsapp ? <p className="mt-4 text-center text-[13.5px] text-muted">Prefere conversar antes? <WhatsAppCTA href={whatsapp} className="font-medium text-accent">Fale com a gente no WhatsApp</WhatsAppCTA></p> : null}
          </div>
        </div>
      </section>

      <section id="duvidas" className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-center text-[32px] font-semibold tracking-tight text-white">Dúvidas frequentes</h2>
          <div className="mt-10 divide-y divide-white/10 rounded-2xl border border-white/10 bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-white">
                  {q}<span className="text-muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[14px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/5 py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-balance text-[34px] font-semibold tracking-tight text-white">Sua próxima venda pode começar com uma ligação.</h2>
          <Link href="/cadastro" className={buttonClass("primary", "lg", "mt-8")}>{cta} <ArrowRight size={17} /></Link>
          <p className="mt-4 text-[13px] text-muted">{reassurance}</p>
        </div>
      </section>

      {/* Mobile: the CTA always one tap away. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#05070b]/90 p-3 backdrop-blur md:hidden">
        <div className="flex gap-2">
          <Link href="/cadastro" className={buttonClass("primary", "lg", "w-full")}>{cta}</Link>
          {whatsapp ? <WhatsAppCTA href={whatsapp} variant="icon" /> : null}
        </div>
      </div>
      {whatsapp ? <WhatsAppCTA href={whatsapp} variant="float" /> : null}

      <footer className="border-t border-white/5 py-8 pb-24 md:pb-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-[13px] text-muted">
          <span>© {new Date().getFullYear()} {brand.name}</span>
          {brand.supportEmail ? <a href={`mailto:${brand.supportEmail}`} className="hover:text-foreground">{brand.supportEmail}</a> : null}
        </div>
      </footer>
    </div>
  );
}
