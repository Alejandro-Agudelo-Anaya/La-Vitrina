import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { verifyCheckoutNotification } from "@/infrastructure/payments/placetopay-notification";

const notification = {
  status: {
    status: "APPROVED",
    reason: "00",
    message: "Approved",
    date: "2026-12-15T12:00:00-05:00",
  },
  requestId: 42,
  reference: "VIT-TEST-1",
  signature: "",
};

const secret = "sandbox-secret";
notification.signature = `sha256:${createHash("sha256")
  .update(`42APPROVED2026-12-15T12:00:00-05:00${secret}`)
  .digest("hex")}`;

describe("Placetopay webhook", () => {
  it("accepts the SHA-256 signature documented for Checkout", () => {
    expect(verifyCheckoutNotification(notification, secret)).toBe(true);
  });

  it("rejects a modified status", () => {
    expect(
      verifyCheckoutNotification(
        { ...notification, status: { ...notification.status, status: "REJECTED" } },
        secret,
      ),
    ).toBe(false);
  });
});
