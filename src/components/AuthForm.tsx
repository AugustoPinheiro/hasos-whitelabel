import Link from "next/link";
import { Check } from "lucide-react";
import { brand, formatBRL, pricing } from "@/lib/config";
import { buttonClass, inputClass, Logo } from "@/components/ui";

/** Login / sign-up: form on the left, the brand's promise on the right (dark, like the landing). */
export function AuthForm({ mode, error, action }: { mode: "entrar" | "cadastro"; error?: string; action: (form: FormData) => Promise<void> }) {
  const signup = mode === "cadastro";
  const trial = pricing.trialDays > 0;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-[26px] font-semibold tracking-tight">{signup ? "Crie sua conta" : "Entrar"}</h1>
          <p className="mt-1.5 text-[14px] text-muted">
            {signup ? (trial ? `Comece com ${pricing.trialDays} dias grátis. Nada é cobrado hoje.` : "Leva menos de um minuto.") : `Bem-vindo de volta à ${brand.name}.`}
          </p>
          {error ? <p className="mt-5 rounded-md border border-danger/20 bg-danger-subtle px-3 py-2.5 text-[13px] text-danger">{error}</p> : null}
          <form action={action} className="mt-6 space-y-4">
            {signup ? (
              <label className="block text-[13px] font-medium">Nome<input name="name" autoComplete="name" required className={`${inputClass} mt-1.5`} /></label>
            ) : null}
            <label className="block text-[13px] font-medium">E-mail<input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} /></label>
            <label className="block text-[13px] font-medium">Senha
              <input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} className={`${inputClass} mt-1.5`} />
              {signup ? <span className="mt-1 block text-[12px] font-normal text-muted">Pelo menos 8 caracteres.</span> : null}
            </label>
            <button className={buttonClass("primary", "lg", "w-full")}>{signup ? "Criar conta" : "Entrar"}</button>
          </form>
          <p className="mt-6 text-center text-[13.5px] text-muted">
            {signup ? "Já tem conta? " : "Ainda não tem conta? "}
            <Link href={signup ? "/entrar" : "/cadastro"} className="font-medium text-accent">{signup ? "Entrar" : trial ? "Testar grátis" : "Criar conta"}</Link>
          </p>
        </div>
      </div>
      <aside className="site relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_60%)]" />
        <div className="relative max-w-md">
          <h2 className="text-[32px] font-semibold leading-tight tracking-tight text-white">{brand.tagline}</h2>
          <ul className="mt-8 space-y-4 text-[15px] text-foreground-secondary">
            {[
              "Use o WhatsApp que você já tem",
              "Ligue e atenda direto do navegador",
              "Histórico e gravação de todas as ligações",
              trial ? `${pricing.trialDays} dias grátis, depois ${formatBRL(pricing.numberCents)}/mês` : `${formatBRL(pricing.numberCents)}/mês por número`,
            ].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent/15 text-accent"><Check size={14} /></span>{t}</li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
}
