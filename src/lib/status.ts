import type { NumberRow } from "./numbers";

export type Connection = "CONNECTED" | "CONNECTING" | "DISCONNECTED" | "UNKNOWN";

/** What a customer sees for a number: billing state first, then the WhatsApp connection. */
export function numberBadge(n: NumberRow, connection: Connection): { label: string; tone: "success" | "warn" | "danger" | "muted" | "accent" } {
  if (n.status === "checkout") return { label: "Aguardando pagamento", tone: "muted" };
  if (n.status === "cancelled") return { label: "Cancelado", tone: "danger" };
  if (!n.hasosInstanceId) return { label: "Preparando", tone: "muted" };
  if (connection !== "CONNECTED") return { label: connection === "DISCONNECTED" ? "Desconectado" : "Aguardando conexão", tone: "warn" };
  if (n.status === "past_due") return { label: "Pagamento pendente", tone: "warn" };
  if (n.status === "trial") return { label: "Em teste", tone: "accent" };
  return { label: "Conectado", tone: "success" };
}

export function trialDaysLeft(n: NumberRow, now = new Date()): number {
  if (n.status !== "trial" || !n.trialEndsAt) return 0;
  return Math.max(0, Math.ceil((n.trialEndsAt.getTime() - now.getTime()) / 86_400_000));
}
