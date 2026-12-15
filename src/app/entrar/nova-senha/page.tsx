import Link from "next/link";
import { AuthLayout } from "@/components/AuthForm";
import { buttonClass, inputClass } from "@/components/ui";
import { setNewPassword } from "@/app/actions/auth";
import { resetTokenValid } from "@/lib/auth";
import { getDb } from "@/lib/db";

// The token is in the URL: keep it out of search engines and other sites' Referer.
export const metadata = { title: "Nova senha", robots: { index: false }, referrer: "no-referrer" };

export default async function NewPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; erro?: string }> }) {
  const { token = "", erro } = await searchParams;
  if (!(await resetTokenValid(getDb(), token))) {
    return (
      <AuthLayout title="Link expirado" subtitle="Esse link já foi usado ou passou de 1 hora.">
        <Link href="/entrar/esqueci" className={buttonClass("primary", "lg", "mt-6 w-full")}>Pedir um link novo</Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Crie uma senha nova" subtitle="Depois de salvar, você entra direto. Por segurança, as outras sessões da sua conta são encerradas." error={erro}>
      <form action={setNewPassword} className="mt-6 space-y-4">
        <input type="hidden" name="token" value={token} />
        <label className="block text-[13px] font-medium">Nova senha
          <input name="password" type="password" autoComplete="new-password" required minLength={8} className={`${inputClass} mt-1.5`} />
          <span className="mt-1 block text-[12px] font-normal text-muted">Pelo menos 8 caracteres.</span>
        </label>
        <label className="block text-[13px] font-medium">Repita a senha
          <input name="confirm" type="password" autoComplete="new-password" required minLength={8} className={`${inputClass} mt-1.5`} />
        </label>
        <button className={buttonClass("primary", "lg", "w-full")}>Salvar e entrar</button>
      </form>
    </AuthLayout>
  );
}
