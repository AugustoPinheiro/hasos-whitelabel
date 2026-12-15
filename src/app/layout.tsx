import type { Metadata } from "next";
import "./globals.css";
import { brand } from "@/lib/config";

export const metadata: Metadata = { title: brand.name, description: brand.tagline };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" style={{ ["--brand" as string]: brand.color }}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
