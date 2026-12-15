"use client";
import { useEffect, useRef, useState } from "react";
import { Delete, Mic, MicOff, Phone, PhoneIncoming, PhoneOff } from "lucide-react";
import { formatPhone } from "@/lib/format";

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
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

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

/** Demo mode: a pretend phone so the screens can be seen without an account. */
function demoPhone(): Phone {
  const handlers = new Map<string, ((p: never) => void)[]>();
  const emit = (e: string, p?: unknown) => handlers.get(e)?.forEach((cb) => cb(p as never));
  return {
    ready: async () => {},
    on(event, cb) { handlers.set(event, [...(handlers.get(event) ?? []), cb]); return () => {}; },
    call: {
      async start() { emit("call:started"); setTimeout(() => emit("call:accepted"), 1500); return { err: null }; },
      async accept() { emit("call:accepted"); },
      async reject() { emit("offer:ended"); },
      async hangup() { emit("call:ended"); },
      async setMuted() {},
    },
    destroy() {},
  };
}

type Mode = "loading" | "idle" | "calling" | "in-call" | "ringing";
type Incoming = { id: string; peer?: { phone?: string } };
export type DialerLine = { id: string; label: string; token: string };

export function Dialer({ lines, demo = false }: { token?: string; lines: DialerLine[]; demo?: boolean }) {
  const phoneRef = useRef<Phone | null>(null);
  const [lineId, setLineId] = useState(lines[0]?.id);
  const line = lines.find((l) => l.id === lineId) ?? lines[0];
  const [mode, setMode] = useState<Mode>("loading");
  const [to, setTo] = useState("");
  const [muted, setMuted] = useState(false);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [message, setMessage] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!line) return;
    let phone: Phone | null = null;
    setMode("loading");
    (demo ? Promise.resolve() : loadEmbed())
      .then(async () => {
        phone = demo ? demoPhone() : window.HasosPhone!.create({ token: line.token, allowedOrigin: window.location.origin });
        phoneRef.current = phone;
        phone.on("call:started", () => setMode("calling"));
        phone.on("call:accepted", () => { setMode("in-call"); setStartedAt(Date.now()); });
        phone.on("call:ended", () => { setMode("idle"); setMuted(false); setIncoming(null); setStartedAt(null); });
        phone.on("offer:received", (offer: Incoming) => { setIncoming(offer); setMode("ringing"); });
        phone.on("offer:ended", () => { setIncoming(null); setMode((m) => (m === "ringing" ? "idle" : m)); });
        await phone.ready();
        setMode("idle");
      })
      .catch((err: Error) => setMessage(`Discador indisponível: ${err.message}`));
    return () => phone?.destroy();
  }, [line, demo]);

  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [startedAt]);

  const digits = to.replace(/\D/g, "");
  const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  async function dial() {
    setMessage("");
    const target = to.trim().startsWith("+") ? digits : digits.length <= 11 ? `55${digits}` : digits;
    const { err } = await phoneRef.current!.call.start(target);
    if (err) setMessage(err.message);
  }
  async function toggleMute() {
    await phoneRef.current!.call.setMuted(!muted);
    setMuted(!muted);
  }

  return (
    <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[22px] border border-border bg-background shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3">
        {lines.length > 1 ? (
          <select value={line?.id} onChange={(e) => setLineId(e.target.value)} disabled={mode !== "idle"} className="min-w-0 truncate rounded-md bg-transparent text-[12px] font-semibold text-foreground-secondary outline-none">
            {lines.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        ) : (
          <span className="truncate text-[12px] font-semibold text-foreground-secondary">{line?.label}</span>
        )}
        <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${mode === "in-call" ? "bg-accent/15 text-accent" : mode === "loading" ? "bg-surface-2 text-muted" : "bg-accent-subtle text-accent"}`}>
          <span className={`h-1.5 w-1.5 rounded-full bg-current ${mode === "in-call" ? "animate-pulse" : ""}`} />
          {mode === "loading" ? "Conectando…" : mode === "in-call" ? `Em ligação · ${clock}` : mode === "calling" ? "Chamando…" : mode === "ringing" ? "Recebendo" : "Pronto"}
        </span>
      </div>

      {mode === "ringing" && incoming ? (
        <div className="px-5 py-8 text-center">
          <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-accent-subtle text-accent"><PhoneIncoming size={22} /></span>
          <p className="mt-4 text-[12px] uppercase tracking-wide text-muted">Recebendo ligação</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{formatPhone(incoming.peer?.phone ?? "")}</p>
          <div className="mt-6 flex justify-center gap-8">
            <RoundButton label="Recusar" tone="danger" onClick={() => phoneRef.current!.call.reject(incoming.id)}><PhoneOff size={18} /></RoundButton>
            <RoundButton label="Atender" tone="accent" onClick={() => phoneRef.current!.call.accept(incoming.id)}><Phone size={18} /></RoundButton>
          </div>
        </div>
      ) : mode === "calling" || mode === "in-call" ? (
        <div className="px-5 py-8 text-center">
          <p className="text-[12px] uppercase tracking-wide text-muted">{mode === "calling" ? "Chamando" : "Em ligação"}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{formatPhone(digits.length <= 11 ? `55${digits}` : digits)}</p>
          {mode === "in-call" ? <Wave /> : <p className="mt-6 text-[13px] text-muted">Aguardando atender…</p>}
          <div className="mt-6 flex justify-center gap-8">
            <RoundButton label={muted ? "Ativar som" : "Silenciar"} tone="neutral" onClick={toggleMute}>{muted ? <MicOff size={18} /> : <Mic size={18} />}</RoundButton>
            <RoundButton label="Encerrar" tone="danger" onClick={() => phoneRef.current!.call.hangup()}><PhoneOff size={18} /></RoundButton>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); dial(); }}>
          <div className="flex items-center gap-2 px-4 pb-2 pt-4">
            <input
              value={to}
              onChange={(e) => setTo(e.target.value.replace(/[^\d+\s()-]/g, ""))}
              placeholder="DDD + número"
              inputMode="tel"
              aria-label="Número para ligar"
              className="min-w-0 flex-1 bg-transparent text-center font-mono text-[20px] tracking-wider outline-none placeholder:text-[15px] placeholder:tracking-normal placeholder:text-muted-2"
            />
            {to ? <button type="button" onClick={() => setTo(to.slice(0, -1))} className="rounded-md p-1.5 text-muted hover:text-foreground" aria-label="Apagar"><Delete size={18} /></button> : null}
          </div>
          <div className="grid grid-cols-3 gap-2 px-4 pb-3">
            {KEYS.map((k) => (
              <button type="button" key={k} onClick={() => setTo(to + k)} className="flex h-12 items-center justify-center rounded-xl border border-border bg-surface font-mono text-[16px] font-medium text-foreground-secondary transition hover:bg-surface-2 active:scale-95">{k}</button>
            ))}
          </div>
          <div className="px-4 pb-5">
            <button disabled={mode !== "idle" || digits.length < 10} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-[14px] font-semibold text-accent-foreground transition hover:bg-accent-hover disabled:opacity-50">
              <Phone size={16} /> Ligar
            </button>
          </div>
        </form>
      )}
      {message ? <p className="border-t border-border px-4 py-3 text-center text-[12.5px] text-danger">{message}</p> : null}
      <p className="border-t border-border bg-surface px-4 py-2.5 text-center text-[11.5px] text-muted">Permita o microfone quando o navegador pedir.</p>
    </div>
  );
}

function RoundButton({ label, tone, onClick, children }: { label: string; tone: "danger" | "accent" | "neutral"; onClick: () => void; children: React.ReactNode }) {
  const style = { danger: "bg-danger text-white", accent: "bg-accent text-accent-foreground", neutral: "border border-border bg-surface-2 text-foreground-secondary" }[tone];
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1.5">
      <span className={`flex h-14 w-14 items-center justify-center rounded-full ${style}`}>{children}</span>
      <span className="text-[11px] text-muted">{label}</span>
    </button>
  );
}

function Wave() {
  return (
    <div className="mt-6 flex h-10 items-center justify-center gap-1" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="wave-bar h-full w-1 rounded-full bg-accent" style={{ animationDelay: `${(i % 7) * 0.11}s`, opacity: 0.45 + (i % 3) * 0.2 }} />
      ))}
    </div>
  );
}
