import { describe, expect, it } from "vitest";
import { rateLimited, safeEqual, sameOrigin } from "@/lib/security";
import { isAdminEmail } from "@/lib/auth";

describe("security helpers", () => {
  it("rate limit blocks after the limit and frees after the window", () => {
    for (let i = 0; i < 3; i++) expect(rateLimited("t:a", 3, 1000, 0)).toBe(false);
    expect(rateLimited("t:a", 3, 1000, 10)).toBe(true);
    expect(rateLimited("t:a", 3, 1000, 5000)).toBe(false);
  });

  it("same-origin requires an Origin matching the host", () => {
    const req = (origin: string | null) => new Request("https://app.exemplo.com/api", { method: "POST", headers: { host: "app.exemplo.com", ...(origin ? { origin } : {}) } });
    expect(sameOrigin(req("https://app.exemplo.com"))).toBe(true);
    expect(sameOrigin(req("https://evil.com"))).toBe(false);
    expect(sameOrigin(req(null))).toBe(false);
  });

  it("safeEqual and admin list", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(isAdminEmail("Dono@Exemplo.com", "dono@exemplo.com, outro@x.com")).toBe(true);
    expect(isAdminEmail("cliente@x.com", "dono@exemplo.com")).toBe(false);
    expect(isAdminEmail("x@x.com", "")).toBe(false);
  });
});

import { formatPhone } from "@/lib/format";
describe("formatPhone", () => {
  it("formats Brazilian mobiles and landlines", () => {
    expect(formatPhone("5511940028922")).toBe("+55 11 94002-8922");
    expect(formatPhone("551133334444")).toBe("+55 11 3333-4444");
    expect(formatPhone("14155550100")).toBe("+14155550100");
  });
});
