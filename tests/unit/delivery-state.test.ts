import { describe, expect, it } from "vitest";

import {
  advanceDelivery,
  deliveryStatuses,
} from "@/features/orders/domain/delivery-state";

describe("delivery simulation", () => {
  it("advances normal states in a stable sequence", () => {
    expect(advanceDelivery("paid", 1234, 0).status).toBe("processing");
    expect(advanceDelivery("processing", 1234, 1).status).toBe("packed");
  });

  it("is deterministic for the same seed and day", () => {
    expect(advanceDelivery("in_transit", 77, 4)).toEqual(
      advanceDelivery("in_transit", 77, 4),
    );
  });

  it("does not advance terminal states", () => {
    for (const status of ["delivered", "failed"] as const) {
      const next = advanceDelivery(status, 99, 10);
      expect(next.status).toBe(status);
      expect(next.changed).toBe(false);
    }
  });

  it("exposes all statuses required by tracking", () => {
    expect(deliveryStatuses).toEqual([
      "paid",
      "processing",
      "packed",
      "in_transit",
      "out_for_delivery",
      "delivered",
      "delayed",
      "failed",
    ]);
  });
});
