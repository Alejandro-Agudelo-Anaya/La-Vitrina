import { describe, expect, it } from "vitest";

import { catalogService } from "@/features/catalog/services/catalog-service";

describe("catalog service", () => {
  it("returns only products for the requested category", async () => {
    const products = await catalogService.listProducts({ category: "running" });

    expect(products.length).toBeGreaterThan(0);
    expect(products.every((product) => product.category === "running")).toBe(true);
  });

  it("searches localized product names and descriptions", async () => {
    const products = await catalogService.listProducts({
      search: "cycling",
      locale: "en",
    });

    expect(products.length).toBeGreaterThan(0);
    expect(products.every((product) => product.name.en.toLowerCase().includes("cycling") || product.description.en.toLowerCase().includes("cycling"))).toBe(true);
  });

  it("returns zero price discount without membership", async () => {
    const product = await catalogService.getFeaturedProduct();

    expect(catalogService.getPrice(product, false)).toBe(product.priceMinor);
    expect(catalogService.getPrice(product, true)).toBe(
      product.memberPriceMinor ?? product.priceMinor,
    );
  });

  it("reports only in-stock variants as purchasable", async () => {
    const product = await catalogService.getFeaturedProduct();
    const available = catalogService.getAvailableVariants(product);

    expect(available.length).toBeGreaterThan(0);
    expect(available.every((variant) => variant.stock > 0)).toBe(true);
  });
});
