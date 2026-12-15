/**
 * Hasos API client (https://hasos.com.br/guides). Runs only on the server: the
 * reseller's API key never reaches the browser. Customers only ever see a
 * device token, which works for one number and is revoked on suspension.
 */

export class HasosError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export type HasosCall = {
  id: string;
  direction: "INCOMING" | "OUTGOING";
  peerPhone: string;
  startedAt: string;
  durationSec?: number | null;
  status: string;
};

export type ResellerWallet = {
  enabled: boolean;
  balanceCents: number;
  activeNumbers: number;
  unitCents: number;
  minTopupCents?: number;
  monthlyCommitCents?: number;
  /** When your Hasos balance runs out at the current pace (sent by the API). */
  runway?: {
    dueNext30DaysCents: number;
    shortfallCents: number;
    runsOutAt: string | null;
    daysLeft: number | null;
    needsTopup: boolean;
  };
  autoRecharge?: { enabled: boolean; amountCents: number; card: { brand: string; last4: string } | null };
  trialNumbers?: number;
};

/** Everything the app uses from Hasos. Swapped for a fake in tests. */
export type HasosApi = {
  /** With trial, the number is free on your Hasos balance for 7 days (charged when the trial ends). */
  createInstance(opts?: { trial?: boolean }): Promise<{ id: string }>;
  deleteInstance(id: string): Promise<void>;
  instance(id: string): Promise<{ status: string; phone: string }>;
  qr(id: string): Promise<{ qr: string | null; status: string | null; error: string | null }>;
  listTokens(id: string): Promise<string[]>;
  issueToken(id: string): Promise<string>;
  revokeToken(id: string, token: string): Promise<void>;
  calls(id: string): Promise<HasosCall[]>;
  /** Playable link of a call recording (null while it is not ready). */
  recording(callId: string): Promise<{ url: string | null; status: string }>;
  /** Reconnect the WhatsApp session (asks for a new QR when it was logged out). */
  restart(id: string): Promise<void>;
  resellerWallet(): Promise<ResellerWallet>;
};

export function hasosClient(apiKey = process.env.HASOS_API_KEY, baseUrl = process.env.HASOS_API_URL ?? "https://api.hasos.com.br"): HasosApi {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!apiKey) throw new Error("HASOS_API_KEY não definida (veja .env.example)");
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { "x-api-key": apiKey, "content-type": "application/json", ...init.headers },
      cache: "no-store",
    });
    if (res.status === 204) return undefined as T;
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      throw new HasosError(res.status, String(body.error ?? res.status), String(body.message ?? body.error ?? `Hasos ${res.status}`));
    }
    return body as T;
  }

  return {
    createInstance: (opts) => call("/v1/instances", { method: "POST", body: JSON.stringify(opts?.trial ? { trial: true } : {}) }),
    deleteInstance: (id) => call(`/v1/instances/${id}`, { method: "DELETE" }),
    instance: (id) => call(`/v1/instances/${id}`),
    qr: (id) => call(`/v1/instances/${id}/qr`),
    listTokens: async (id) => (await call<{ token: string }[]>(`/v1/instances/${id}/tokens`)).map((t) => t.token),
    issueToken: async (id) => (await call<{ token: string }>(`/v1/instances/${id}/tokens`, { method: "POST", body: "{}" })).token,
    revokeToken: (id, token) => call(`/v1/instances/${id}/tokens/${encodeURIComponent(token)}`, { method: "DELETE" }),
    calls: async (id) => (await call<{ calls: HasosCall[] }>(`/v1/instances/${id}/calls`)).calls,
    recording: (callId) => call(`/v1/calls/${encodeURIComponent(callId)}/recording`),
    restart: async (id) => { await call(`/v1/instances/${id}/restart`, { method: "POST", body: "{}" }); },
    resellerWallet: () => call("/v1/billing/reseller"),
  };
}
