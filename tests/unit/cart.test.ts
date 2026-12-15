import { describe, expect, it } from "vitest";

import { addCartItem, cartSchema, getCartTotal } from "@/features/cart/domain/cart";

const cart = cartSchema.parse({
  currency: "COP",
  items: [
    {
      id: "line-1",
      productId: "velocity-trail-01",
      variantId: "vt01-41-citron",
      slug: "velocity-trail-01",
      name: "Velocity Trail 01",
      image: "/products/velocity-trail.webp",
      size: "41",
      color: "citron",
      quantity: 1,
      unitPriceMinor: 699_900,
      stock: 11,
    },
  ],
});

describe("cart domain", () => {
  it("calculates totals from integer minor units", () => {
    expect(getCartTotal(cart)).toBe(699_900);
  });

  it("merges a duplicate product variant", () => {
    const updated = addCartItem(cart, cart.items[0], 2);

    expect(updated.items).toHaveLength(1);
    expect(updated.items[0]?.quantity).toBe(3);
  });

  it("rejects a quantity above available stock", () => {
    expect(() => addCartItem(cart, cart.items[0], 11)).toThrow("Insufficient stock");
  });
});
