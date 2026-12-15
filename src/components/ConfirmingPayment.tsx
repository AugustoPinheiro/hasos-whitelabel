"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

/** Shown after the checkout: asks the server until the subscription is confirmed. */
export function ConfirmingPayment({ numberId, checkoutUrl }: { numberId: string; checkoutUrl: string | null }) {
  const router = useRouter();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    let stop = false;
    const started = Date.now();
    async function poll() {
      const r = await fetch(`/api/numeros/${numberId}/estado`, { cache: "no-store" }).catch(() => null);
      const data = r?.ok ? ((await r.json()) as { status: string }) : null;
      if (stop) return;
      if (data && data.status !== "checkout") return router.refresh();
      if (Date.now() - started > 45_000) setSlow(true);
      setTimeout(poll, 3000);
    }
    poll();
    return () => { stop = true; };
  }, [numberId, router]);

  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Loader2 size={28} className="animate-spin text-accent" />
      <p className="mt-4 text-[15px] font-semibold">Confirmando o pagamento…</p>
      <p className="mt-1 max-w-sm text-[13.5px] text-muted">
        {slow ? "Está demorando mais que o normal. Se você ainda não concluiu, volte para a página de pagamento." : "Assim que a confirmação chegar, seu número aparece aqui para conectar."}
      </p>
      {slow && checkoutUrl ? <a href={checkoutUrl} className="mt-4 text-[13.5px] font-medium text-accent">Voltar ao pagamento</a> : null}
    </div>
  );
}
