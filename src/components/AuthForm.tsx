import Link from "next/link";
import { Alert, Card, inputClass, buttonClass, Logo } from "@/components/ui";

export function AuthForm({ mode, error, action }: { mode: "entrar" | "cadastro"; error?: string; action: (form: FormData) => Promise<void> }) {
  const signup = mode === "cadastro";
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center"><Logo size="lg" /></div>
        <Card>
          <h1 className="mb-1 text-xl font-semibold">{signup ? "Criar conta" : "Entrar"}</h1>
          <p className="mb-5 text-sm text-zinc-500">{signup ? "Leva um minuto. Você só paga quando adicionar um número." : "Bem-vindo de volta."}</p>
          {error ? <div className="mb-4"><Alert>{error}</Alert></div> : null}
          <form action={action} className="space-y-3">
            {signup ? <input name="name" placeholder="Seu nome" required className={inputClass} /> : null}
            <input name="email" type="email" placeholder="E-mail" required className={inputClass} />
            <input name="password" type="password" placeholder="Senha" required minLength={signup ? 8 : undefined} className={inputClass} />
            <button className={`${buttonClass} w-full`}>{signup ? "Criar conta" : "Entrar"}</button>
          </form>
        </Card>
        <p className="text-center text-sm text-zinc-500">
          {signup ? "Já tem conta? " : "Ainda não tem conta? "}
          <Link href={signup ? "/entrar" : "/cadastro"} className="font-medium text-[var(--brand)]">
            {signup ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </div>
    </main>
  );
}
