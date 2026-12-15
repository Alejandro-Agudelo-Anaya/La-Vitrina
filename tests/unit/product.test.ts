import { describe, expect, it } from "vitest";

import { productSchema } from "@/features/catalog/domain/product";

const validProduct = {
  id: "velocity-01",
  slug: "velocity-trail-01",
  name: { es: "Velocity Trail 01", en: "Velocity Trail 01" },
  description: {
    es: "Respuesta ligera para terreno mixto.",
    en: "Lightweight response for mixed terrain.",
  },
  category: "running",
  priceMinor: 699_900,
  currency: "COP",
  premiumOnly: false,
  media: [{ src: "/products/velocity-trail-01.webp", alt: "Velocity Trail 01" }],
  variants: [
    { id: "vt01-41-volt", size: "41", color: "volt", stock: 8 },
    { id: "vt01-42-volt", size: "42", color: "volt", stock: 4 },
  ],
};

describe("product domain", () => {
  it("accepts a complete bilingual product", () => {
    expect(productSchema.safeParse(validProduct).success).toBe(true);
  });

  it("rejects negative stock", () => {
    const result = productSchema.safeParse({
      ...validProduct,
      variants: [{ ...validProduct.variants[0], stock: -1 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects duplicate variant identifiers", () => {
    const result = productSchema.safeParse({
      ...validProduct,
      variants: [validProduct.variants[0], validProduct.variants[0]],
    });

    expect(result.success).toBe(false);
  });
});
