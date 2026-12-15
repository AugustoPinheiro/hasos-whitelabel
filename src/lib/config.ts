/**
 * Everything the reseller customizes: brand and prices. Set via environment
 * variables (see .env.example) so the same code serves any brand.
 */
const int = (value: string | undefined, fallback: number, min = 1) => {
  const n = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(n) && n >= min ? Math.floor(n) : fallback;
};

export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Minha Telefonia",
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "Ligações pelo WhatsApp direto do navegador.",
  /** Accent color (buttons, links, highlights). A hex color like #16a34a. */
  color: /^#[0-9a-f]{6}$/i.test(process.env.NEXT_PUBLIC_BRAND_COLOR ?? "") ? (process.env.NEXT_PUBLIC_BRAND_COLOR as string) : "#16a34a",
  /** Optional logo URL; without it the name is shown. */
  logoUrl: process.env.NEXT_PUBLIC_BRAND_LOGO_URL ?? "",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
};

export const pricing = {
  /** Monthly price of one WhatsApp number, charged by AbacatePay every month. */
  numberCents: int(process.env.PRICE_PER_NUMBER_CENTS, 9900, 100),
  /** Free trial on the customer's first number (0 = no trial). Card only. */
  trialDays: Math.min(90, int(process.env.TRIAL_DAYS, 7, 0)),
  /** Offer Pix Automático besides card (needs to be enabled by AbacatePay). Only without trial. */
  pixAutomatico: process.env.ABACATEPAY_PIX_AUTOMATICO === "1",
  /** Days a cancelled number is kept before it is removed for good. */
  graceDays: int(process.env.CANCEL_GRACE_DAYS, 3, 0),
};

/** Public address of the app (for AbacatePay's return links). */
export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
