import { describe, expect, it } from "vitest";

import { hasMembershipAccess } from "@/features/membership/domain/entitlement";

describe("membership entitlement", () => {
  it("grants access only to active, non-expired memberships", () => {
    expect(
      hasMembershipAccess(
        { status: "active", renewsAt: new Date("2030-01-01") },
        new Date("2026-01-01"),
      ),
    ).toBe(true);
  });

  it("denies pending and expired memberships", () => {
    expect(hasMembershipAccess({ status: "pending", renewsAt: new Date("2030-01-01") })).toBe(false);
    expect(
      hasMembershipAccess(
        { status: "active", renewsAt: new Date("2025-01-01") },
        new Date("2026-01-01"),
      ),
    ).toBe(false);
  });
});
