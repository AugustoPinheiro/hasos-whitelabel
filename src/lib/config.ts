/**
 * Everything the reseller customizes: brand and prices. Set via environment
 * variables (see .env.example) so the same code serves any brand.
 */
const int = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Minha Telefonia",
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "Ligações pelo WhatsApp direto do navegador.",
  /** Main color (buttons, links). Any CSS color. */
  color: process.env.NEXT_PUBLIC_BRAND_COLOR ?? "#16a34a",
  /** Optional logo URL; without it the name is shown. */
  logoUrl: process.env.NEXT_PUBLIC_BRAND_LOGO_URL ?? "",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
};

export const pricing = {
  /** What your customer pays per WhatsApp number, every BILLING_DAYS. */
  numberCents: int(process.env.PRICE_PER_NUMBER_CENTS, 9900),
  billingDays: int(process.env.BILLING_DAYS, 30),
  minTopupCents: int(process.env.MIN_TOPUP_CENTS, 2000),
  maxTopupCents: int(process.env.MAX_TOPUP_CENTS, 500000),
  /** Card installments offered (1 = only à vista). Each one must be ≥ R$ 10. */
  maxInstallments: Math.min(12, int(process.env.MAX_INSTALLMENTS, 1)),
};

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
