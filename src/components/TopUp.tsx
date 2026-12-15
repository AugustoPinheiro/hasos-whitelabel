"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClass, inputClass, secondaryButtonClass } from "@/components/ui";

type Payer = { name: string; email: string; taxId: string; cellphone: string };
type Pix = { id: string; brCode: string; brCodeImage: string };
type CardCheckout = { mount(target: string): Promise<void>; tokenize(payer: Payer): Promise<{ token: string }>; destroy(): void };
declare global {
  interface Window { AbacatePay?: { create(opts: { publicKey: string; amount: number; locale: "pt" }): CardCheckout } }
}

const PRESETS = [5000, 10000, 20000, 50000];
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Top-up by Pix (QR code) or card (AbacatePay's secure form). */
export function TopUp({ minCents, maxInstallments, payer, publicKey }: { minCents: number; maxInstallments: number; payer: Payer; publicKey: string }) {
  const [amount, setAmount] = useState(Math.max(minCents, 5000));
  const [method, setMethod] = useState<"pix" | "card" | null>(null);
  const tooLow = amount < minCents;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {PRESETS.filter((p) => p >= minCents).map((p) => (
          <button key={p} onClick={() => { setAmount(p); setMethod(null); }} className={amount === p ? buttonClass : secondaryButtonClass}>{brl(p)}</button>
        ))}
        <div className="flex items-center rounded-lg border border-zinc-300 bg-white px-3">
          <span className="text-sm text-zinc-500">R$</span>
          <input
            inputMode="numeric"
            value={amount / 100}
            onChange={(e) => { setAmount(Math.round(Number(e.target.value.replace(/\D/g, "")) * 100)); setMethod(null); }}
            className="w-24 bg-transparent px-2 py-2.5 text-sm outline-none"
            aria-label="Outro valor"
          />
        </div>
      </div>
      {tooLow ? <p className="text-sm text-red-700">O valor mínimo é {brl(minCents)}.</p> : null}

      {method === null ? (
        <div className="flex flex-wrap gap-2">
          <button disabled={tooLow} onClick={() => setMethod("pix")} className={buttonClass}>Pagar {brl(amount)} com Pix</button>
          {publicKey ? <button disabled={tooLow} onClick={() => setMethod("card")} className={secondaryButtonClass}>Pagar com cartão</button> : null}
        </div>
      ) : method === "pix" ? (
        <PixPayment amountCents={amount} onCancel={() => setMethod(null)} />
      ) : (
        <CardPayment amountCents={amount} payer={payer} publicKey={publicKey} maxInstallments={maxInstallments} onCancel={() => setMethod(null)} />
      )}
    </div>
  );
}

function PixPayment({ amountCents, onCancel }: { amountCents: number; onCancel: () => void }) {
  const router = useRouter();
  const [pix, setPix] = useState<Pix | null>(null);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/pagamentos/pix", { method: "POST", body: JSON.stringify({ amountCents }) })
      .then(async (r) => ((await r.json()) as Pix & { error?: string }))
      .then((d) => (d.error ? setError(d.error) : setPix(d)))
      .catch(() => setError("Não foi possível gerar o Pix agora."));
  }, [amountCents]);

  useEffect(() => {
    if (!pix || paid) return;
    const timer = setInterval(async () => {
      const r = await fetch(`/api/pagamentos/${pix.id}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok && ((await r.json()) as { status: string }).status === "paid") {
        setPaid(true);
        router.refresh();
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [pix, paid, router]);

  if (error) return <p className="text-sm text-red-700">{error} <button onClick={onCancel} className="underline">Voltar</button></p>;
  if (paid) return <p className="rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">Pagamento confirmado! {brl(amountCents)} já estão na sua carteira.</p>;
  if (!pix) return <p className="text-sm text-zinc-500">Gerando Pix…</p>;
  return (
    <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pix.brCodeImage} alt="QR Code Pix" width={220} height={220} className="rounded-xl border border-zinc-200" />
      <div className="space-y-3">
        <p className="text-sm">Escaneie o QR Code no app do seu banco ou use o Pix copia e cola. O crédito entra assim que o pagamento é confirmado.</p>
        <div className="flex gap-2">
          <input readOnly value={pix.brCode} className={`${inputClass} font-mono text-xs`} />
          <button onClick={() => { navigator.clipboard.writeText(pix.brCode); setCopied(true); }} className={secondaryButtonClass}>{copied ? "Copiado" : "Copiar"}</button>
        </div>
        <p className="text-xs text-zinc-500">Aguardando pagamento… <button onClick={onCancel} className="underline">Cancelar</button></p>
      </div>
    </div>
  );
}

function loadAbacatePay(): Promise<void> {
  if (window.AbacatePay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://abacatepay.com/abacatepay.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("formulário de cartão não carregou"));
    document.head.appendChild(s);
  });
}

function CardPayment({ amountCents, payer, publicKey, maxInstallments, onCancel }: {
  amountCents: number; payer: Payer; publicKey: string; maxInstallments: number; onCancel: () => void;
}) {
  const router = useRouter();
  const checkout = useRef<CardCheckout | null>(null);
  const [taxId, setTaxId] = useState(payer.taxId);
  const [cellphone, setCellphone] = useState(payer.cellphone);
  const [installments, setInstallments] = useState(1);
  const [state, setState] = useState<"loading" | "ready" | "paying" | "paid">("loading");
  const [error, setError] = useState("");
  // Each installment must be at least R$ 10.
  const options = Array.from({ length: maxInstallments }, (_, i) => i + 1).filter((n) => amountCents / n >= 1000);

  useEffect(() => {
    loadAbacatePay()
      .then(async () => {
        checkout.current = window.AbacatePay!.create({ publicKey, amount: amountCents, locale: "pt" });
        await checkout.current.mount("#abacatepay-card");
        setState("ready");
      })
      .catch((e: Error) => setError(e.message));
    return () => checkout.current?.destroy();
  }, [amountCents, publicKey]);

  async function pay() {
    setError("");
    setState("paying");
    try {
      const { token } = await checkout.current!.tokenize({ ...payer, taxId, cellphone });
      const r = await fetch("/api/pagamentos/cartao", { method: "POST", body: JSON.stringify({ amountCents, token, installments, taxId, cellphone }) });
      const data = (await r.json()) as { credited?: boolean; error?: string };
      if (!r.ok || data.error) throw new Error(data.error ?? "Pagamento recusado.");
      setState("paid");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setState("ready");
    }
  }

  if (state === "paid") return <p className="rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">Pagamento aprovado! {brl(amountCents)} já estão na sua carteira.</p>;
  return (
    <div className="max-w-md space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <input value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder="CPF ou CNPJ" className={inputClass} />
        <input value={cellphone} onChange={(e) => setCellphone(e.target.value)} placeholder="Celular" className={inputClass} />
      </div>
      <div id="abacatepay-card" className="min-h-[160px]" />
      {options.length > 1 ? (
        <select value={installments} onChange={(e) => setInstallments(Number(e.target.value))} className={inputClass}>
          {options.map((n) => <option key={n} value={n}>{n === 1 ? `À vista (${brl(amountCents)})` : `${n}x de ${brl(Math.ceil(amountCents / n))}`}</option>)}
        </select>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <div className="flex gap-2">
        <button onClick={pay} disabled={state !== "ready" || !taxId || !cellphone} className={buttonClass}>
          {state === "paying" ? "Processando…" : `Pagar ${brl(amountCents)}`}
        </button>
        <button onClick={onCancel} className={secondaryButtonClass}>Cancelar</button>
      </div>
    </div>
  );
}
