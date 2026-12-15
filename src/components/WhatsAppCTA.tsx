"use client";
import { MessageCircle } from "lucide-react";
import { track } from "@/components/Track";

/** "Falar no WhatsApp" with your sales number; counts as a Contact for the ad platforms. */
export function WhatsAppCTA({ href, variant = "button", className = "", children }: { href: string; variant?: "button" | "float" | "icon"; className?: string; children?: React.ReactNode }) {
  const common = { href, target: "_blank", rel: "noopener", onClick: () => track("contact") };
  if (variant === "float") {
    return (
      <a {...common} aria-label="Falar no WhatsApp" className={`fixed bottom-6 right-6 z-40 hidden h-14 items-center gap-2 rounded-full bg-[#25d366] px-5 text-[14px] font-semibold text-[#06281a] shadow-[0_10px_30px_-8px_rgba(37,211,102,.6)] transition hover:brightness-105 md:flex ${className}`}>
        <MessageCircle size={20} /> Fale com a gente
      </a>
    );
  }
  if (variant === "icon") {
    return (
      <a {...common} aria-label="Falar no WhatsApp" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#25d366] text-[#06281a] ${className}`}>
        <MessageCircle size={20} />
      </a>
    );
  }
  return <a {...common} className={className}>{children}</a>;
}
