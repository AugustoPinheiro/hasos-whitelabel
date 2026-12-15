import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Sans, Sora } from "next/font/google";
import "./globals.css";
import { brand } from "@/lib/config";

const sora = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["500", "600", "700"], display: "swap" });
const inst = Instrument_Sans({ subsets: ["latin"], variable: "--font-inst", weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = { title: { default: brand.name, template: `%s · ${brand.name}` }, description: brand.tagline };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable} ${sora.variable} ${inst.variable}`}
      style={{ ["--accent" as string]: brand.color }}
    >
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
