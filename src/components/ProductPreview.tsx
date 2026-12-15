import { LayoutGrid, Phone, PhoneCall, PhoneIncoming, PhoneOutgoing, Smartphone } from "lucide-react";
import { brand } from "@/lib/config";

const CALLS = [
  { name: "Marina Costa", dir: "out", dur: "04:12", when: "agora" },
  { name: "+55 21 99876-1122", dir: "in", dur: "01:38", when: "12 min" },
  { name: "Rafael Lima", dir: "out", dur: "07:05", when: "35 min" },
  { name: "Clínica Sorriso", dir: "in", dur: "02:51", when: "1 h" },
];

/** Decorative preview of the customer's panel, in the reseller's brand. */
export function ProductPreview() {
  return (
    <div role="img" aria-label={`Prévia do painel ${brand.name}`} className="relative">
      <div className="absolute -inset-x-10 -top-10 bottom-0 -z-10 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_65%)] blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0a0e15] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-3 truncate rounded-md bg-white/5 px-3 py-1 font-mono text-[11px] text-muted">{brand.name.toLowerCase().replace(/\s+/g, "")}.com.br/painel</span>
        </div>
        <div className="grid grid-cols-[150px_1fr] max-sm:grid-cols-1">
          <aside className="border-r border-white/10 p-3 max-sm:hidden">
            <div className="mb-4 flex items-center gap-2 px-2 text-[12px] font-semibold text-white">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-white"><Phone size={12} /></span>
              <span className="truncate">{brand.name}</span>
            </div>
            {[["Painel", LayoutGrid, true], ["Discador", PhoneCall, false], ["Ligações", Phone, false], ["Números", Smartphone, false]].map(([label, Icon, active]) => {
              const I = Icon as typeof Phone;
              return (
                <div key={label as string} className={`mb-0.5 flex items-center gap-2 rounded-md px-2 py-1.5 text-[11.5px] ${active ? "bg-accent/15 text-accent" : "text-muted"}`}>
                  <I size={13} /> {label as string}
                </div>
              );
            })}
          </aside>
          <div className="p-5">
            <p className="text-[13px] font-semibold text-white">Bom dia 👋</p>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[["Ligações hoje", "38"], ["Minutos", "2h 14m"], ["Atendidas", "87%"]].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-[10px] text-muted">{k}</p>
                  <p className="mt-1 text-[17px] font-semibold text-white">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-white/10">
              <p className="border-b border-white/10 px-3 py-2 text-[11px] font-medium text-foreground-secondary">Ligações recentes</p>
              {CALLS.map((c) => (
                <div key={c.name} className="flex items-center gap-3 border-b border-white/5 px-3 py-2 last:border-0">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${c.dir === "in" ? "bg-white/5 text-foreground-secondary" : "bg-accent/15 text-accent"}`}>
                    {c.dir === "in" ? <PhoneIncoming size={11} /> : <PhoneOutgoing size={11} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-white">{c.name}</span>
                  <span className="font-mono text-[10.5px] text-muted">{c.dur}</span>
                  <span className="w-12 text-right text-[10.5px] text-muted-2">{c.when}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
