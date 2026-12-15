"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, LayoutDashboard, LifeBuoy, Phone, PhoneOutgoing, Shield, Smartphone, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon; external?: boolean };

export function Sidebar({ isAdmin, supportEmail }: { isAdmin: boolean; supportEmail: string }) {
  const pathname = usePathname();
  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Operação",
      items: [
        { href: "/painel", label: "Painel", icon: LayoutDashboard },
        { href: "/painel/discador", label: "Discador", icon: PhoneOutgoing },
        { href: "/painel/ligacoes", label: "Ligações", icon: Phone },
        { href: "/painel/numeros", label: "Números", icon: Smartphone },
      ],
    },
    {
      title: "Conta",
      items: [
        { href: "/painel/assinatura", label: "Assinatura", icon: CreditCard },
        ...(supportEmail ? [{ href: `mailto:${supportEmail}`, label: "Suporte", icon: LifeBuoy, external: true }] : []),
        ...(isAdmin ? [{ href: "/admin", label: "Revenda", icon: Shield }] : []),
      ],
    },
  ];
  const all = groups.flatMap((g) => g.items).filter((i) => !i.external);
  const active = all.filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-3">
      {groups.map((group) => (
        <div key={group.title} className="mb-4">
          <p className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-2">{group.title}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const on = item.href === active;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
                      on ? "bg-accent-subtle text-accent" : "text-foreground-secondary hover:bg-surface-2 hover:text-foreground"
                    }`}
                  >
                    {on ? <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-accent" /> : null}
                    <Icon size={16} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Bottom tab bar on phones (the sidebar is hidden there). */
export function MobileTabs() {
  const pathname = usePathname();
  const tabs = [
    { href: "/painel", label: "Painel", icon: LayoutDashboard },
    { href: "/painel/discador", label: "Discador", icon: PhoneOutgoing },
    { href: "/painel/ligacoes", label: "Ligações", icon: Phone },
    { href: "/painel/numeros", label: "Números", icon: Smartphone },
    { href: "/painel/assinatura", label: "Conta", icon: CreditCard },
  ];
  const active = tabs.filter((t) => pathname === t.href || pathname.startsWith(`${t.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-background/95 backdrop-blur md:hidden">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={`flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium ${t.href === active ? "text-accent" : "text-muted"}`}>
          <t.icon size={18} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
