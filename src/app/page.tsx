import Link from "next/link";
import { brand, formatBRL, pricing } from "@/lib/config";
import { buttonClass, secondaryButtonClass, Logo } from "@/components/ui";

const FEATURES = [
  ["Ligue do navegador", "Use o seu número de WhatsApp para ligar e atender direto do computador, sem instalar nada."],
  ["Conecte em 1 minuto", "Escaneie um QR Code com o celular, como no WhatsApp Web, e o número está pronto."],
  ["Pague só o que usa", `${formatBRL(pricing.numberCents)} por número a cada ${pricing.billingDays} dias, com ligações inclusas. Recarregue por Pix ou cartão.`],
];

export default function Home() {
  return (
    <main>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="flex gap-2">
          <Link href="/entrar" className={secondaryButtonClass}>Entrar</Link>
          <Link href="/cadastro" className={buttonClass}>Criar conta</Link>
        </nav>
      </header>
      <section className="mx-auto max-w-3xl px-6 pb-16 pt-20 text-center">
        <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">{brand.tagline}</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-600">
          Conecte o seu WhatsApp e faça ligações de voz pelo computador. Sem chip novo, sem aparelho extra.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/cadastro" className={buttonClass}>Começar agora</Link>
        </div>
        <p className="mt-4 text-sm text-zinc-500">{formatBRL(pricing.numberCents)} por número · ligações inclusas</p>
      </section>
      <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-24 sm:grid-cols-3">
        {FEATURES.map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-zinc-200 bg-white p-6">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">{body}</p>
          </div>
        ))}
      </section>
      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500">
        © {new Date().getFullYear()} {brand.name}
        {brand.supportEmail ? <> · <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a></> : null}
      </footer>
    </main>
  );
}
