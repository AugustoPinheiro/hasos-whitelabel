"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type State = { status: string | null; image: string | null; error: string | null };

/** Shows the QR code and refreshes it until the phone links the number. */
export function ConnectNumber({ numberId }: { numberId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: null, image: null, error: null });

  useEffect(() => {
    let stop = false;
    async function poll() {
      const res = await fetch(`/api/numeros/${numberId}/conexao`, { cache: "no-store" }).catch(() => null);
      const data = res?.ok ? ((await res.json()) as State) : null;
      if (stop) return;
      if (data) setState(data);
      if (data?.status === "CONNECTED") return router.refresh();
      setTimeout(poll, 3000);
    }
    poll();
    return () => { stop = true; };
  }, [numberId, router]);

  return (
    <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
      <div className="flex h-[280px] w-[280px] items-center justify-center rounded-xl border border-zinc-200 bg-white">
        {state.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={state.image} alt="QR Code para conectar o WhatsApp" width={280} height={280} />
        ) : (
          <span className="text-sm text-zinc-400">Gerando QR Code…</span>
        )}
      </div>
      <ol className="space-y-3 text-sm text-zinc-700">
        <li><b>1.</b> Abra o WhatsApp no celular.</li>
        <li><b>2.</b> Toque em <b>Configurações → Aparelhos conectados → Conectar aparelho</b>.</li>
        <li><b>3.</b> Aponte a câmera para o QR Code ao lado.</li>
        <li className="text-zinc-500">A página atualiza sozinha quando o número conectar.</li>
        {state.error ? <li className="text-red-700">{state.error}</li> : null}
      </ol>
    </div>
  );
}
