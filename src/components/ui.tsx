import Link from "next/link";
import { brand } from "@/lib/config";

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50";
export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const text = size === "lg" ? "text-2xl" : "text-lg";
  return (
    <Link href="/" className={`flex items-center gap-2 font-bold tracking-tight ${text}`}>
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoUrl} alt={brand.name} className={size === "lg" ? "h-9" : "h-7"} />
      ) : (
        <>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">☎</span>
          {brand.name}
        </>
      )}
    </Link>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm ${className}`}>
      {title ? <h2 className="mb-4 text-base font-semibold">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  const tone = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-green-200 bg-green-50 text-green-800",
    info: "border-zinc-200 bg-zinc-50 text-zinc-700",
  }[kind];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${tone}`}>{children}</div>;
}

export function StatusBadge({ status }: { status: "connected" | "pending" | "suspended" | "offline" }) {
  const map = {
    connected: ["Conectado", "bg-green-100 text-green-800"],
    pending: ["Aguardando conexão", "bg-amber-100 text-amber-800"],
    suspended: ["Suspenso", "bg-red-100 text-red-800"],
    offline: ["Desconectado", "bg-zinc-200 text-zinc-700"],
  } as const;
  const [label, cls] = map[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>{label}</span>;
}
