import Link from "next/link";
import { Phone } from "lucide-react";
import { brand } from "@/lib/config";

/** Small building blocks in the Hasos dashboard style (tokens in globals.css). */

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = ""): string {
  return cx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
    { sm: "h-8 px-3 text-[13px]", md: "h-9 px-4 text-sm", lg: "h-11 px-6 text-[15px]" }[size],
    {
      primary: "bg-accent text-accent-foreground hover:bg-accent-hover",
      secondary: "border border-border bg-surface-2 text-foreground hover:bg-surface",
      outline: "border border-border-strong bg-transparent text-foreground hover:bg-surface",
      ghost: "text-foreground-secondary hover:bg-surface-2 hover:text-foreground",
      danger: "border border-danger/30 bg-transparent text-danger hover:bg-danger-subtle",
    }[variant],
    extra,
  );
}

export const inputClass =
  "h-10 w-full rounded-md border border-border-strong bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-2 focus:border-accent focus:ring-2 focus:ring-accent/20";

export function Logo({ href = "/", inverted = false }: { href?: string; inverted?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label={brand.name}>
      {brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto" />
      ) : (
        <>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-sm">
            <Phone size={16} strokeWidth={2.4} />
          </span>
          <span className={cx("text-[17px] font-semibold tracking-tight", inverted ? "text-white" : "text-foreground")}>{brand.name}</span>
        </>
      )}
    </Link>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={cx("rounded-lg border border-border bg-background", className)}>{children}</section>;
}

export function CardHeader({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description ? <p className="mt-0.5 text-[13px] text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, description, action }: { title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-[13.5px] text-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-[12.5px] font-medium text-muted">
        {label}
        {icon ? <span className="text-muted-2">{icon}</span> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-[12.5px] text-muted">{hint}</p> : null}
    </Card>
  );
}

type Tone = "success" | "warn" | "danger" | "muted" | "accent";
const tones: Record<Tone, string> = {
  success: "bg-[#ecfdf3] text-[#15803d]",
  warn: "bg-warn-subtle text-warn",
  danger: "bg-danger-subtle text-danger",
  muted: "bg-surface-2 text-muted",
  accent: "bg-accent-subtle text-accent",
};

export function Badge({ tone = "muted", children, dot = false }: { tone?: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium leading-none", tones[tone])}>
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function Banner({ tone = "warn", icon, children, action }: { tone?: "warn" | "danger" | "accent"; icon?: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  const style = { warn: "border-warn/20 bg-warn-subtle text-warn", danger: "border-danger/20 bg-danger-subtle text-danger", accent: "border-accent/20 bg-accent-subtle text-foreground" }[tone];
  return (
    <div className={cx("flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-[13.5px]", style)}>
      {icon}
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-subtle text-accent">{icon}</span>
      <p className="mt-4 text-[15px] font-semibold">{title}</p>
      {children ? <div className="mt-1 max-w-md text-[13.5px] text-muted">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
