import type { NextConfig } from "next";

const HASOS_PHONE = process.env.NEXT_PUBLIC_HASOS_PHONE_URL ?? "https://phone.hasos.com.br";

/**
 * Security headers for every page. The CSP only allows the two third parties
 * the app needs: the Hasos dialer and AbacatePay's card form.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${HASOS_PHONE} https://abacatepay.com https://*.abacatepay.com`,
  `frame-src ${HASOS_PHONE} https://*.abacatepay.com https://abacatepay.com`,
  `connect-src 'self' ${HASOS_PHONE} https://*.abacatepay.com`,
  "img-src 'self' data: https:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const config: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  poweredByHeader: false,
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
