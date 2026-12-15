import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Sans, Sora } from "next/font/google";
import "./globals.css";
import { brand } from "@/lib/config";
import { Analytics } from "@/components/Analytics";
import { tracking } from "@/lib/marketing";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["500", "600", "700"], display: "swap" });
const inst = Instrument_Sans({ subsets: ["latin"], variable: "--font-inst", weight: ["400", "500", "600"], display: "swap" });

const description = `${brand.tagline} Conecte o seu WhatsApp e faça e receba ligações de voz pelo computador, com histórico e gravação.`;

export const metadata: Metadata = {
  title: { default: `${brand.name} · ${brand.tagline}`, template: `%s · ${brand.name}` },
  description,
  openGraph: { title: brand.name, description, type: "website", locale: "pt_BR", siteName: brand.name },
  twitter: { card: "summary", title: brand.name, description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable} ${sora.variable} ${inst.variable}`}
      style={{ ["--accent" as string]: brand.color }}
    >
      <body className="min-h-screen">
        {children}
        <Analytics metaPixelId={tracking.metaPixelId} gaId={tracking.gaId} />
      </body>
    </html>
  );
}
