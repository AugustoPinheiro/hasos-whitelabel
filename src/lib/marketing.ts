/**
 * What sells: the landing's headline, your sales WhatsApp, real testimonials
 * and the ad pixels. All optional, all by environment variable (.env.example).
 */

const env = (k: string) => (process.env[k] ?? "").trim();

export const copy = {
  /** Hero headline. Lead with the customer's problem, not with the feature. */
  headline: env("NEXT_PUBLIC_HEADLINE") || "Cliente não atende número desconhecido. O seu WhatsApp, ele atende.",
  subheadline:
    env("NEXT_PUBLIC_SUBHEADLINE") ||
    "Ligue e receba ligações pelo WhatsApp da sua empresa direto do computador. Aparece o seu nome e a sua foto, e você fica com o histórico e a gravação de tudo.",
};

/**
 * Your sales WhatsApp, for visitors who want to talk before signing up
 * (in Brazil, most small businesses buy like that). Digits with country code.
 */
export function salesWhatsAppUrl(message = "Oi! Vi o site e quero saber mais sobre as ligações pelo WhatsApp.", raw = env("NEXT_PUBLIC_SALES_WHATSAPP")): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export type Testimonial = { name: string; role: string; quote: string };

/**
 * Testimonials from real customers, as JSON in TESTIMONIALS:
 *   [{"name":"Carla Mendes","role":"Clínica Sorriso","quote":"Os pacientes atendem..."}]
 * Invalid entries are dropped; nothing configured = the section is hidden
 * (never show made-up proof).
 */
export function testimonials(raw = env("TESTIMONIALS")): Testimonial[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    console.warn("[marketing] TESTIMONIALS não é um JSON válido; seção escondida.");
    return [];
  }
  if (!Array.isArray(data)) return [];
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return data
    .map((t) => ({ name: str(t?.name, 60), role: str(t?.role, 80), quote: str(t?.quote, 400) }))
    .filter((t) => t.name && t.quote)
    .slice(0, 6);
}

/** Ad and analytics ids, validated so nothing odd lands inside a <script>. */
export const tracking = {
  metaPixelId: /^\d{5,20}$/.test(env("NEXT_PUBLIC_META_PIXEL_ID")) ? env("NEXT_PUBLIC_META_PIXEL_ID") : "",
  gaId: /^G-[A-Z0-9]{4,16}$/.test(env("NEXT_PUBLIC_GA_ID")) ? env("NEXT_PUBLIC_GA_ID") : "",
};
