"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Browser dialer on the Hasos headless embed: the calling engine runs hidden
 * and this component is all the customer sees, in your brand.
 * API: https://hasos.com.br/guides (seção "Fazer e receber chamadas").
 */

type Phone = {
  ready(): Promise<void>;
  on(event: string, cb: (payload: never) => void): () => void;
  call: {
    start(to: string): Promise<{ err: { message: string } | null }>;
    accept(offerId?: string): Promise<unknown>;
    reject(offerId?: string): Promise<unknown>;
    hangup(): Promise<unknown>;
    setMuted(muted: boolean): Promise<unknown>;
  };
  destroy(): void;
};
declare global {
  interface Window { HasosPhone?: { create(opts: { token: string; allowedOrigin: string }): Phone } }
}

const EMBED_URL = `${process.env.NEXT_PUBLIC_HASOS_PHONE_URL ?? "https://phone.hasos.com.br"}/embed.js`;

function loadEmbed(): Promise<void> {
  if (window.HasosPhone) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = EMBED_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("não foi possível carregar o discador"));
    document.head.appendChild(script);
  });
}

type Mode = "loading" | "idle" | "calling" | "in-call" | "ringing";
type Incoming = { id: string; peer?: { phone?: string } };

export function Dialer({ token }: { token: string }) {
  const phoneRef = useRef<Phone | null>(null);
  const [mode, setMode] = useState<Mode>("loading");
  const [to, setTo] = useState("");
  const [muted, setMuted] = useState(false);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let phone: Phone | null = null;
    loadEmbed()
      .then(async () => {
        phone = window.HasosPhone!.create({ token, allowedOrigin: window.location.origin });
        phoneRef.current = phone;
        phone.on("call:started", () => setMode("calling"));
        phone.on("call:accepted", () => setMode("in-call"));
        phone.on("call:ended", () => { setMode("idle"); setMuted(false); setIncoming(null); });
        phone.on("offer:received", (offer: Incoming) => { setIncoming(offer); setMode("ringing"); });
        phone.on("offer:ended", () => { setIncoming(null); setMode((m) => (m === "ringing" ? "idle" : m)); });
        await phone.ready();
        setMode("idle");
      })
      .catch((err: Error) => setMessage(`Discador indisponível: ${err.message}`));
    return () => phone?.destroy();
  }, [token]);

  async function dial() {
    setMessage("");
    const { err } = await phoneRef.current!.call.start(to.replace(/[^\d+]/g, ""));
    if (err) setMessage(err.message);
  }

  async function toggleMute() {
    await phoneRef.current!.call.setMuted(!muted);
    setMuted(!muted);
  }

  if (mode === "loading") return <p className="text-sm text-zinc-500">{message || "Carregando discador…"}</p>;

  return (
    <div className="max-w-md space-y-4">
      {mode === "ringing" && incoming ? (
        <div className="flex items-center justify-between rounded-xl bg-[var(--brand)]/10 p-4">
          <div>
            <p className="text-xs uppercase text-zinc-500">Recebendo ligação</p>
            <p className="font-mono text-lg font-semibold">+{incoming.peer?.phone ?? ""}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => phoneRef.current!.call.reject(incoming.id)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Recusar</button>
            <button onClick={() => phoneRef.current!.call.accept(incoming.id)} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">Atender</button>
          </div>
        </div>
      ) : null}

      {mode === "calling" || mode === "in-call" ? (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200 p-4">
          <div>
            <p className="text-xs uppercase text-zinc-500">{mode === "calling" ? "Chamando…" : "Em ligação"}</p>
            <p className="font-mono text-lg font-semibold">{to}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={toggleMute} className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold">{muted ? "Ativar som" : "Mudo"}</button>
            <button onClick={() => phoneRef.current!.call.hangup()} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white">Desligar</button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); dial(); }} className="flex gap-2">
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="DDD + número, ex.: 11 99999-8888"
            inputMode="tel"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 font-mono outline-none focus:border-[var(--brand)]"
          />
          <button disabled={to.replace(/\D/g, "").length < 10} className="rounded-lg bg-[var(--brand)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Ligar</button>
        </form>
      )}
      {message ? <p className="text-sm text-red-700">{message}</p> : null}
      <p className="text-xs text-zinc-500">Permita o uso do microfone quando o navegador pedir. Ligações para outros países: comece com +.</p>
    </div>
  );
}
