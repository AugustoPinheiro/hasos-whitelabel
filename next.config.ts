import type { NextConfig } from "next";

const HASOS_PHONE = process.env.NEXT_PUBLIC_HASOS_PHONE_URL ?? "https://phone.hasos.com.br";

/**
 * Security headers for every page. The CSP only allows the Hasos dialer as a third
 * party; payments happen on AbacatePay's own checkout page.
 */
const csp = [
  "default-src 'self'",
  // 'unsafe-eval' only in `next dev` (hot reload needs it), never in production.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"} ${HASOS_PHONE}`,
  `frame-src ${HASOS_PHONE}`,
  `connect-src 'self' ${HASOS_PHONE}`,
  "img-src 'self' data: https:",
  "media-src 'self' https:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  // Forms only post here; the subscription checkout is AbacatePay's own page.
  "form-action 'self' https://abacatepay.com https://*.abacatepay.com",
].join("; ");

const config: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  // The Postgres driver runs as a normal Node package, never bundled.
  serverExternalPackages: ["pg"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: `microphone=(self "${HASOS_PHONE}"), camera=(), geolocation=()` },
        ],
      },
    ];
  },
};

export default config;
