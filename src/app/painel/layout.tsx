import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { formatBRL } from "@/lib/config";
import { Logo } from "@/components/ui";
import { signOut } from "@/app/actions/auth";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const customer = await requireCustomer();
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Logo />
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/painel" className="rounded-lg px-3 py-2 hover:bg-zinc-100">Números</Link>
            <Link href="/painel/carteira" className="rounded-lg px-3 py-2 hover:bg-zinc-100">
              Carteira <span className="ml-1 rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-xs">{formatBRL(customer.balanceCents)}</span>
            </Link>
            {customer.isAdmin ? <Link href="/admin" className="rounded-lg px-3 py-2 hover:bg-zinc-100">Admin</Link> : null}
            <form action={signOut}>
              <button className="rounded-lg px-3 py-2 text-zinc-500 hover:bg-zinc-100">Sair</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">{children}</main>
    </div>
  );
}
