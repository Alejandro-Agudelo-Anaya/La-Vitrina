import { afterEach, describe, expect, it, vi } from "vitest";
import { canRenew, nextPeriod } from "@/features/membership/domain/billing";
import {
  sealToken,
  openToken,
} from "@/infrastructure/payments/membership-token";
import { catalogSeed } from "@/features/catalog/data/catalog-seed";

describe("Vitrina+ billing", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("clamps the last day and restores the original billing day", () => {
    const jan = new Date("2028-01-31T18:33:00Z");
    const feb = nextPeriod(jan);
    expect(feb.toISOString()).toBe("2028-02-29T18:33:00.000Z");
    expect(nextPeriod(feb, jan).toISOString()).toBe("2028-03-31T18:33:00.000Z");
  });
  it("uses the Colombian calendar near midnight", () => {
    expect(
      nextPeriod(new Date("2026-01-31T23:30:00-05:00")).toISOString(),
    ).toBe("2026-03-01T04:30:00.000Z");
  });
  it("requires matching authorized terms, consent and a token", () => {
    const plan = { priceMinor: 49900, currency: "COP", intervalMonths: 1 };
    const auth = {
      consentAt: new Date(),
      sealedToken: "test",
      authorizedAmount: 49900,
      currency: "COP",
    };
    expect(canRenew(plan, auth)).toBe(true);
    for (const change of [
      { consentAt: null },
      { sealedToken: null },
      { authorizedAmount: 50000 },
      { currency: "USD" },
    ])
      expect(canRenew(plan, { ...auth, ...change })).toBe(false);
    expect(canRenew({ ...plan, intervalMonths: 2 }, auth)).toBe(false);
  });
  it("uses unique ciphertext per write and binds tokens to an owner", () => {
    vi.stubEnv("PLACETOPAY_SECRET_KEY", "sandbox-test-secret");
    const token = sealToken("alice", "private-method");
    expect(token).not.toContain("private-method");
    expect(token).not.toBe(sealToken("alice", "private-method"));
    expect(openToken("alice", token)).toBe("private-method");
    expect(() => openToken("bob", token)).toThrow();
    expect(() => openToken("alice", token.slice(0, -4))).toThrow();
  });
  it("offers a member-only jersey with available sizes", () => {
    const jersey = catalogSeed.find((p) => p.slug === "altura-jersey");
    expect(jersey?.premiumOnly).toBe(true);
    expect(jersey?.variants.filter((v) => v.stock > 0)).toHaveLength(3);
  });
});
