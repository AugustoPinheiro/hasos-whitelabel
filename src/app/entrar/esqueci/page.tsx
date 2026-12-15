import Link from "next/link";
import { AuthLayout } from "@/components/AuthForm";
import { buttonClass, inputClass } from "@/components/ui";
import { requestPasswordReset } from "@/app/actions/auth";
import { emailConfigured } from "@/lib/email";
import { brand } from "@/lib/config";

export const metadata = { title: "Esqueci minha senha", robots: { index: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ erro?: string; enviado?: string }> }) {
  const { erro, enviado } = await searchParams;
  const sent = enviado === "1";
  return (
    <AuthLayout
      title="Esqueci minha senha"
      subtitle="Digite o e-mail da sua conta e enviamos um link para criar uma senha nova."
      error={erro}
      notice={sent ? "Se existir uma conta com esse e-mail, enviamos um link para criar uma senha nova. Ele vale por 1 hora; confira também o spam." : undefined}
    >
      {emailConfigured() ? (
        <form action={requestPasswordReset} className="mt-6 space-y-4">
          <label className="block text-[13px] font-medium">E-mail<input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} /></label>
          <button className={buttonClass("primary", "lg", "w-full")}>{sent ? "Enviar de novo" : "Enviar link"}</button>
        </form>
      ) : (
        <p className="mt-6 text-[14px] text-muted">
          {brand.supportEmail ? <>Escreva para <a href={`mailto:${brand.supportEmail}`} className="font-medium text-accent">{brand.supportEmail}</a> que a gente ajuda você a voltar para a sua conta.</> : "Fale com o suporte para voltar para a sua conta."}
        </p>
      )}
      <p className="mt-6 text-center text-[13.5px] text-muted">
        Lembrou? <Link href="/entrar" className="font-medium text-accent">Entrar</Link>
      </p>
    </AuthLayout>
  );
}
