"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "How many numbers?" stepper on the pricing card: the monthly total, live. */
export function PriceCalculator({ unitCents }: { unitCents: number }) {
  const [n, setN] = useState(1);
  const set = (v: number) => setN(Math.min(50, Math.max(1, v)));
  return (
    <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div>
        <p className="text-[12.5px] text-muted">Quantos números?</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="Menos um número" onClick={() => set(n - 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-foreground hover:bg-white/5 disabled:opacity-40" disabled={n <= 1}><Minus size={14} /></button>
          <span className="w-6 text-center font-mono text-[18px] text-white tabular-nums" aria-live="polite">{n}</span>
          <button type="button" aria-label="Mais um número" onClick={() => set(n + 1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-foreground hover:bg-white/5"><Plus size={14} /></button>
        </div>
      </div>
      <div className="text-right">
        <p className="text-[12.5px] text-muted">Total por mês</p>
        <p className="mt-1 font-mono text-[22px] font-semibold text-white tabular-nums">{brl(n * unitCents)}</p>
      </div>
    </div>
  );
}
