import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Globe, Headphones, History, PhoneIncoming, QrCode, ShieldCheck, Smartphone, Sparkles, Users } from "lucide-react";
import { brand, formatBRL, pricing } from "@/lib/config";
import { currentCustomer } from "@/lib/auth";
import { buttonClass, Logo } from "@/components/ui";
import { HeroDialer } from "@/components/HeroDialer";

const trial = pricing.trialDays > 0;
const cta = trial ? `Testar grátis por ${pricing.trialDays} dias` : "Começar agora";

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

const FAQ = [
  ["Preciso de um chip ou celular novo?", "Não. Você usa o WhatsApp que já tem: o computador vira um aparelho conectado, como no WhatsApp Web."],
  ["O celular precisa ficar ligado?", "Só para conectar pela primeira vez. Depois, as ligações funcionam pelo computador."],
  ...(trial
    ? ([[`Como funciona o teste grátis?`, `Você cadastra o cartão e usa por ${pricing.trialDays} dias sem pagar nada. Se continuar, a assinatura de ${formatBRL(pricing.numberCents)}/mês começa sozinha; se cancelar antes, nada é cobrado.`]] as [string, string][])
    : []),
  ["Posso cancelar quando quiser?", "Sim. Sem multa e sem fidelidade, direto no painel."],
  ["As ligações têm limite?", "As ligações de voz pelo WhatsApp estão inclusas na mensalidade do número."],
];

export default async function Home() {
  if (await currentCustomer()) redirect("/painel");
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
            <h1 className="mt-6 text-balance text-[44px] font-semibold leading-[1.05] tracking-tight text-white sm:text-[56px]">{brand.tagline}</h1>
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-muted">
              Conecte o seu WhatsApp e faça ligações de voz pelo computador. Sem chip novo, sem aparelho extra, com histórico e gravação de tudo.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/cadastro" className={buttonClass("primary", "lg")}>{cta} <ArrowRight size={17} /></Link>
              <a href="#como-funciona" className={buttonClass("outline", "lg", "border-white/15 text-foreground hover:bg-white/5")}>Ver como funciona</a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
              {["Sem instalar nada", "Seu número de sempre", `${formatBRL(pricing.numberCents)}/mês por número`].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check size={14} className="text-accent" /> {t}</li>
              ))}
            </ul>
          </div>
          <HeroDialer />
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
            <ul className="mt-6 space-y-3 text-[14px] text-foreground-secondary">
              {["Ligações de voz ilimitadas", "Discador no navegador", "Receber ligações no computador", "Histórico e gravações", "Cancele quando quiser"].map((t) => (
                <li key={t} className="flex items-center gap-2.5"><Check size={16} className="text-accent" /> {t}</li>
              ))}
            </ul>
            <Link href="/cadastro" className={buttonClass("primary", "lg", "mt-8 w-full")}>{cta}</Link>
            {trial ? <p className="mt-3 text-center text-[12.5px] text-muted">Nada é cobrado hoje.</p> : null}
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
        </div>
      </section>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 text-[13px] text-muted">
          <span>© {new Date().getFullYear()} {brand.name}</span>
          {brand.supportEmail ? <a href={`mailto:${brand.supportEmail}`} className="hover:text-foreground">{brand.supportEmail}</a> : null}
        </div>
      </footer>
    </div>
  );
}
