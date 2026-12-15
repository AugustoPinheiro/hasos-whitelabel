import Link from "next/link";
import { AlertTriangle, LogOut, Sparkles } from "lucide-react";
import type { Customer } from "@/lib/auth";
import { brand } from "@/lib/config";
import { getDb } from "@/lib/db";
import { listNumbers } from "@/lib/numbers";
import { trialDaysLeft } from "@/lib/status";
import { Banner, buttonClass, Logo } from "@/components/ui";
import { MobileTabs, Sidebar } from "@/components/Sidebar";
import { signOut } from "@/app/actions/auth";

/** Logged-in frame: sidebar, top bar and the billing banners that matter right now. */
export async function AppShell({ customer, children }: { customer: Customer; children: React.ReactNode }) {
  const numbers = await listNumbers(getDb(), customer.id);
  const pastDue = numbers.find((n) => n.status === "past_due");
  const trial = numbers.find((n) => n.status === "trial");
  const initials = (customer.name.match(/\p{L}+/gu) ?? ["?"]).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-background md:flex">
        <div className="flex h-16 items-center px-4"><Logo href="/painel" /></div>
        <Sidebar isAdmin={customer.isAdmin} supportEmail={brand.supportEmail} />
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-md px-2 py-1.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-subtle text-[12px] font-semibold text-accent">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{customer.name}</p>
              <p className="truncate text-[11.5px] text-muted">{customer.email}</p>
            </div>
            <form action={signOut}>
              <button className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground" aria-label="Sair" title="Sair"><LogOut size={15} /></button>
            </form>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4 md:hidden">
          <Logo href="/painel" />
          <form action={signOut}><button className="text-[13px] text-muted">Sair</button></form>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pb-24 pt-6 md:px-8 md:pb-10 md:pt-8">
          {pastDue ? (
            <Banner
              tone="danger"
              icon={<AlertTriangle size={16} />}
              action={<Link href="/painel/assinatura" className={buttonClass("danger", "sm")}>Atualizar pagamento</Link>}
            >
              <b>Não conseguimos cobrar a sua assinatura.</b> Atualize o cartão para não perder o número.
            </Banner>
          ) : trial ? (
            <Banner
              tone="accent"
              icon={<Sparkles size={16} className="text-accent" />}
              action={<Link href="/painel/assinatura" className={buttonClass("secondary", "sm")}>Ver assinatura</Link>}
            >
              <b>Teste grátis:</b> {trialDaysLeft(trial) === 1 ? "falta 1 dia" : `faltam ${trialDaysLeft(trial)} dias`}. Depois disso a assinatura começa sozinha, no cartão que você cadastrou.
            </Banner>
          ) : null}
          {children}
        </main>
      </div>
      <MobileTabs />
    </div>
  );
}
