import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";

/** The public pages, for Google, Bing and the rest (APP_URL must be your real domain). */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/cadastro`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/entrar`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
