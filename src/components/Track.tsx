"use client";
import { useEffect } from "react";

export type FunnelEvent = "sign_up" | "start_trial" | "subscribe" | "contact";

type Params = { value?: number; id?: string };
type W = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };

// Our funnel → each platform's standard event, so the ad platforms can optimize for it.
const META: Record<FunnelEvent, string> = { sign_up: "CompleteRegistration", start_trial: "StartTrial", subscribe: "Subscribe", contact: "Contact" };
const GA: Record<FunnelEvent, string> = { sign_up: "sign_up", start_trial: "start_trial", subscribe: "purchase", contact: "contact" };

/** Send a funnel event to the Meta Pixel and Google Analytics (whichever is on). */
export function track(event: FunnelEvent, { value, id }: Params = {}) {
  const w = window as W;
  const money = value !== undefined ? { value, currency: "BRL" } : {};
  w.fbq?.("track", META[event], money, id ? { eventID: `${event}:${id}` } : undefined);
  w.gtag?.("event", GA[event], { ...money, ...(id ? { transaction_id: id } : {}) });
}

/** Fires an event once per browser (e.g. sign-up on the first panel visit). */
export function Track({ event, value, id }: { event: FunnelEvent } & Params) {
  useEffect(() => {
    const key = `tracked:${event}:${id ?? ""}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {}
    // The pixel scripts load after the page; give them a moment.
    const t = setTimeout(() => track(event, { value, id }), 1500);
    return () => clearTimeout(t);
  }, [event, value, id]);
  return null;
}
