import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";

/** Search engines read the landing; the panel, admin, API and auth links stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/painel", "/admin", "/api/", "/demo", "/entrar/nova-senha"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
