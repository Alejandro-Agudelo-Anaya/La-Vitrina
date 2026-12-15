import { describe, expect, it } from "vitest";

import {
  createPlacetopayAuth,
  webCheckoutQueryResponseSchema,
  webCheckoutSessionSchema,
} from "@/infrastructure/payments/placetopay-contract";

describe("Placetopay authentication", () => {
  it("generates the documented WSSE tranKey from raw nonce bytes", () => {
    const auth = createPlacetopayAuth({
      login: "site-login",
      secretKey: "test-secret",
      rawNonce: "test-nonce",
      seed: "2026-12-15T12:00:00-05:00",
    });

    expect(auth.nonce).toBe("dGVzdC1ub25jZQ==");
    expect(auth.tranKey).toBe("Tw7EN1kUohYwBUZF/aV3xVDi2wwOqG5f/rYBFGRQ9po=");
  });

  it("accepts null payment details for a pending session", () => {
    expect(
      webCheckoutQueryResponseSchema.safeParse({
        requestId: 1,
        status: {
          status: "PENDING",
          reason: "?",
          message: "Pending",
          date: "2026-12-15T12:00:00-05:00",
        },
        payment: null,
        subscription: null,
      }).success,
    ).toBe(true);
  });

  it("validates the minimum checkout session payload", () => {
    expect(
      webCheckoutSessionSchema.safeParse({
        auth: {
          login: "site",
          tranKey: "key",
          nonce: "nonce",
          seed: "2026-12-15T12:00:00-05:00",
        },
        payment: {
          reference: "ORDER-1",
          description: "Vitrina order",
          amount: { currency: "COP", total: 1000 },
        },
        expiration: "2026-12-15T12:30:00-05:00",
        ipAddress: "127.0.0.1",
        userAgent: "test",
        returnUrl: "https://example.com/return",
      }).success,
    ).toBe(true);
  });
});
