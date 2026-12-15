import { Mic, PhoneOff } from "lucide-react";

/** Decorative dialer for the landing page: an active call with a live waveform. */
export function HeroDialer() {
  return (
    <div role="img" aria-label="Prévia do discador durante uma ligação" className="relative mx-auto w-full max-w-[320px]">
      <div className="absolute -inset-10 -z-10 rounded-full bg-accent/20 blur-3xl" />
      <div className="overflow-hidden rounded-[26px] border border-white/10 bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-surface-2 px-4 py-3">
          <span className="text-[11px] font-semibold tracking-wide text-foreground-secondary">Discador</span>
          <span className="flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-semibold text-accent">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Em ligação · 02:47
          </span>
        </div>
        <div className="px-5 pb-6 pt-7 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-lg font-semibold text-accent">MC</span>
          <p className="mt-3 text-[17px] font-semibold text-foreground">Marina Costa</p>
          <p className="mt-0.5 font-mono text-[12px] text-muted">+55 11 98765-4321</p>
          <div className="mt-6 flex h-12 items-center justify-center gap-1" aria-hidden>
            {Array.from({ length: 22 }, (_, i) => (
              <span key={i} className="wave-bar h-full w-1 rounded-full bg-accent" style={{ animationDelay: `${(i % 9) * 0.09}s`, opacity: 0.35 + ((i * 7) % 5) * 0.15 }} />
            ))}
          </div>
          <div className="mt-7 flex items-center justify-center gap-8">
            <span className="flex flex-col items-center gap-1.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-surface-2 text-foreground-secondary"><Mic size={17} /></span>
              <span className="text-[10px] text-muted">Silenciar</span>
            </span>
            <span className="flex flex-col items-center gap-1.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ef4444] text-white"><PhoneOff size={17} /></span>
              <span className="text-[10px] text-muted">Encerrar</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
